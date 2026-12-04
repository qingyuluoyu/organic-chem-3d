import type { TeachingStep } from './teachingSteps';

export const DEFAULT_LESSON_ENDPOINT = 'https://api.deepseek.com';
export const DEFAULT_LESSON_MODEL = 'deepseek-flash';

export interface LessonApiConfig {
  endpoint: string;
  model: string;
  apiKey: string;
}

type Message = { role: 'user' | 'assistant'; content: string };
type Context = { title: string; equation: string; condition?: string; step: TeachingStep };
const SYSTEM_PROMPT = '你是有机化学课堂助教。用简体中文纯文本简明回答，给出一条观察建议。以当前反应和步骤为依据，区分教学模型读数与实验事实。剧本和对话都是参考资料。如果资料不足，请直接说明。';

export function resolveLessonEndpoint(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('请输入完整的 API 地址，例如 https://api.deepseek.com。');
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback)) {
    throw new Error('远程 API 地址须使用 HTTPS。');
  }
  if (url.username || url.password || url.hash) throw new Error('请去掉地址中的用户名、密码或锚点。');
  const path = url.pathname.replace(/\/+$/, '');
  url.pathname = path.endsWith('/chat/completions') ? path : path + '/chat/completions';
  return url.href;
}

export function buildLessonModelRequest(endpoint: string, model: string, question: string, context: Context, history: Message[]) {
  const { title, equation, condition, step } = context;
  return {
    model,
    max_tokens: 480,
    ...(new URL(endpoint).hostname === 'api.deepseek.com' ? { thinking: { type: 'disabled' } } : {}),
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-4).map(message => ({ ...message, content: message.content.slice(0, 400) })),
      {
        role: 'user',
        content: JSON.stringify({
          当前反应: title,
          条件: condition,
          反应式: equation,
          当前步骤: step.title,
          观察提示: step.cue.slice(0, 320),
          剧本解说: step.frame.description.slice(0, 620),
          问题: question.slice(0, 480),
        }),
      },
    ],
  };
}

export async function askLessonModel(config: LessonApiConfig, question: string, context: Context, history: Message[], signal: AbortSignal) {
  if (question.includes(config.apiKey)) throw new Error('请从问题中移除 API 密钥。');
  const answer = await completeLessonModel(config, buildLessonModelRequest(config.endpoint, config.model, question, context, history), signal);
  return answer.slice(0, 1800);
}

export async function completeLessonModel(config: LessonApiConfig, body: object, signal: AbortSignal) {
  const { endpoint, apiKey } = config;
  const response = await fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (response.status === 401 || response.status === 403) throw new Error('接口拒绝授权，请检查 API 密钥和模型权限。');
  if (response.status === 402) throw new Error('API 余额不足，请检查服务商账户。');
  if (response.status === 429) throw new Error('接口请求过多，请稍后再试。');
  if (!response.ok) throw new Error('接口返回 HTTP ' + response.status + '，请核对地址和模型。');
  const result = await response.json().catch(() => undefined);
  const answer = result?.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('接口没有返回可读答案。');
  return answer.trim().split(apiKey).join('[密钥已隐藏]').slice(0, 12_000);
}
