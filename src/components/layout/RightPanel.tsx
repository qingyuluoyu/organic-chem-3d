import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Box, ChartNoAxesCombined, ChevronsUpDown, Crosshair, FileQuestion, FlaskConical, Lightbulb, Ruler, X } from 'lucide-react';
import { Keyframe, ReactionData, ReactionVariant } from '../../types/reaction';
import { FrameSnapshot } from '../../utils/interpolation';
import { TeachingStep } from '../../utils/teachingSteps';
import { ChemicalEquation } from '../common/ChemicalEquation';
import { EnergyDiagram } from '../energy/EnergyDiagram';
import { SceneLoadBoundary } from '../viewer/SceneLoadBoundary';
import type { LessonApiConfig } from '../../utils/lessonModel';
import type { LessonGenerationState } from '../../utils/lessonGeneration';
import type { ChallengeWorkspaceProps } from '../challenge/ChallengeWorkspace';

const LessonWorkspace = lazy(() =>
  import('../lesson/LessonWorkspace').then(module => ({ default: module.LessonWorkspace }))
);

const ChallengeWorkspace = lazy(() =>
  import('../challenge/ChallengeWorkspace').then(module => ({ default: module.ChallengeWorkspace }))
);

interface RightPanelProps {
  reaction: ReactionData;
  keyframes: Keyframe[];
  snapshot: FrameSnapshot;
  steps: TeachingStep[];
  stepIndex: number;
  observation?: TeachingStep;
  variant?: ReactionVariant;
  onSeek: (t: number) => void;
  isOpen: boolean;
  hidden?: boolean;
  onClose: () => void;
  lessonPreviewOpen: boolean;
  onToggleLessonPreview: () => void;
  onCreateTask?: () => void;
  isBasicMode: boolean;
  showLesson: boolean;
  challenge?: ChallengeWorkspaceProps;
  lessonApi: LessonApiConfig | null;
  onLessonApiChange: (config: LessonApiConfig | null) => void;
  generator: LessonGenerationState;
}

export function RightPanel({ reaction, keyframes, snapshot, steps, stepIndex, observation, variant, onSeek, isOpen, hidden, onClose,
  lessonPreviewOpen, onToggleLessonPreview, onCreateTask, isBasicMode, showLesson, challenge, lessonApi, onLessonApiChange, generator }: RightPanelProps) {
  const [view, setView] = useState<'mechanism' | 'energy'>('mechanism');
  const [expanded, setExpanded] = useState(false);
  const [visitedLesson, setVisitedLesson] = useState(showLesson);
  const contentRef = useRef<HTMLDivElement>(null);
  const basic = isBasicMode ? reaction.basicTeaching : undefined;
  const step = steps[stepIndex];
  const shownStep = observation ?? step;
  const description = step && shownStep === step && (basic?.simplifiedSteps[Math.min(step.frameIndex, basic.simplifiedSteps.length - 1)] ?? step.frame.description);
  const challengeAttempt = challenge?.attempt;
  const panelTitle = challenge ? '反应预测挑战' : showLesson ? '课堂教案' : '反应解析';
  const panelLabel = challenge ? '挑战' : showLesson ? '教案' : '解析';

  useEffect(() => {
    if (showLesson) {
      setVisitedLesson(true);
      setExpanded(true);
    }
  }, [showLesson]);

  useEffect(() => {
    if (challengeAttempt !== undefined) setExpanded(true);
  }, [challengeAttempt]);

  function switchView(next: 'mechanism' | 'energy') {
    setView(next);
    contentRef.current?.scrollTo(0, 0);
  }

  return (
    <aside id="reaction-inspector" aria-label={challenge || showLesson ? panelTitle : reaction.schematic ? '键连变化解析' : '反应机理与能量'} className="lab-inspector" hidden={hidden} data-open={isOpen} data-view={reaction.schematic ? 'mechanism' : view} data-expanded={expanded}>
      <div className="inspector-heading">
        <span className="inspector-icon">{challenge ? <Crosshair size={18} /> : showLesson ? <BookOpenCheck size={18} /> : <FlaskConical size={18} />}</span>
        <strong>{panelTitle}</strong>
        <div className="inspector-actions mobile-entry">
          {showLesson && <button className="workspace-button" type="button" aria-expanded={lessonPreviewOpen} aria-controls="reaction-stage" onClick={onToggleLessonPreview}>
            <Box size={14} aria-hidden="true" />{lessonPreviewOpen ? '收起 3D' : '预览 3D'}
          </button>}
          <button className="workspace-button inspector-resize" type="button" aria-label={(expanded ? '收起' : '展开') + panelLabel} aria-expanded={expanded} onClick={() => setExpanded(value => !value)}><ChevronsUpDown size={16} /></button>
          <button className="workspace-button" type="button" aria-label={'关闭' + (challenge || showLesson ? panelLabel : '机理')} onClick={() => {
            setExpanded(false);
            onClose();
          }}><X size={17} /></button>
        </div>
      </div>
      {!challenge && !showLesson && !reaction.schematic && <div className="inspector-tabs mobile-entry" aria-label="查看内容">
        <button type="button" aria-pressed={view === 'mechanism'} onClick={() => switchView('mechanism')}>机理</button>
        <button type="button" aria-pressed={view === 'energy'} onClick={() => switchView('energy')}>能量</button>
      </div>}

      {(showLesson || visitedLesson) && (
        <div className="inspector-scroll" key="lesson-scroll" hidden={!showLesson}>
          <SceneLoadBoundary fallback={<div className="inspector-section" role="alert">
            <p>教案载入失败，仍可切回反应解析。</p>
            <button className="workspace-button" type="button" onClick={() => window.location.reload()}>重载页面</button>
          </div>}>
            <Suspense fallback={<p className="inspector-section" role="status">正在打开课堂教案…</p>}>
              <LessonWorkspace visible={showLesson && !hidden} reaction={reaction} variant={variant} steps={steps} stepIndex={stepIndex} onSeek={onSeek}
                api={lessonApi} onApiChange={onLessonApiChange} generator={{ ...generator, onOpenScene: (scene, t) => {
                  setExpanded(false);
                  generator.onOpenScene(scene, t);
                } }} />
            </Suspense>
          </SceneLoadBoundary>
        </div>
      )}
      {challenge && (
        <div className="inspector-scroll" key={challenge.id + '-' + challenge.attempt}>
          <SceneLoadBoundary fallback={<p className="inspector-section" role="alert">挑战载入失败，请刷新页面重试。</p>}>
            <Suspense fallback={<p className="inspector-section" role="status">正在打开挑战…</p>}>
              <ChallengeWorkspace {...challenge} onViewEvidence={evidence => {
                setExpanded(false);
                challenge.onViewEvidence(evidence);
              }} />
            </Suspense>
          </SceneLoadBoundary>
        </div>
      )}
      {!hidden && !challenge && !showLesson && <div className="inspector-scroll" key="analysis-scroll" ref={contentRef}>
        <div className="mechanism-content">
          {shownStep && (
            <section className="observation-card" data-kind={shownStep.kind}>
              <div className="section-label"><Crosshair size={15} /><span>当前一步</span><span className="observation-count">{String(stepIndex + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}</span></div>
              <h2>{shownStep.title}</h2>
              <p>{shownStep.cue}</p>
              {description && description !== shownStep.cue && (
                <details className="step-explanation"><summary>详细解读</summary><p>{description}</p></details>
              )}
              {onCreateTask && <button className="workspace-button create-task-action" type="button" onClick={onCreateTask}>
                <FileQuestion size={14} aria-hidden="true" />用当前反应出题
              </button>}
            </section>
          )}

          {basic && (
            <section className="inspector-section">
              <h3 className="section-label"><Lightbulb size={15} />{basic.title}</h3>
              <p>{basic.ruleSummary}</p>
              <p>{basic.bondHints}</p>
            </section>
          )}

          <section className="inspector-section equation-card">
            <h3 className="section-label"><FlaskConical size={15} />总反应式</h3>
            {variant && <p className="inspector-note">{variant.conditionLabel}</p>}
            {reaction.schematic && <p className="inspector-note">依据两端结构构建的键连示意，坐标和原子对应仅供课堂观察。</p>}
            <ChemicalEquation equation={variant?.equation ?? reaction.equation} note={variant?.equationNote ?? reaction.equationNote} />
            {reaction.id === 'ch8-sn2' && <BondConnection snapshot={snapshot} />}
          </section>

          {snapshot.measurements.length > 0 && (
            <section className="inspector-section measurement-card">
              <h3 className="section-label"><Ruler size={15} />模型读数</h3>
              <dl>
                {snapshot.measurements.map(measurement => (
                  <div key={measurement.key}><dt>{measurement.label}</dt><dd>{measurement.valueText}</dd></div>
                ))}
              </dl>
            </section>
          )}
        </div>

        {!reaction.schematic && <section className="inspector-section energy-card">
          <div className="energy-heading">
            <h3 className="section-label"><ChartNoAxesCombined size={16} />能量曲线</h3>
            <span>教学示意 · 相对势能</span>
          </div>
          <EnergyDiagram keyframes={keyframes} steps={steps} activeStep={step} progress={snapshot.t} currentEnergy={snapshot.energy} onSeek={onSeek} />
          <div className="energy-foot"><span>点击或拖动曲线定位</span><span>相对值 {snapshot.energy.toFixed(1)}</span></div>
        </section>}
      </div>}
    </aside>
  );
}

function BondConnection({ snapshot }: { snapshot: FrameSnapshot }) {
  const oxygenBond = snapshot.bonds.find(bond => (bond.from === 'C1' && bond.to === 'O1') || (bond.from === 'O1' && bond.to === 'C1'));
  const bromineBond = snapshot.bonds.find(bond => (bond.from === 'C1' && bond.to === 'Br1') || (bond.from === 'Br1' && bond.to === 'C1'));
  const oxygenState = oxygenBond && oxygenBond.opacity > 0.1 ? oxygenBond.style : 'none';
  const bromineState = bromineBond && bromineBond.opacity > 0.1 ? bromineBond.style : 'none';
  const stateLabel = { solid: '相连', dashed: '部分成键', none: '分离' };
  return (
    <figure className="bond-figure">
      <figcaption>二维连接示意</figcaption>
      <svg viewBox="0 0 220 34" width="220" height="34" role="img" aria-label={'氧与碳' + stateLabel[oxygenState] + '，碳与溴' + stateLabel[bromineState]}>
        <g fill="currentColor" fontSize="16" fontWeight="600" textAnchor="middle">
          <text x="24" y="22">{oxygenState === 'none' ? 'HO⁻' : 'HO'}</text>
          <text x="110" y="22">CH₃</text>
          <text x="195" y="22">{bromineState === 'none' ? 'Br⁻' : 'Br'}</text>
        </g>
        {oxygenState !== 'none' && <path d="M44 17H89" stroke="#2d56c7" strokeWidth="2.1" strokeDasharray={oxygenState === 'dashed' ? '4 4' : undefined} />}
        {bromineState !== 'none' && <path d="M131 17H176" stroke="#a25018" strokeWidth="2.1" strokeDasharray={bromineState === 'dashed' ? '4 4' : undefined} />}
      </svg>
      {oxygenState === 'dashed' && bromineState === 'dashed' && <p>整体带一个负电荷 · ‡</p>}
    </figure>
  );
}
