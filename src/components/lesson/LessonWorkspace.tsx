import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, BookOpenCheck, Check, ChevronRight, Clipboard, Crosshair, MessageCircle, Search, Send, Sparkles } from 'lucide-react';
import type { ReactionData, ReactionVariant } from '../../types/reaction';
import {
  createLessonPlan, findLessonAnswer, formatLessonPlan, getLessonAnswer, LESSON_QUESTIONS,
} from '../../utils/lessonPlan';
import { askLessonModel, type LessonApiConfig } from '../../utils/lessonModel';
import type { LessonGenerationState } from '../../utils/lessonGeneration';
import type { TeachingStep } from '../../utils/teachingSteps';
import { LessonApiSettings } from './LessonApiSettings';
import { LessonGenerator } from './LessonGenerator';
import './lesson.css';

interface LessonWorkspaceProps {
  visible: boolean;
  reaction: ReactionData;
  variant?: ReactionVariant;
  steps: TeachingStep[];
  stepIndex: number;
  onSeek: (t: number) => void;
  api: LessonApiConfig | null;
  onApiChange: (config: LessonApiConfig | null) => void;
  generator: LessonGenerationState;
}

type QuestionId = (typeof LESSON_QUESTIONS)[number]['id'];
type Turn = { question: string; answer: string; step?: { title: string; t: number }; model?: string };

export function LessonWorkspace({ visible, reaction, variant, steps, stepIndex, onSeek, api, onApiChange, generator }: LessonWorkspaceProps) {
  const [tab, setTab] = useState<'generate' | 'plan' | 'assistant'>('generate');
  const [visitedAssistant, setVisitedAssistant] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState('');
  const workspace = useRef<HTMLDivElement>(null);
  const lesson = useMemo(() => createLessonPlan(reaction, variant, steps), [reaction, variant, steps]);

  function switchTab(next: typeof tab) {
    if (next === tab) return;
    if (next === 'assistant') setVisitedAssistant(true);
    if (next === 'plan') setCopyFeedback('');
    setTab(next);
    workspace.current?.closest('.inspector-scroll')?.scrollTo(0, 0);
  }

  async function copyPlan() {
    try {
      await navigator.clipboard.writeText(formatLessonPlan(lesson));
      setCopyFeedback('已复制教案');
    } catch {
      setCopyFeedback('无法访问剪贴板，请选择文字复制。');
    }
  }

  return (
    <div className="lesson-workspace" ref={workspace}>
      <div className="lesson-tabs" aria-label="教案工作区">
        <button type="button" aria-pressed={tab === 'generate'} onClick={() => switchTab('generate')}><Sparkles size={14} />生成教案</button>
        <button type="button" aria-pressed={tab === 'plan'} onClick={() => switchTab('plan')}><BookOpenCheck size={14} />当前剧本</button>
        <button type="button" aria-pressed={tab === 'assistant'} onClick={() => switchTab('assistant')}><MessageCircle size={15} />课堂问答</button>
      </div>
      <div hidden={tab !== 'generate'}>
        <LessonGenerator visible={visible && tab === 'generate'} reaction={reaction} variant={variant}
          activeTime={steps[stepIndex]?.frame.t} api={api} onApiChange={onApiChange} {...generator} />
      </div>
      {tab === 'plan' ? (
        <div className="lesson-stack">
          <section className="lesson-brief">
            <p className="lesson-time">约 {lesson.walkthroughMinutes + 4} 分钟</p>
            <h2>{lesson.title}</h2>
            {lesson.condition && <p className="lesson-condition">{lesson.condition}</p>}
            <button className="workspace-button lesson-copy" type="button" onClick={copyPlan}>
              {copyFeedback === '已复制教案' ? <Check size={14} /> : <Clipboard size={14} />}复制教案
            </button>
            {copyFeedback && <p className="lesson-copy-status" role="status">{copyFeedback}</p>}
          </section>
          <section className="inspector-section lesson-section">
            <h3>教学目标</h3>
            <ul>{lesson.goals.map(goal => <li key={goal}>{goal}</li>)}</ul>
          </section>
          <section className="inspector-section lesson-section">
            <div className="lesson-section-heading"><h3>课堂导入</h3><small>2 分钟</small></div>
            <p>{lesson.opening}</p>
            <button className="lesson-text-button" type="button" onClick={() => onSeek(0)}>定位起始模型<ArrowUpRight size={13} /></button>
          </section>
          <section className="inspector-section lesson-section">
            <div className="lesson-section-heading"><h3>分步观察</h3><small>{lesson.walkthroughMinutes} 分钟</small></div>
            <ol className="lesson-step-list">
              {steps.map((step, index) => (
                <li key={step.frameIndex}>
                  <button
                    type="button" aria-current={index === stepIndex ? 'step' : undefined}
                    onClick={() => onSeek(step.frame.t)}
                  >
                    <span aria-hidden="true">{index + 1}</span>
                    <span><strong>{step.title}</strong><small>{step.cue}</small></span>
                    <ChevronRight size={15} />
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <section className="inspector-section lesson-section">
            <div className="lesson-section-heading"><h3>课堂检查</h3><small>2 分钟</small></div>
            <p>{lesson.checkpoint}</p>
            <button className="lesson-text-button" type="button" onClick={() => onSeek(lesson.checkpointT)}>定位检查步骤<ArrowUpRight size={13} /></button>
            <details className="step-explanation"><summary>查看参考答案</summary><p>{lesson.answer}</p></details>
          </section>
        </div>
      ) : null}
      {visitedAssistant && (
        <div hidden={tab !== 'assistant'}>
          <LessonAssistant key={reaction.id + '/' + (variant?.id ?? '')}
            lesson={lesson} stepIndex={stepIndex} onSeek={onSeek} api={api} onApiChange={onApiChange} />
        </div>
      )}
    </div>
  );
}

function LessonAssistant({ lesson, stepIndex, onSeek, api, onApiChange }: {
  lesson: ReturnType<typeof createLessonPlan>;
  stepIndex: number;
  onSeek: (t: number) => void;
  api: LessonApiConfig | null;
  onApiChange: (config: LessonApiConfig | null) => void;
}) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController>();
  const conversation = useRef<HTMLDivElement>(null);
  const step = lesson.steps[stepIndex];

  useEffect(() => {
    setSending(false);
    setError('');
    setTurns(previous => previous.filter(turn => !turn.model));
    return () => {
      const current = pending.current;
      pending.current = undefined;
      current?.abort();
    };
  }, [api]);

  useEffect(() => {
    if (conversation.current && turns.length) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [turns]);

  function addTurn(question: string, result: ReturnType<typeof getLessonAnswer>) {
    setTurns(previous => [...previous.slice(-9), {
      question,
      answer: result?.text ?? '这份剧本里没有找到对应说明。可以试试步骤名、键名或角度。',
      step: result && { title: result.step.title, t: result.step.frame.t },
    }]);
  }

  function preset(questionId: QuestionId) {
    const question = LESSON_QUESTIONS.find(item => item.id === questionId);
    if (question) addTurn(question.label, getLessonAnswer(lesson, stepIndex, questionId));
  }

  function search() {
    const question = draft.trim();
    if (!question) return;
    setError('');
    addTurn(question, findLessonAnswer(lesson, stepIndex, question));
    setDraft('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api) return search();
    const question = draft.trim();
    if (!question || !step || pending.current) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 18_000);
    pending.current = controller;
    setSending(true);
    setError('');
    try {
      const history = turns.filter(turn => turn.model).slice(-2).flatMap(turn => [
        { role: 'user' as const, content: turn.question }, { role: 'assistant' as const, content: turn.answer },
      ]);
      const answer = await askLessonModel(api, question, { title: lesson.title, equation: lesson.equation, condition: lesson.condition, step }, history, controller.signal);
      if (pending.current !== controller) return;
      setTurns(previous => [...previous.slice(-9), {
        question, answer, model: api.model, step: { title: step.title, t: step.frame.t },
      }]);
      setDraft('');
    } catch (reason) {
      if (pending.current !== controller) return;
      const message = controller.signal.aborted ? '接口响应超时，问题已保留。'
        : reason instanceof TypeError ? '浏览器无法连接此接口。请检查网络和接口的跨域设置。'
        : reason instanceof Error ? reason.message : '暂时未收到答复。';
      setError(message);
    } finally {
      window.clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = undefined;
        setSending(false);
      }
    }
  }

  return (
    <section className="lesson-stack lesson-assistant" aria-label="课堂问答">
      <div className="lesson-brief">
        <div className="lesson-brief-line"><Crosshair size={16} /><span>当前讲解步骤</span></div>
        <h2>{step?.title ?? '选择一个步骤'}</h2>
        <p>{step?.cue}</p>
      </div>
      <div className="lesson-prompts" aria-label="推荐课堂问题">
        {LESSON_QUESTIONS.map(question => (
          <button key={question.id} type="button" onClick={() => preset(question.id)} disabled={!step}>{question.label}</button>
        ))}
      </div>
      {turns.length > 0 && (
        <div className="lesson-dialogue" role="log" aria-label="课堂对话记录" ref={conversation}>
          {turns.map(({ question, answer, model, step: source }, index) => (
            <div className="lesson-turn" key={index}>
              <p className="lesson-user-message">{question}</p>
              <div className="lesson-answer">
                <small>{model || (source ? '剧本解答' : '未找到相关步骤')}</small>
                <p>{answer}</p>
                {source && <button className="lesson-text-button" type="button" onClick={() => onSeek(source.t)}>
                  查看「{source.title}」<ArrowUpRight size={13} />
                </button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <form className="lesson-composer" onSubmit={submit}>
        <label htmlFor="lesson-question">{api ? '结合当前步骤提问' : '在当前剧本中提问'}</label>
        <textarea id="lesson-question" value={draft} rows={2} maxLength={api ? 480 : 160} readOnly={sending}
          onChange={event => setDraft(event.target.value)} placeholder="例如：哪一步显示了 180° 的二面角？" />
        <div>
          <small>{api ? new URL(api.endpoint).hostname : '回答来自剧本'}</small>
          <div className="lesson-composer-actions">
            {api && <button className="lesson-text-button" type="button" onClick={search} disabled={!draft.trim() || sending}>查剧本</button>}
            <button className="workspace-button" type="submit" disabled={!draft.trim() || sending}>
              {api ? <Send size={14} /> : <Search size={14} />}{sending ? '回答中…' : api ? '询问模型' : '查找'}
            </button>
          </div>
        </div>
      </form>
      {error && <p className="lesson-api-error" role="alert">{error}</p>}
      <LessonApiSettings api={api} onChange={onApiChange} />
    </section>
  );
}
