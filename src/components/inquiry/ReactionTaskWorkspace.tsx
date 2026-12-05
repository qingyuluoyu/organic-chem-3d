import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Crosshair, X } from 'lucide-react';
import type { ReactionData } from '../../types/reaction';
import { getTaskPaths, resolveReactionTask, type ReactionTaskDraft, type TaskChoice, type TaskEvidence, type TaskKind } from '../../utils/reactionTask';
import { getTrackingViewEvidence, projectTrackingMark, readTrackingView, type CapturedTaskSeed, type TrackingView } from '../../utils/reactionTracking';
import type { SavedTrackingTask } from '../../utils/trackingFile';
import './reaction-task.css';

const CHOICES = ['A', 'B'] as const;
const captureProgress = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 6 });

export interface TaskViewOptions {
  view: TrackingView;
  revealMark: boolean;
  pickAtom: boolean;
  identify?: boolean;
}

function resolveCapturedTask(draft: ReactionTaskDraft, a?: TaskEvidence, b?: TaskEvidence): ReturnType<typeof resolveReactionTask> {
  const question = draft.question.trim();
  const transferQuestion = draft.transferQuestion.trim();
  const transferAnswer = draft.transferAnswer.trim();
  if (!a || !b || !question || question.length > 160 || transferQuestion.length > 160 || transferAnswer.length > 320
    || Boolean(transferQuestion) !== Boolean(transferAnswer)) return null;
  return {
    question, kind: draft.kind, correct: draft.correct, choices: { A: a, B: b },
    transfer: transferQuestion ? { question: transferQuestion, answer: transferAnswer } : undefined,
  };
}

export default function ReactionTaskWorkspace({ reaction, currentPath, currentFrame, seed, savedTask, pickedAtomId, onEvidence, onSaveTask, onClose }: {
  reaction: ReactionData;
  currentPath: string;
  currentFrame: number;
  seed?: CapturedTaskSeed;
  savedTask?: SavedTrackingTask;
  pickedAtomId?: string;
  onEvidence: (evidence: TaskEvidence, options?: TaskViewOptions) => void;
  onSaveTask?: (task: SavedTrackingTask) => void;
  onClose: () => void;
}) {
  const paths = useMemo(() => getTaskPaths(reaction).filter(path => path.steps.length > 0), [reaction]);
  const base = paths.find(path => path.id === currentPath && path.steps.length > 1) ?? paths.find(path => path.steps.length > 1) ?? paths[0];
  const [draft, setDraft] = useState<ReactionTaskDraft>(() => {
    const first = base.steps.find(step => step.frameIndex === currentFrame) ?? base.steps[0];
    const alternate = base.steps.find(step => step.frameIndex !== first.frameIndex) ?? first;
    return {
      kind: seed?.kind ?? 'observation', question: savedTask?.question ?? '', correct: savedTask?.correct ?? 'A',
      a: { pathId: base.id, frameIndex: first.frameIndex }, b: { pathId: base.id, frameIndex: alternate.frameIndex },
      transferQuestion: savedTask?.transferQuestion ?? '', transferAnswer: savedTask?.transferAnswer ?? '',
    };
  });
  const [mode, setMode] = useState<SavedTrackingTask['mode']>(savedTask?.mode ?? 'choice');
  const [hideMark, setHideMark] = useState(savedTask?.hideMark ?? true);
  const [student, setStudent] = useState(false);
  const [answer, setAnswer] = useState<TaskChoice | null>(null);
  const [submitted, setSubmitted] = useState<string>();
  const [explanation, setExplanation] = useState('');
  const [showReference, setShowReference] = useState(false);
  const [active, setActive] = useState<TaskChoice | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const captured = useMemo(() => seed && ({ A: getTrackingViewEvidence(reaction, seed.a), B: getTrackingViewEvidence(reaction, seed.b) }), [reaction, seed]);
  const referenceView = draft.correct === 'A' ? seed?.a : seed?.b;
  const markedAtom = useMemo(() => {
    if (!referenceView || referenceView.selection?.target.kind !== 'atom') return;
    const frame = readTrackingView(reaction, referenceView);
    if (!frame) return;
    const mark = projectTrackingMark(reaction, referenceView.selection, referenceView.pathId, frame.snapshot);
    return frame.atoms.find(atom => atom.id === mark.atomId);
  }, [reaction, referenceView]);
  const task = seed ? resolveCapturedTask(draft, captured?.A, captured?.B) : resolveReactionTask(reaction, draft);
  const identify = mode === 'identify' && Boolean(markedAtom);
  const complete = submitted !== undefined && submitted === (identify ? markedAtom?.id : task?.correct);
  const showFeedback = complete || Boolean(submitted && (!identify || submitted === pickedAtomId));

  useEffect(() => heading.current?.focus({ preventScroll: true }), [student]);

  function changeKind(kind: TaskKind) {
    if (kind === draft.kind) return;
    const other = kind === 'comparison' ? paths.find(path => path.id !== base.id) ?? base : base;
    setDraft(previous => ({ ...previous, kind, correct: 'A',
      a: { pathId: base.id, frameIndex: (kind === 'comparison' ? base.steps[base.steps.length - 1] : base.steps[0]).frameIndex },
      b: { pathId: other.id, frameIndex: (kind === 'comparison' ? other.steps[other.steps.length - 1] : base.steps[1]).frameIndex },
    }));
    setActive(null);
  }

  function showEvidence(choice: TaskChoice, evidence: TaskEvidence, options?: Omit<TaskViewOptions, 'view'>) {
    const view = choice === 'A' ? seed?.a : seed?.b;
    onEvidence(evidence, view && {
      view, revealMark: options?.revealMark ?? true, pickAtom: options?.pickAtom ?? false, identify: options?.identify,
    });
    setActive(choice);
  }

  function showChoice(choice: TaskChoice) {
    if (!task) return;
    showEvidence(choice, task.choices[choice], { revealMark: !hideMark || (complete && choice === task.correct), pickAtom: false });
  }

  function startPreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task) return;
    setStudent(true);
    setAnswer(null);
    setSubmitted(undefined);
    setExplanation('');
    setShowReference(false);
    const first = identify ? task.correct : 'A';
    showEvidence(first, task.choices[first], { revealMark: !identify && !hideMark, pickAtom: identify, identify });
    if (seed) onSaveTask?.({
      question: task.question, correct: task.correct, mode: identify ? 'identify' : 'choice', hideMark: identify || hideMark,
      transferQuestion: task.transfer?.question ?? '', transferAnswer: task.transfer?.answer ?? '',
    });
  }

  function checkEvidence() {
    if (!task) return;
    if (identify) {
      if (!pickedAtomId) return;
      setSubmitted(pickedAtomId);
      if (pickedAtomId === markedAtom?.id) {
        showEvidence(task.correct, task.choices[task.correct], { revealMark: true, pickAtom: false, identify: true });
      }
    } else if (answer) {
      setSubmitted(answer);
      showEvidence(answer, task.choices[answer], { revealMark: !hideMark || answer === task.correct, pickAtom: false });
    }
  }

  return (
    <aside className="lab-inspector reaction-task" data-open="true" data-student={student} aria-label={student ? '学生任务预览' : '当前反应出题'}>
      <div className="inspector-heading">
        <span className="inspector-icon"><Crosshair size={18} aria-hidden="true" /></span>
        <h2 ref={heading} tabIndex={-1}>{student ? '学生任务预览' : '用当前反应出题'}</h2>
        <button className="workspace-button reaction-task-close" type="button" aria-label={seed ? '返回结构追踪' : '退出出题'} onClick={onClose}><X size={16} aria-hidden="true" /></button>
      </div>
      {student && task ? <div className="inspector-scroll reaction-task-body">
        <p className="reaction-task-context">{reaction.title}</p>
        <h3>{task.question}</h3>
        {identify ? !complete && <div className="reaction-task-instruction">
          <p>在结构视图中点选一个原子，再核对你的选择。</p>
          <p className="reaction-task-pick-status" role="status">{pickedAtomId ? '已选中一个原子' : ''}</p>
        </div> : <>
          <div className="reaction-task-scenes" aria-label="观察画面">
            {CHOICES.map(choice => <button className="workspace-button" type="button" key={choice} aria-pressed={active === choice}
              onClick={() => showChoice(choice)}>查看 {choice} 画面</button>)}
          </div>
          <fieldset className="reaction-task-answer">
            <legend>哪个画面支持你的判断？</legend>
            {CHOICES.map(choice => <label key={choice}><input type="radio" name="reaction-task-answer" checked={answer === choice} disabled={complete} onChange={() => {
              setAnswer(choice);
              setSubmitted(undefined);
              showChoice(choice);
            }} />{choice} 画面</label>)}
          </fieldset>
        </>}
        {!complete && <button className="workspace-button reaction-task-primary" type="button" disabled={identify ? !pickedAtomId : !answer} onClick={checkEvidence}>核对证据</button>}
        {showFeedback && <div className="reaction-task-feedback" data-correct={complete} role="status">
          {complete ? <><strong>{identify && markedAtom ? `已找到 ${markedAtom.isotopeTag ?? markedAtom.label ?? markedAtom.id}` : `${task.correct} · ${task.choices[task.correct].title}`}</strong>
            {task.kind === 'comparison' && <p>{task.choices[task.correct].condition}</p>}
            <p>{task.choices[task.correct].cue}</p>
          </> : identify ? '再观察结构，试着选择另一个原子。' : '再对照两个画面，找出能支持题目判断的那一幅。'}
        </div>}
        {complete && task.transfer && <div className="reaction-task-transfer">
          <label>换题验证<span>{task.transfer.question}</span><textarea value={explanation} onChange={event => setExplanation(event.target.value)} maxLength={480} /></label>
          <button type="button" className="workspace-button" disabled={!explanation.trim()} onClick={() => setShowReference(value => !value)}>{showReference ? '收起参考答案' : '查看参考答案'}</button>
          {showReference && <p className="reaction-task-feedback" role="status">{task.transfer.answer}</p>}
        </div>}
        <button className="workspace-button" type="button" onClick={() => {
          if (seed && active) showEvidence(active, task.choices[active]);
          setStudent(false);
        }}>继续编辑</button>
      </div> : <form className="inspector-scroll reaction-task-body" onSubmit={startPreview}>
        <p className="reaction-task-context">{reaction.title}</p>
        {!seed && <label>题型<select value={draft.kind} onChange={event => changeKind(event.target.value as TaskKind)}>
          <option value="observation">逐步观察</option>
          {paths.length > 1 && <option value="comparison">条件对比</option>}
        </select></label>}
        <label>题目<textarea value={draft.question} maxLength={160} required placeholder="写下希望学生通过画面回答的问题" onChange={event => setDraft({ ...draft, question: event.target.value })} /></label>
        <div className="reaction-task-targets">
          {CHOICES.map(choice => {
            if (seed) {
              const evidence = captured?.[choice];
              const exactStep = evidence && paths.find(path => path.id === evidence.pathId)?.steps.some(step => step.frame.t === evidence.t);
              return <fieldset key={choice}>
                <legend>{choice} 画面</legend>
                {evidence ? <>
                  <strong className="reaction-task-capture-title">{exactStep ? evidence.title : '模型插值画面'}</strong>
                  <p className="reaction-task-context">{evidence.condition && `${evidence.condition} · `}{captureProgress.format(evidence.t)}</p>
                  <button type="button" className="workspace-button" aria-pressed={active === choice} onClick={() => showEvidence(choice, evidence)}>定位 {choice} 画面</button>
                </> : <p className="reaction-task-context">画面无法恢复</p>}
              </fieldset>;
            }
            const key = choice === 'A' ? 'a' : 'b';
            const target = draft[key];
            const path = paths.find(item => item.id === target.pathId) ?? base;
            const step = path.steps.find(item => item.frameIndex === target.frameIndex);
            return <fieldset key={choice}>
              <legend>{choice} 画面</legend>
              {draft.kind === 'comparison' && <label>{choice} 条件<select value={path.id} onChange={event => {
                const next = paths.find(item => item.id === event.target.value);
                if (!next) return;
                setDraft({ ...draft, [key]: { pathId: next.id, frameIndex: next.steps[next.steps.length - 1].frameIndex } });
                setActive(null);
              }}>{paths.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
              <label>{choice} 步骤<select value={target.frameIndex} onChange={event => {
                setDraft({ ...draft, [key]: { ...target, frameIndex: Number(event.target.value) } });
                setActive(null);
              }}>{path.steps.map(item => <option key={item.frameIndex} value={item.frameIndex}>{item.title}</option>)}</select></label>
              {step && <button type="button" className="workspace-button" aria-pressed={active === choice} onClick={() => showEvidence(choice, { pathId: path.id, t: step.frame.t, title: step.title, cue: step.cue })}>定位 {choice} 画面</button>}
            </fieldset>;
          })}
        </div>
        <label>参考画面<select value={draft.correct} onChange={event => setDraft({ ...draft, correct: event.target.value as TaskChoice })}>
          <option value="A">A 画面</option><option value="B">B 画面</option>
        </select></label>
        {seed && <>
          <label>作答方式<select value={identify ? 'identify' : 'choice'} onChange={event => setMode(event.target.value as SavedTrackingTask['mode'])}>
            <option value="choice">选择证据画面</option>
            <option value="identify" disabled={!markedAtom}>指认原子</option>
          </select></label>
          {!markedAtom && <p className="reaction-task-context">参考画面保存了原子标记后，可出指认题。</p>}
          <label className="reaction-task-mark-setting">
            <input type="checkbox" checked={identify || hideMark} disabled={identify} onChange={event => setHideMark(event.target.checked)} />
            答对后显示老师的标记
          </label>
        </>}
        <details className="reaction-task-transfer" open={Boolean(savedTask?.transferQuestion) || undefined}>
          <summary>添加复测题</summary>
          <label>复测问题<input maxLength={160} value={draft.transferQuestion} onChange={event => setDraft({ ...draft, transferQuestion: event.target.value })} /></label>
          <label>参考答案<textarea maxLength={320} value={draft.transferAnswer} onChange={event => setDraft({ ...draft, transferAnswer: event.target.value })} /></label>
        </details>
        {draft.question.trim() && !task && <p className="reaction-task-invalid" role="status">{seed ? '请检查保存的画面。' : '请选择两个不同画面。'}填写复测时，请同时提供问题和参考答案。</p>}
        <button type="submit" className="workspace-button reaction-task-primary" disabled={!task}>预览学生任务<ArrowRight size={14} aria-hidden="true" /></button>
      </form>}
    </aside>
  );
}
