import { TEXTBOOK_CHAPTERS } from '../data/catalog';
import authoredEquations from '../data/lessonEquations.json';
import { loadReaction } from '../data/reactions';
import type { ReactionData, ReactionVariant } from '../types/reaction';
import { createLessonPlan } from './lessonPlan';
import { completeLessonModel, type LessonApiConfig } from './lessonModel';
import { buildReactionSketch, findSketchTopic, type SketchFailure } from './reactionSketch';
import { compareEquationConservation, normalizeEquationNotation, parseEquationSides, REACTION_ARROW } from './reactionStructure';
import { getTeachingSteps } from './teachingSteps';

export interface LessonInput {
  topic: string;
  audience: '高中' | '大学';
  minutes: number;
}

export interface LessonScene {
  reactionId: string;
  variantId?: string;
  reaction?: ReactionData;
}

export interface GeneratedLesson {
  input: LessonInput;
  source: 'script' | 'equation' | 'inquiry' | 'model';
  title: string;
  equation?: string;
  scene?: LessonScene;
  sceneMessage?: string;
  goals: string[];
  opening: string;
  activities: Array<{ title: string; description: string; t?: number }>;
  checkpoint: { question: string; answer: string };
  notes: string[];
}

export interface LessonGenerationState {
  result: GeneratedLesson | null;
  onGenerate: (lesson: GeneratedLesson) => void;
  onOpenScene: (scene: LessonScene, t?: number) => void;
  onPresentScene: (lesson: GeneratedLesson, origin: HTMLButtonElement) => void;
}

type LessonReference = { reaction: ReactionData; variant?: ReactionVariant };
const catalog = TEXTBOOK_CHAPTERS.flatMap(chapter => chapter.items.filter(item => item.available));

export const LESSON_EXAMPLE = 'CH₃CH₂Br + OH⁻ → CH₂=CH₂ + H₂O + Br⁻';

type LessonInputCheck =
  | { status: 'empty' | 'balanced' }
  | { status: 'mismatch'; atoms: boolean; charge: boolean }
  | { status: 'review'; reason: 'no-equation' | 'multiple' | 'syntax' };

export function inspectLessonInput(topic: string): LessonInputCheck {
  if (!topic.trim()) return { status: 'empty' };
  const lines = normalizeEquationNotation(topic).split('\n').filter(line => REACTION_ARROW.test(line));
  if (!lines.length) return { status: 'review', reason: 'no-equation' };
  if (lines.length > 1) return { status: 'review', reason: 'multiple' };
  const sides = parseEquationSides(lines[0]);
  if (!sides) return { status: 'review', reason: 'syntax' };
  const conservation = compareEquationConservation(sides);
  return conservation.atoms && conservation.charge ? { status: 'balanced' } : { status: 'mismatch', ...conservation };
}

function equationIn(topic: string) {
  for (const line of normalizeEquationNotation(topic).split('\n')) {
    const text = line.trim();
    const arrow = text.match(REACTION_ARROW);
    if (arrow?.index === undefined) continue;
    const before = text.slice(0, arrow.index).trim();
    const after = text.slice(arrow.index + arrow[0].length).trim();
    if ([before, after].every(side => /[A-Z]/.test(side) && !/[\p{Script=Han}]/u.test(side))) {
      return { text, before, after };
    }
  }
}

function formulaKey(value: string) {
  return equationKey(value.replace(REACTION_ARROW, '→'));
}

function equationKey(value: string) {
  return value.normalize('NFKC').replace(/−/g, '-').replace(/\s+/g, '');
}

function topicKey(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
}

function conditionAwareEquationKey(value: string) {
  const normalized = normalizeEquationNotation(value).replace(REACTION_ARROW, arrow => {
    if (['->', '→', '⟶', '⇒'].includes(arrow)) return '→';
    return arrow === '⇄' ? '⇌' : arrow;
  });
  return equationKey(normalized);
}

export async function findLessonReference(
  topic: string, current: ReactionData, activeVariant?: ReactionVariant,
  options?: { preserveEquationConditions?: boolean },
): Promise<LessonReference | undefined> {
  const strict = options?.preserveEquationConditions;
  const key = strict ? conditionAwareEquationKey : equationKey;
  const lines = topic.split('\n').map(key);
  const exact = authoredEquations.filter(entry => lines.includes(key(entry.equation)));
  const equation = equationIn(topic);
  const matches = strict || exact.length || !equation ? exact : authoredEquations.filter(entry => formulaKey(entry.equation) === formulaKey(equation.text));
  const match = matches.length === 1 ? matches[0] : undefined;
  if (match) {
    const reaction = match.reactionId === current.id ? current : await loadReaction(match.reactionId);
    const variant = 'variantId' in match ? reaction.variants?.find(item => item.id === match.variantId)
      : (reaction.id === current.id ? activeVariant : undefined) ?? reaction.variants?.[0];
    return { reaction, variant };
  }
  if (equation || matches.length || (strict && REACTION_ARROW.test(normalizeEquationNotation(topic)))) return;

  const normalized = topicKey(topic);
  const ids = new Set(catalog.filter(item => {
    const title = topicKey(item.title.split(/[（(]/, 1)[0]);
    return title.length >= 4 && (normalized.includes(title) || normalized.length >= 4 && title.includes(normalized));
  }).map(item => item.id));
  if (/\bE2\b/i.test(topic) || /溴乙烷.*消去/.test(topic)) ids.add('ch8-e2');
  if (/\bSN2\b/i.test(topic)) ids.add('ch8-sn2');
  if (ids.size !== 1) return;
  const [id] = ids;
  const reaction = id === current.id ? current : await loadReaction(id);
  const variant = reaction.variants?.find(item => normalized.includes(topicKey(item.conditionLabel)))
    ?? (id === current.id ? activeVariant : undefined) ?? reaction.variants?.[0];
  return { reaction, variant };
}

function sceneFor(reference?: LessonReference): LessonScene | undefined {
  return reference && { reactionId: reference.reaction.id, variantId: reference.variant?.id };
}

const SKETCH_GUIDANCE: Record<SketchFailure, string> = {
  syntax: '请核对反应箭头、物种写法和电荷。多价离子可写作 Fe³⁺ 或 Fe^3+。',
  balance: '反应式两边的原子数或净电荷不守恒。请核对系数和电荷后重新生成。',
  size: '当前 3D 示意支持每侧最多 36 个原子、10 个分子或离子。可选择一个较小的反应片段。',
  structure: '这条反应还需要具体的分子结构。可补充物质名称或结构简式，再用模型生成。',
  same: '当前结构中没有可展示的键连变化。可更换反应式，或继续使用文字教案。',
};

function addSketch(lesson: GeneratedLesson, structures?: unknown, endpointsOnly = false): GeneratedLesson {
  if (lesson.scene) return lesson;
  if (!lesson.equation) return { ...lesson, sceneMessage: '补充配平的反应式，或用模型从明确的反应描述中提取反应式。' };
  const sketch = buildReactionSketch(lesson.equation, structures);
  if ('reason' in sketch) return { ...lesson, sceneMessage: SKETCH_GUIDANCE[sketch.reason] };
  const allSteps = getTeachingSteps(sketch.reaction.keyframes ?? []);
  const steps = endpointsOnly ? allSteps.filter((_, index) => index === 0 || index === allSteps.length - 1) : allSteps;
  const inferredEquation = lesson.source === 'model' && !equationIn(lesson.input.topic);
  const notes = [...lesson.notes, '3D 画面展示两端结构和键连变化，坐标与原子对应为教学示意。'];
  if (inferredEquation) notes.push('反应式由模型根据描述推定，上课前请核对。');
  if (sketch.suggestions.length) {
    const source = lesson.source === 'model' ? '模型推定的结构' : '手动补充的结构';
    notes.push(source + '，请核对同分异构体和连接位置。' + sketch.suggestions.join('；'));
  }
  const linked = lesson.source === 'model'
    ? steps.map((step, i) => ({ title: step.title, description: step.cue + (lesson.activities[i] ? ' ' + lesson.activities[i].description : ''), t: step.frame.t }))
    : steps.map(step => ({ title: step.title, description: step.cue, t: step.frame.t }));
  return {
    ...lesson,
    title: lesson.source === 'equation' ? '反应式与 3D 键连变化' : lesson.title,
    activities: [...linked, ...(lesson.source === 'model' ? lesson.activities.slice(steps.length).map(activity => ({ ...activity, t: 1 })) : [])],
    scene: { reactionId: sketch.reaction.id, reaction: sketch.reaction },
    sceneMessage: inferredEquation ? '请先核对模型推定的反应式及结构。'
      : sketch.suggestions.length ? (lesson.source === 'model' ? '请先核对模型推定的结构。' : '请先核对手动补充的结构。')
      : undefined,
    notes,
  };
}

export function createLocalLesson(input: LessonInput, reference?: LessonReference, options?: {
  structures?: unknown;
  endpointsOnly?: boolean;
}): GeneratedLesson {
  if (reference) {
    const { reaction, variant } = reference;
    const steps = getTeachingSteps(variant?.keyframes ?? reaction.keyframes ?? []);
    const lesson = createLessonPlan(reaction, variant, steps);
    return {
      input, source: 'script', scene: sceneFor(reference),
      title: lesson.title, equation: lesson.equation, goals: lesson.goals, opening: lesson.opening,
      activities: steps.map(step => ({ title: step.title, description: step.cue, t: step.frame.t })),
      checkpoint: { question: lesson.checkpoint, answer: lesson.answer },
      notes: lesson.condition ? [lesson.condition] : [],
    };
  }

  const named = findSketchTopic(input.topic);
  const equation = equationIn(input.topic) ?? (named && equationIn(named.equation));
  if (equation) {
    const lesson = addSketch({
      input, source: 'equation', title: '反应式读写与守恒', equation: equation.text,
      goals: ['识读反应物、生成物和箭头的含义。', '逐种核对两侧元素与总电荷的守恒情况。'],
      opening: `展示输入的反应式，请学生指出左侧「${equation.before}」和右侧「${equation.after}」分别代表什么。`,
      activities: [
        { title: '读反应式', description: '标出箭头、系数和下标，再找出原式中明确写出的反应条件。' },
        { title: '列守恒表', description: '在两侧分别统计每种元素的原子总数。若出现离子，再分别计算两侧净电荷。' },
        { title: '解释与修订', description: input.audience === '大学'
          ? '解读化学计量关系，列出需要额外资料才能判断的反应条件和机理。'
          : '小组交换守恒表。如果需要配平，调整物种前的系数，并写出核对过程。' },
      ],
      checkpoint: {
        question: '如何判断这条反应式是否满足守恒？',
        answer: '列出每种元素在两侧的总原子数，并比较两侧净电荷。需要配平时改动系数，保持各物种的化学式。'
      },
      notes: ['反应条件和机理需结合教材或实验资料核对。'],
    }, options?.structures, options?.endpointsOnly);
    return named && lesson.scene ? { ...lesson, title: named.title } : lesson;
  }

  return addSketch({
    input, source: 'inquiry',
    title: input.topic.length > 36 ? input.topic.slice(0, 36) + '…' : input.topic,
    goals: ['从描述中提取研究对象和已知条件。', '区分已有证据、合理推测和需要补查的资料。'],
    opening: '请学生用一句话复述输入的反应描述，再圈出其中的物质、条件和现象。',
    activities: [
      { title: '提取已知信息', description: '给出或讨论反应物、可能的生成物和条件，标明哪些信息来自原始描述。' },
      { title: '写出待验证解释', description: '尝试写反应式或画出结构对照，列出仍需要核对的证据。' },
      { title: '比较与修订', description: '汇总不同推测，根据教材或老师提供的证据修订。' },
    ],
    checkpoint: { question: '你的解释依据是什么？还有哪一项需要核对？', answer: '先指出描述明确给出的证据，再说明缺少的资料，以及如何核对。' },
    notes: ['适合用于组织探究活动。确定生成物和机理前，请先补齐条件与证据。'],
  });
}

export function parseModelLesson(raw: string, input: LessonInput, reference?: LessonReference): GeneratedLesson {
  const invalid = () => new Error('模型教案格式不完整，可重试或切换到本地生成。');
  function object(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid();
    return value as Record<string, unknown>;
  }
  function text(value: unknown, max: number) {
    if (typeof value !== 'string' || !value.trim()) throw invalid();
    return value.trim().slice(0, max);
  }
  function items<T>(value: unknown, map: (entry: unknown) => T, max: number) {
    if (!Array.isArray(value) || value.length === 0) throw invalid();
    return value.slice(0, max).map(map);
  }
  let data;
  try {
    data = object(JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')));
  } catch {
    throw invalid();
  }
  const checkpoint = object(data.checkpoint);
  const activities = items(data.activities, value => {
    const item = object(value);
    return { title: text(item.title, 60), description: text(item.description, 400) };
  }, 6);
  const referenceSteps = reference && getTeachingSteps(reference.variant?.keyframes ?? reference.reaction.keyframes ?? []);
  const modelEquation = typeof data.equation === 'string' && normalizeEquationNotation(data.equation).slice(0, 280);
  return addSketch({
    input, source: 'model', scene: sceneFor(reference),
    title: text(data.title, 100),
    equation: equationIn(input.topic)?.text ?? reference?.variant?.equation ?? reference?.reaction.equation
      ?? (modelEquation || undefined),
    goals: items(data.goals, goal => text(goal, 160), 4),
    opening: text(data.opening, 400),
    activities: referenceSteps?.length ? activities.map((activity, index) => {
      const frameIndex = Math.round(index * (referenceSteps.length - 1) / Math.max(1, activities.length - 1));
      return { ...activity, t: referenceSteps[frameIndex].frame.t };
    }) : activities,
    checkpoint: { question: text(checkpoint.question, 240), answer: text(checkpoint.answer, 400) },
    notes: Array.isArray(data.notes) ? data.notes.slice(0, 3).filter(note => typeof note === 'string' && note.trim()).map(note => text(note, 200)) : [],
  }, data.structures);
}

export async function generateModelLesson(api: LessonApiConfig, input: LessonInput, reference: LessonReference | undefined, signal: AbortSignal) {
  if (input.topic.includes(api.apiKey)) throw new Error('请从反应描述中移除 API 密钥。');
  const known = reference && {
    title: reference.reaction.title,
    equation: reference.variant?.equation ?? reference.reaction.equation,
    steps: getTeachingSteps(reference.variant?.keyframes ?? reference.reaction.keyframes ?? []).map(step => [step.title, step.cue]),
  };
  const official = new URL(api.endpoint).hostname === 'api.deepseek.com';
  const raw = await completeLessonModel(api, {
    model: api.model,
    max_tokens: 2100,
    ...(official ? { thinking: { type: 'disabled' }, response_format: { type: 'json_object' } } : {}),
    messages: [
      {
        role: 'system',
        content: '拟一份简体中文化学教案，适配指定学段和课时。只输出 JSON，格式示例 {"title":"课题","equation":"","structures":{"reactants":[],"products":[]},"goals":["教学目标"],"opening":"导入问题","activities":[{"title":"环节","description":"学生任务和教师引导"}],"checkpoint":{"question":"检测题","answer":"参考答案"},"notes":["待核对事项"]}。给三个精炼环节，依次观察反应物、比较前后键连和核对生成物。保留用户提供的方程式，若疑似未配平，请提示核对。只有明确的反应描述才可推定配平方程式，不清楚则 equation 留空。equation 使用普通分子式或结构简式（如 CH3OCH3），不要写 SMILES。没有现成剧本时，只有确认结构身份的物种才可给 structures。reactants、products 各与方程式同侧物种一一对齐，系数不用展开。优先给带显式氢计数的 SMILES，例如乙醇 [CH3][CH2][OH]、乙醛 [CH3][CH]=O、氧气 O=O。拿不准的物种对应空字符串。资料不足时列为待确认，不编造机理、数据或实验条件。',
      },
      { role: 'user', content: JSON.stringify({ 课题输入: input.topic, 学段: input.audience, 总时长分钟: input.minutes, 剧本参考: known }) },
    ],
  }, signal);
  return parseModelLesson(raw, input, reference);
}

export function formatGeneratedLesson(lesson: GeneratedLesson) {
  return [
    '# ' + lesson.title,
    `${lesson.input.audience} · ${lesson.input.minutes} 分钟`,
    '原始输入：' + lesson.input.topic, lesson.equation,
    '## 教学目标', ...lesson.goals.map(goal => '- ' + goal),
    '## 课堂导入', lesson.opening,
    '## 教学过程', ...lesson.activities.map((step, index) => `${index + 1}. ${step.title}｜${step.description}`),
    '## 课堂检查', lesson.checkpoint.question, '参考答案：' + lesson.checkpoint.answer,
    ...lesson.notes.map(note => '- ' + note),
  ].filter(Boolean).join('\n');
}
