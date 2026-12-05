import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Maximize2, Minimize2 } from 'lucide-react';
import moleculeMark from '../../assets/molecule-mark.svg';
import { loadReaction } from '../../data/reactions';
import {
  advanceInquiry, getInquiryPanel, INITIAL_INQUIRY_PROGRESS, INQUIRIES, RELATION_CHOICES,
  type InquiryId, type InquiryProgress, type InquiryStage, type ReactionInquiry,
} from '../../data/reactionInquiries';
import { buildAlkyneStructures } from './alkyneStructures';
import { StructureDiagram } from './InquiryStructure';
import './inquiry.css';

const STEPS = ['写下预测', '标记证据', '换题验证'];
const PHASE_INDEX = { predict: 0, observe: 1, transfer: 2, done: 3 };

interface Attempt {
  progress: InquiryProgress;
  stage: InquiryStage;
  view: 'visual' | 'symbols';
  angle: number;
}

const INITIAL_ATTEMPT: Attempt = { progress: INITIAL_INQUIRY_PROGRESS, stage: 'before', view: 'visual', angle: 0 };
const choiceLabel = (choices: { id: string; label: string }[], id: string | null) => choices.find(choice => choice.id === id)?.label;

export default function InquiryWorkspace({ id, recording, onChoose, onClose, onToggleRecording, onFullscreen }: {
  id: InquiryId;
  recording: boolean;
  onChoose: (id: InquiryId) => void;
  onClose: () => void;
  onToggleRecording: () => void;
  onFullscreen?: () => void;
}) {
  const task = INQUIRIES.find(item => item.id === id) ?? INQUIRIES[0];
  const [attempts, setAttempts] = useState<Partial<Record<InquiryId, Attempt>>>({});
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 660px)').matches);
  const [structures, setStructures] = useState<ReturnType<typeof buildAlkyneStructures> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const titleHeading = useRef<HTMLHeadingElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const recordingToggle = useRef<HTMLButtonElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const { progress, stage, view, angle } = attempts[id] ?? INITIAL_ATTEMPT;
  const phase = progress.phase;
  const previousPhase = useRef({ id, phase });

  useEffect(() => titleHeading.current?.focus({ preventScroll: true }), []);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 660px)');
    const update = () => setCompact(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (id !== 'alkyne' || view !== 'visual' || structures) return;
    let active = true;
    setLoadError(false);
    loadReaction('ch5-alkyne-reduction').then(buildAlkyneStructures).then(result => {
      if (active) setStructures(result);
    }).catch(() => {
      if (active) setLoadError(true);
    });
    return () => { active = false; };
  }, [id, view, structures, loadAttempt]);

  useEffect(() => {
    const previous = previousPhase.current;
    previousPhase.current = { id, phase };
    if (previous.id !== id || previous.phase === phase) return;
    if (phase === 'observe') {
      workspace.current?.focus({ preventScroll: true });
      if (compact) workspace.current?.scrollIntoView({ block: 'nearest' });
    } else {
      questionHeading.current?.focus();
    }
  }, [id, phase, compact]);

  function setView(patch: Partial<Attempt>) {
    setAttempts(current => ({ ...current, [id]: { ...(current[id] ?? INITIAL_ATTEMPT), ...patch } }));
  }

  function act(action: Parameters<typeof advanceInquiry>[2]) {
    setAttempts(current => {
      const previous = current[id] ?? INITIAL_ATTEMPT;
      const next = advanceInquiry(task, previous.progress, action);
      if (next === previous.progress) return current;
      if (previous.progress.phase === 'predict' && next.phase === 'observe') {
        return { ...current, [id]: { ...previous, progress: next, stage: 'after', view: 'visual' } };
      }
      if (previous.progress.phase === 'observe' && next.phase === 'transfer') {
        return { ...current, [id]: { ...previous, progress: next, stage: 'after' } };
      }
      return { ...current, [id]: { ...previous, progress: next } };
    });
  }

  const mark = phase === 'observe' ? (choice: string) => act({ type: 'choose', choice }) : undefined;
  const evidence = choiceLabel(task.evidence, progress.evidence);
  const note = view === 'symbols' ? '两组同步显示同一反应阶段'
    : evidence ? `对照标记 · ${evidence}`
    : phase === 'observe' ? '点图中标记选择证据'
    : id === 'alkyne' ? '结构视图仅显示底物或有机产物' : '水溶液粒子示意';
  const notebook = <Notebook task={task} progress={progress} heading={questionHeading}
    onChoose={choice => act({ type: 'choose', choice })} onSubmit={() => act({ type: 'submit' })} />;

  return (
    <div className="reaction-inquiry" data-recording={recording}>
      <header className="ri-top">
        <button className="ri-brand" type="button" aria-label="返回课堂" onClick={onClose}>
          <ArrowLeft size={15} aria-hidden="true" /><img src={moleculeMark} width={28} height={28} alt="" /><span>分子反应课堂</span>
        </button>
        <div className="ri-tools">
          <label className="ri-task-picker"><span>当前探究</span>
            <select aria-label="当前探究" value={id} onChange={event => {
              const next = INQUIRIES.find(item => item.id === event.target.value);
              if (next) onChoose(next.id);
            }}>
              {INQUIRIES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          {recording && onFullscreen && <button className="ri-record-toggle ri-native-fullscreen" type="button" aria-label="全屏录演" onClick={() => {
            recordingToggle.current?.focus({ preventScroll: true });
            onFullscreen();
          }}>
            <Maximize2 size={15} aria-hidden="true" /><span>全屏</span>
          </button>}
          <button ref={recordingToggle} className="ri-record-toggle" type="button" aria-label={recording ? '退出录演' : '录演模式'} data-active={recording} onClick={onToggleRecording}>
            {recording ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
            <span>{recording ? '退出录演' : '录演模式'}</span>
          </button>
        </div>
      </header>

      <main className="ri-page">
        <div className="ri-heading">
          <p>反应探究</p>
          <h1 ref={titleHeading} tabIndex={-1}>{task.title}</h1>
          <div className="ri-context"><span><b>保持</b>{task.fixed}</span><span><b>改变</b>{task.variable}</span></div>
        </div>
        <div className="ri-desk">
          <ol className="ri-steps" aria-label="探究进度">
            {STEPS.map((step, index) => {
              const complete = index < PHASE_INDEX[phase];
              return <li key={step} data-complete={complete} aria-current={index === PHASE_INDEX[phase] ? 'step' : undefined}>
                <span className="ri-step-index" aria-hidden="true">{complete ? <Check size={12} /> : index + 1}</span>
                {step}
              </li>;
            })}
          </ol>
          <div className="ri-layout" data-phase={phase}>
            {compact && phase !== 'observe' && notebook}
            <section ref={workspace} tabIndex={-1} className="ri-workspace" aria-label="反应对照">
              <div className="ri-bar">
                <div className="ri-group" role="group" aria-label="反应阶段">
                  <button type="button" aria-pressed={stage === 'before'} onClick={() => setView({ stage: 'before' })}>反应前</button>
                  <button type="button" aria-pressed={stage === 'after'} disabled={phase === 'predict'} onClick={() => setView({ stage: 'after' })}>反应后</button>
                </div>
                <div className="ri-group" role="group" aria-label="证据表示">
                  <button type="button" aria-pressed={view === 'visual'} onClick={() => setView({ view: 'visual' })}>{task.visual}</button>
                  <button type="button" aria-pressed={view === 'symbols'} onClick={() => setView({ view: 'symbols' })}>符号</button>
                </div>
              </div>
              <div className="ri-comparison">
                {task.conditions.map((condition, index) => {
                  const label = index === 0 ? 'A' : 'B';
                  const item = getInquiryPanel(condition, stage, phase);
                  const structure = structures?.[index][stage];
                  return (
                    <article className="ri-panel" data-condition={label.toLowerCase()} key={label}>
                      <div className="ri-condition"><span className="ri-letter">{label}</span><div><h2>{condition.name}</h2><p>{condition.detail}</p></div></div>
                      <div className="ri-image">
                        {view === 'symbols' ? <div className="ri-symbols">
                          <p className="ri-formula">{item.formula}</p>
                          {item.clue && <p className="ri-symbol-clue">{item.clue}</p>}
                        </div>
                          : id === 'neutralization' ? <Particles label={label} stage={stage} selected={progress.evidence} onMark={mark} />
                          : structure ? <StructureDiagram structure={structure} angle={angle} group={label} caption={item.caption} description={item.clue}
                            selected={progress.evidence} onMark={stage === 'after' ? mark : undefined} />
                          : <p className="ri-loading">{loadError ? item.formula : '正在载入结构…'}</p>}
                      </div>
                      {item.evidence ? <p className="ri-evidence-callout">
                        <strong>{label} · {item.evidence}</strong><span>{item.caption}</span>
                      </p> : <p className="ri-caption">{id === 'neutralization' && stage === 'after' && view === 'symbols' ? '净离子方程式' : item.caption}</p>}
                    </article>
                  );
                })}
              </div>
              {id === 'alkyne' && view === 'visual' && (structures ? (
                <label className="ri-angle"><span>同步旋转</span>
                  <input type="range" min={-55} max={55} step={5} value={angle} aria-label="同步旋转" onChange={event => setView({ angle: Number(event.target.value) })} />
                  <span className="ri-angle-value">{angle}°</span>
                </label>
              ) : loadError && <div className="ri-load-error" role="alert">结构载入失败，可用符号继续。<button type="button" onClick={() => setLoadAttempt(previous => previous + 1)}>重试</button></div>)}
              {compact && phase === 'observe' && notebook}
              <div className="ri-footer">
                <span aria-live="polite">{note}</span>
                <a href={task.reference} target="_blank" rel="noopener noreferrer">化学依据<ArrowUpRight size={13} aria-hidden="true" /></a>
              </div>
            </section>
            {!compact && notebook}
          </div>
        </div>
      </main>
    </div>
  );
}

function Particles({ label, stage, selected, onMark }: {
  label: 'A' | 'B'; stage: InquiryStage; selected: string | null; onMark?: (id: string) => void;
}) {
  const particles = [
    ...(stage === 'after' ? [{ label: 'H₂O', mark: 'reacting' }] : [{ label: 'H⁺', mark: 'reacting' }, { label: 'OH⁻', mark: 'reacting' }]),
    { label: 'Na⁺', mark: '' },
    { label: label === 'A' ? 'Cl⁻' : 'NO₃⁻', mark: 'spectators' },
  ];
  return (
    <div className="ri-particle-set" aria-label={stage === 'after' ? '反应后粒子' : '反应物中的粒子'}>
      {particles.map(particle => {
        const traced = selected === particle.mark;
        const classes = `ri-particle${traced ? ' ri-traced' : ''}${particle.label === 'H₂O' ? ' ri-water' : ''}`;
        return onMark && particle.mark ? <button key={particle.label} type="button" className={classes}
          aria-label={`${label} 组 ${particle.label}`} aria-pressed={traced} onClick={() => onMark(particle.mark)}>{particle.label}</button>
          : <span key={particle.label} className={classes}>{particle.label}</span>;
      })}
    </div>
  );
}

function Notebook({ task, progress, heading, onChoose, onSubmit }: {
  task: ReactionInquiry; progress: InquiryProgress; heading: React.RefObject<HTMLHeadingElement>;
  onChoose: (choice: string) => void; onSubmit: () => void;
}) {
  const { phase, prediction, evidence, transfer, retry } = progress;
  const previousChoice = choiceLabel(RELATION_CHOICES, prediction);
  const finalChoice = choiceLabel(RELATION_CHOICES, task.answer);
  const title = phase === 'predict' ? task.prediction : phase === 'observe' ? '哪一处证据能回答刚才的问题？'
    : phase === 'transfer' ? task.transfer : '本次探究记录';
  const options = phase === 'predict' ? RELATION_CHOICES : phase === 'observe' ? task.evidence : task.transferChoices;
  const selected = phase === 'predict' ? prediction : phase === 'observe' ? evidence : transfer;
  const feedback = phase === 'observe' && retry ? task.evidenceHint : phase === 'transfer' && retry ? task.transferHint
    : phase === 'transfer' ? task.conclusion : '';

  return (
    <section className="ri-notebook" aria-label="探究记录">
      <div className="ri-controls">
        {phase !== 'predict' && <p className="ri-record">你的原判断 · {previousChoice}</p>}
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        {phase === 'done' ? (
          <dl className="ri-result-record">
            <div><dt>本题结论</dt><dd>{task.conclusion}</dd></div>
            <div><dt>复测通过</dt><dd>{task.transferExplanation}</dd></div>
          </dl>
        ) : (
          <>
            {phase === 'transfer' && <p className="ri-record">已确认 · {finalChoice}</p>}
            <div className="ri-choice-list" data-kind={phase}>
              {options.map(choice => <button key={choice.id} type="button" aria-pressed={selected === choice.id} onClick={() => onChoose(choice.id)}>{choice.label}</button>)}
            </div>
            <button type="button" className="ri-primary" onClick={onSubmit} disabled={!selected}>
              {phase === 'predict' ? '记录预测，对比反应后' : phase === 'observe' ? '核对我的证据' : '检查复测'}
            </button>
          </>
        )}
        <div aria-live="polite" className="ri-feedback">
          {feedback && <p className="ri-message" data-result={retry ? 'retry' : 'correct'}>{feedback}</p>}
        </div>
      </div>
    </section>
  );
}
