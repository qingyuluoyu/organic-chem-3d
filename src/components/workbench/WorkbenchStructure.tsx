import { Box, ExternalLink, PencilLine, Scan } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { DEFAULT_REACTION } from '../../data/reactions';
import type { ReactionData } from '../../types/reaction';
import { prepareClassroomComparison, type TrackingPair, type TrackingSide } from '../../utils/classroomComparison';
import { findLessonReference } from '../../utils/lessonGeneration';
import { buildReactionSketch, type SketchFailure } from '../../utils/reactionSketch';
import { parseEquationSides, resolveStructure, type Species } from '../../utils/reactionStructure';
import {
  getSchematicEndpoints, getTrackingPath, projectTrackingMark, readTrackingView, sameTrackingView,
  type TrackingView,
} from '../../utils/reactionTracking';
import { getTeachingSteps } from '../../utils/teachingSteps';
import { getTrackingAtomName } from '../../utils/trackingDiagram';
import { TrackingDiagram } from '../tracking/StructureTrackingDiagram';
import type { CameraRequest, ReactionPlayerHandle } from '../viewer/ReactionPlayer';
import { SceneLoading, SceneLoadBoundary } from '../viewer/SceneLoadBoundary';
import './workbench-structure.css';

const ReactionPlayer = lazy(() => import('../viewer/ReactionPlayer').then(module => ({ default: module.ReactionPlayer })));
const SIDES = ['A', 'B'] as const;
const SPECIES_SIDES = [['reactants', '反应物'], ['products', '生成物']] as const;
const HIDDEN_LAYERS = { orbitals: false, arrows: false, measurements: false };
const STRUCTURE_GUIDANCE = {
  empty: '先在反应输入页确认反应式，才能查看结构。',
  syntax: '当前写法无法拆分为两端物种。请核对箭头、化学式和离子电荷。',
  balance: '请先配平反应式，并核对两端的净电荷。',
  size: '端点示意支持每侧最多 36 个原子、10 个分子或离子。可选取较小的反应片段。',
  structure: '有物种缺少可用结构。展开“编辑结构”补充相应物种的 SMILES。',
  same: '当前两端结构未显示可辨认的键连变化。',
  load: '教材模型暂时无法加载。可重试打开结构。',
} satisfies Record<SketchFailure | 'empty' | 'load', string>;

export interface WorkbenchStructureHints {
  reactants: string[];
  products: string[];
}

interface StructureModel {
  reaction: ReactionData;
  pathId: string;
  schematic: boolean;
}

type StructureResult = StructureModel | { reason: keyof typeof STRUCTURE_GUIDANCE };

interface Props {
  equation: string;
  hints: WorkbenchStructureHints;
  views: TrackingPair;
  onHintsChange: (hints: WorkbenchStructureHints) => void;
  onCapture: (side: TrackingSide, view: TrackingView) => void;
}

export async function resolveWorkbenchStructure(equation: string, hints: WorkbenchStructureHints): Promise<StructureResult> {
  if (!equation.trim()) return { reason: 'empty' };
  const reference = await findLessonReference(equation, DEFAULT_REACTION, undefined, { preserveEquationConditions: true });
  if (reference) {
    return {
      reaction: reference.reaction,
      pathId: reference.variant?.id ?? '',
      schematic: false,
    };
  }

  const sketch = buildReactionSketch(equation, hints);
  return 'reason' in sketch ? sketch : { reaction: sketch.reaction, pathId: '', schematic: true };
}

export function getWorkbenchStructureSteps(reaction: ReactionData, pathId: string) {
  const path = getTrackingPath(reaction, pathId);
  if (!path) return [];
  const steps = getTeachingSteps(path.keyframes);
  if (!reaction.schematic) return steps;
  const endpoints = getSchematicEndpoints(reaction);
  return steps.filter(step => endpoints?.some(endpoint => endpoint.frameIndex === step.frameIndex));
}

function speciesLabel(species: Species) {
  const subscripts = '₀₁₂₃₄₅₆₇₈₉';
  const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const formula = species.formula.replace(/\d/g, digit => subscripts[Number(digit)]);
  const magnitude = Math.abs(species.charge);
  const charge = magnitude ? (magnitude > 1 ? superscripts[magnitude] : '') + (species.charge > 0 ? '⁺' : '⁻') : '';
  return (species.count > 1 ? species.count + ' ' : '') + formula + charge;
}

function StructureEditor({ equation, reviewed, hints, onHintsChange }: Pick<Props, 'equation' | 'hints' | 'onHintsChange'> & { reviewed: boolean }) {
  const sides = useMemo(() => parseEquationSides(equation), [equation]);
  const hintKey = JSON.stringify([hints.reactants, hints.products]);
  const [edit, setEdit] = useState<{ base: string; hints: WorkbenchStructureHints; error?: string }>();
  const draft = edit?.base === hintKey ? edit.hints : hints;
  const error = edit?.base === hintKey ? edit.error : undefined;
  const errorId = useId();
  const hasInputs = !reviewed && sides && SPECIES_SIDES.some(([side]) => sides[side].some(species => !resolveStructure(species)));

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sides || !hasInputs) return;
    const updated: WorkbenchStructureHints = { reactants: [], products: [] };
    for (const [side, title] of SPECIES_SIDES) {
      for (const [index, species] of sides[side].entries()) {
        const value = resolveStructure(species) ? '' : (draft[side][index] ?? '').trim();
        if (value && !resolveStructure(species, value)) {
          setEdit({ base: hintKey, hints: draft, error: title + ' ' + speciesLabel(species) + ' 的 SMILES 不受支持，或原子组成、净电荷与反应式不符。' });
          return;
        }
        updated[side].push(value);
      }
    }
    setEdit(undefined);
    const changed = SPECIES_SIDES.some(([side]) => updated[side].some((value, i) => value !== (hints[side][i] ?? '')));
    if (changed) onHintsChange(updated);
  }

  return (
    <details className="workbench-structure-editor">
      <summary><PencilLine size={16} aria-hidden="true" />编辑结构</summary>
      <form className="workbench-structure-form" onSubmit={apply} aria-describedby={error ? errorId : undefined}>
        <p>{reviewed ? '当前使用教材自带结构。' : '为缺少结构的物种填写单个分子的 SMILES。当前支持小分子 SMILES 子集。'}</p>
        {sides && (
          <div className="workbench-structure-editor-sides">
            {SPECIES_SIDES.map(([side, title]) => (
              <fieldset key={side}>
                <legend>{title}</legend>
                {sides[side].map((species, index) => {
                  const label = speciesLabel(species);
                  const builtIn = reviewed || Boolean(resolveStructure(species));
                  return (
                    <label key={index}>
                      <span>{label}</span>
                      {builtIn ? <small>{reviewed ? '教材结构' : '内置结构'}</small> :
                        <input aria-label={title + ' ' + label + ' 的 SMILES'} placeholder="粘贴 SMILES"
                          value={draft[side][index] ?? ''} maxLength={160} autoComplete="off" spellCheck={false}
                          onChange={event => {
                            const value = event.target.value;
                            setEdit({
                              base: hintKey,
                              hints: { ...draft, [side]: sides[side].map((_, i) => i === index ? value : draft[side][i] ?? '') },
                            });
                          }} />}
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </div>
        )}
        {error && <p className="workbench-structure-error" role="alert" id={errorId}>{error}</p>}
        <div className="workbench-structure-actions">
          {hasInputs && <button className="workspace-button" type="submit">应用结构</button>}
          <a className="workspace-button" href="https://lifescience.opensource.epam.com/KetcherDemoSA/index.html"
            target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
            在 Ketcher 绘制 <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      </form>
    </details>
  );
}

function StructureViewer({ model, views, onCapture }: Pick<Props, 'views' | 'onCapture'> & { model: StructureModel }) {
  const { reaction, schematic } = model;
  const player = useRef<ReactionPlayerHandle>(null);
  const atomSelectId = useId();
  const variantSelectId = useId();
  const [current, setCurrent] = useState<TrackingView>(() => ({
    pathId: model.pathId,
    t: getWorkbenchStructureSteps(reaction, model.pathId)[0]?.frame.t ?? 0,
    layers: HIDDEN_LAYERS,
  }));
  const [activeSide, setActiveSide] = useState<TrackingSide>();
  const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [cameraRequest, setCameraRequest] = useState<CameraRequest>({ action: 'fit', count: 0 });
  const steps = useMemo(() => getWorkbenchStructureSteps(reaction, current.pathId), [reaction, current.pathId]);
  const frame = useMemo(() => readTrackingView(reaction, current), [reaction, current]);
  const path = getTrackingPath(reaction, current.pathId);
  const endpointFrames = useMemo(() => steps.map(step => step.frame), [steps]);
  const figure = useMemo(() => prepareClassroomComparison(reaction, { A: current }, {
    neutralTitles: true, pickAllAtoms: !schematic,
  }).figures.A, [current, reaction, schematic]);
  const comparison = useMemo(() => prepareClassroomComparison(reaction, views), [reaction, views]);
  const { selection, layers } = current;
  if (!frame || !path || !figure) {
    return <p className="workbench-structure-empty" role="status">当前路径没有可查看的结构画面。</p>;
  }

  const stage = steps.find(step => step.frame.t === current.t);
  const currentMark = projectTrackingMark(reaction, selection, current.pathId, frame.snapshot);
  const selectable = frame.atoms.filter(atom => frame.snapshot.positions[atom.id]);

  function fitCamera() {
    setCameraRequest(previous => ({ action: 'fit', count: previous.count + 1 }));
  }

  function changePath(pathId: string) {
    const next = getWorkbenchStructureSteps(reaction, pathId)[0];
    if (!next) return;
    setActiveSide(undefined);
    setCurrent({ ...current, pathId, t: next.frame.t, camera: undefined });
    fitCamera();
  }

  function pickAtom(atomId: string) {
    setActiveSide(undefined);
    setCurrent({
      ...current,
      selection: atomId ? { pathId: current.pathId, target: { kind: 'atom', atomId } } : undefined,
    });
  }

  function viewCapture(side: TrackingSide) {
    const saved = views[side];
    if (!saved || !readTrackingView(reaction, saved)) return;
    setActiveSide(side);
    setCurrent(saved);
    const pose = saved.camera;
    if (pose) setCameraRequest(previous => ({ action: 'restore', count: previous.count + 1, pose }));
    else fitCamera();
  }

  function capture(side: TrackingSide) {
    const camera = player.current?.captureCamera() ?? current.camera;
    onCapture(side, schematic
      ? { pathId: current.pathId, t: current.t, layers: HIDDEN_LAYERS, camera }
      : { ...current, camera });
    setActiveSide(side);
  }

  return (
    <>
      <div className="workbench-structure-toolbar">
        <div>
          <h3>{schematic ? '反应端点' : reaction.title}</h3>
          <p>{schematic ? '仅对照两端的键连结构。空间位置为示意，原子对应关系待确认。' : '教材模型 · 在二维图或三维模型中点选原子，再切换步骤观察。'}</p>
        </div>
        {reaction.variants && reaction.variants.length > 1 && (
          <label htmlFor={variantSelectId} className="workbench-structure-field">
            反应条件
            <select id={variantSelectId} value={current.pathId} onChange={event => changePath(event.target.value)}>
              {reaction.variants.map(variant => <option key={variant.id} value={variant.id}>{variant.conditionLabel}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="workbench-structure-steps" role="group" aria-label={schematic ? '选择反应端点' : '选择反应步骤'}>
        {steps.map(step => (
          <button key={step.frameIndex} className="workspace-button" type="button" aria-current={step === stage ? 'step' : undefined}
            onClick={() => {
              setActiveSide(undefined);
              setCurrent({ ...current, t: step.frame.t, camera: undefined });
            }}>{step.title}</button>
        ))}
      </div>
      {stage?.cue && !schematic && <p className="workbench-structure-cue">{stage.cue}</p>}

      <div className="workbench-structure-preview">
        <section className="workbench-structure-pane" aria-label="三维分子">
          <div className="workbench-structure-pane-heading">
            <h4>3D 分子</h4>
            <button className="workspace-button" type="button" onClick={fitCamera} disabled={sceneStatus !== 'ready'}>
              <Scan size={14} aria-hidden="true" />适应视图
            </button>
          </div>
          <div className="workbench-structure-scene">
            <SceneLoadBoundary
              onError={() => setSceneStatus('failed')}
              fallback={<div className="scene-load-state" role="status"><Box size={23} aria-hidden="true" /><p>3D 暂时不可用，可继续查看二维结构。</p></div>}>
              <Suspense fallback={<SceneLoading />}>
                <ReactionPlayer ref={player}
                  reaction={reaction} pathId={current.pathId} snapshot={frame.snapshot} atoms={path.atoms}
                  keyframes={schematic ? endpointFrames : path.keyframes} cameraRequest={cameraRequest}
                  showOrbitals={!schematic && layers.orbitals} showArrows={!schematic && layers.arrows}
                  showMeasurements={!schematic && layers.measurements} onSceneStatus={setSceneStatus}
                  markedAtomId={currentMark.atomId} markedBond={currentMark.bond} markedEndpoints={currentMark.bond ?? currentMark.missingBond}
                  onPickAtom={schematic ? undefined : pickAtom} renderOnDemand />
                {sceneStatus === 'loading' && <SceneLoading />}
                {sceneStatus === 'failed' && <div className="scene-load-state" role="status">3D 暂时不可用，可继续查看二维结构。</div>}
              </Suspense>
            </SceneLoadBoundary>
          </div>
        </section>
        <section className="workbench-structure-pane" aria-label="二维结构">
          <div className="workbench-structure-pane-heading">
            <h4>2D 结构</h4>
            {!schematic && (
              <label htmlFor={atomSelectId} className="workbench-structure-atom-select">
                <span>追踪原子</span>
                <select id={atomSelectId} value={currentMark.atomId ?? ''} onChange={event => pickAtom(event.target.value)}>
                  <option value="">未选择</option>
                  {selectable.map((atom, index) => (
                    <option key={atom.id} value={atom.id}>{getTrackingAtomName(atom)} · {index + 1}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="workbench-structure-figure">
            <TrackingDiagram figure={figure} label={frame.title + ' · 二维结构'}
              onPickAtom={schematic ? undefined : pickAtom} selectedAtomId={currentMark.atomId} />
          </div>
        </section>
      </div>

      <section className="workbench-structure-captures" aria-label="课堂结构对照">
        <h3>A/B 课堂对照</h3>
        <div className="workbench-structure-capture-grid">
          {SIDES.map(side => {
            const oppositeSide = side === 'A' ? 'B' : 'A';
            const saved = side === 'A' ? comparison.a : comparison.b;
            const opposite = oppositeSide === 'A' ? comparison.a : comparison.b;
            const comparisonFigure = comparison.figures[side];
            return (
              <section key={side} className="workbench-structure-capture" aria-label={side + ' 画面'}>
                <div className="workbench-structure-capture-label"><span>{side}</span><strong>{saved?.title ?? '未捕获'}</strong></div>
                {comparisonFigure && <TrackingDiagram figure={comparisonFigure} />}
                <div className="workbench-structure-actions">
                  <button className="workspace-button" type="button" onClick={() => capture(side)}
                    disabled={Boolean(opposite && sameTrackingView(views[oppositeSide], current))}>
                    {saved ? '更新 ' + side + ' 画面' : '捕获为 ' + side}
                  </button>
                  {saved && <button className="workspace-button" type="button" aria-pressed={activeSide === side} onClick={() => viewCapture(side)}>
                    查看 {side} 画面
                  </button>}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    </>
  );
}

export function WorkbenchStructure({ equation, hints, views, onHintsChange, onCapture }: Props) {
  const modelKey = JSON.stringify([equation, hints.reactants, hints.products]);
  const [resolved, setResolved] = useState<{ key: string; result: StructureResult }>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    void resolveWorkbenchStructure(equation, hints).then(
      result => { if (current) setResolved({ key: modelKey, result }); },
      () => { if (current) setResolved({ key: modelKey, result: { reason: 'load' } }); },
    );
    return () => { current = false; };
  }, [equation, hints, modelKey, retry]);

  const result = resolved?.key === modelKey ? resolved.result : undefined;
  return (
    <div className="workbench-structure">
      {!result ? <p className="workbench-structure-empty" role="status">正在准备结构…</p> :
        'reason' in result ? (
          <div className="workbench-structure-empty" role="status">
            <Box size={27} aria-hidden="true" />
            <p>{STRUCTURE_GUIDANCE[result.reason]}</p>
            {result.reason === 'load' && <button className="workspace-button" type="button"
              onClick={() => { setResolved(undefined); setRetry(value => value + 1); }}>重新加载</button>}
          </div>
        ) : <StructureViewer key={modelKey} model={result} views={views} onCapture={onCapture} />}
      {equation.trim() && <StructureEditor key={equation} equation={equation} hints={hints} onHintsChange={onHintsChange}
        reviewed={Boolean(result && !('reason' in result) && !result.schematic)} />}
    </div>
  );
}

export default WorkbenchStructure;
