import { ArrowRightLeft, FileQuestion, ImageDown, Maximize2, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { AtomDef, ReactionData } from '../../types/reaction';
import type { FrameSnapshot } from '../../utils/interpolation';
import {
  getTrackingTaskSeed, projectTrackingMark, readTrackingFrame, sameTrackingPoint, trackingAlignment,
  type TrackingFrame, type TrackingPoint, type TrackingSelection, type TrackingTarget, type TrackingTaskSeed,
} from '../../utils/reactionTracking';
import { exportTrackingDiagrams, prepareTrackingDiagrams } from '../../utils/trackingDiagram';
import { TrackingDiagram } from './StructureTrackingDiagram';
import './structure-tracking.css';

const SIDES = ['A', 'B'] as const;
export type TrackingSide = typeof SIDES[number];
export type TrackingPair = Partial<Record<TrackingSide, TrackingPoint>>;

interface Props {
  reaction: ReactionData;
  atoms: AtomDef[];
  snapshot: FrameSnapshot;
  current: TrackingPoint;
  selection?: TrackingSelection;
  saved: TrackingPair;
  onPick: (target: TrackingTarget | undefined) => void;
  onCapture: (side: TrackingSide) => void;
  onView: (point: TrackingPoint) => void;
  onTask: (seed: TrackingTaskSeed) => void;
  onClose: () => void;
}

function atomName(atom: AtomDef) {
  const name = atom.isotopeTag ?? atom.label ?? atom.element;
  return name === atom.id ? name : name + ' · ' + atom.id;
}

function targetKey(target: TrackingTarget) {
  return target.kind === 'atom'
    ? JSON.stringify(['atom', target.atomId])
    : JSON.stringify(['bond', ...[target.from, target.to].sort()]);
}

export default function TrackingWorkspace({ reaction, atoms, snapshot, current, selection, saved, onPick, onCapture, onView, onTask, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const compareDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const currentFrame = useMemo(() => readTrackingFrame(reaction, current), [reaction, current]);
  const liveMark = projectTrackingMark(reaction, selection, current.pathId, snapshot);
  const selectedKey = selection && (liveMark.atomId || liveMark.bond || liveMark.missingBond) ? targetKey(selection.target) : '';
  const atomLabels = new Map(atoms.filter(atom => snapshot.positions[atom.id]).map(atom => [atom.id, atomName(atom)]));
  const atomOptions = [...atomLabels].map(([atomId, name]) => ({ name, target: { kind: 'atom' as const, atomId } }));
  const bondOptions = snapshot.bonds.filter(bond => bond.opacity > 0.02).map(bond => ({
    name: (atomLabels.get(bond.from) ?? bond.from) + ' — ' + (atomLabels.get(bond.to) ?? bond.to),
    target: { kind: 'bond' as const, from: bond.from, to: bond.to },
  }));

  const a = useMemo(() => saved.A && readTrackingFrame(reaction, saved.A), [reaction, saved.A]);
  const b = useMemo(() => saved.B && readTrackingFrame(reaction, saved.B), [reaction, saved.B]);
  const alignment = a && b ? trackingAlignment(reaction, a, b) : undefined;
  const livePreview = a || b ? undefined : snapshot;
  const figures = useMemo(() => {
    if (livePreview) {
      const mark = projectTrackingMark(reaction, selection, current.pathId, livePreview);
      return prepareTrackingDiagrams([{
        title: '当前画面',
        atoms,
        snapshot: livePreview,
        markedAtomId: mark.atomId,
        markedBond: mark.bond ?? mark.missingBond,
      }]);
    }
    const entries: { side: TrackingSide; frame: TrackingFrame }[] = [];
    if (a) entries.push({ side: 'A', frame: a });
    if (b) entries.push({ side: 'B', frame: b });
    const backbone = alignment && reaction.trackingCorrespondence?.sharedAtomIds;
    const target = selection?.target;
    const markedIds = !target ? [] : target.kind === 'atom' ? [target.atomId] : [target.from, target.to];
    const focusAtomIds = markedIds.every(id => backbone?.includes(id)) ? backbone : undefined;
    return prepareTrackingDiagrams(entries.map(({ side, frame }) => {
      const mark = projectTrackingMark(reaction, selection, frame.pathId, frame.snapshot);
      return {
        title: side + ' · ' + frame.title,
        atoms: frame.atoms,
        snapshot: frame.snapshot,
        markedAtomId: mark.atomId,
        markedBond: mark.bond ?? mark.missingBond,
        focusAtomIds,
      };
    }), alignment);
  }, [a, b, alignment, atoms, current.pathId, livePreview, reaction, selection]);

  const taskSeed = a && b ? getTrackingTaskSeed(reaction, a, b) : undefined;
  const hasSelectionOption = [...atomOptions, ...bondOptions].some(option => targetKey(option.target) === selectedKey);
  const selectionLabel = selection && (selectedKey && hasSelectionOption ? selectedKey : 'held');
  return (
    <aside className="lab-inspector tracking-workspace" data-open="true" aria-label={reaction.schematic ? '两端结构对照' : '结构追踪'}>
      <div className="inspector-heading">
        <span className="inspector-icon"><ArrowRightLeft size={17} aria-hidden="true" /></span>
        <h2 ref={heading} tabIndex={-1}>{reaction.schematic ? '两端结构对照' : '结构追踪'}</h2>
        <button type="button" className="workspace-button tracking-close" aria-label="关闭结构追踪" onClick={onClose}><X size={16} aria-hidden="true" /></button>
      </div>
      <div className="inspector-scroll tracking-content">
        {reaction.schematic ? <p className="tracking-help">这里展示反应物和产物的结构。原子对应关系待确认。</p> : <>
          <div className="tracking-targets">
            <label htmlFor="tracking-selection">选择原子或键</label>
            <select id="tracking-selection" value={selectionLabel ?? ''} onChange={event => {
              onPick([...atomOptions, ...bondOptions].find(option => targetKey(option.target) === event.target.value)?.target);
            }}>
              <option value="">直接点选模型，或从列表选择</option>
              {selectionLabel === 'held' && <option value="held" disabled>保留上一步选择</option>}
              <optgroup label="原子">{atomOptions.map(option => <option key={targetKey(option.target)} value={targetKey(option.target)}>{option.name}</option>)}</optgroup>
              <optgroup label="键">{bondOptions.map(option => <option key={targetKey(option.target)} value={targetKey(option.target)}>{option.name}</option>)}</optgroup>
            </select>
            {selection && <button className="tracking-clear" type="button" onClick={() => onPick(undefined)}>清除标记</button>}
          </div>
          {!selection && <p className="tracking-help">沿用下方步骤按钮，观察标记如何随结构变化。</p>}
          {selection && <p className="tracking-help" role="status">{liveMark.missingBond ? '选中的两端在当前画面未成键。' : selectedKey ? '已标记，切换步骤继续观察。' : '当前画面中没有可确认的对应对象。'}</p>}
        </>}

        <div className="tracking-slots">
          {SIDES.map(side => {
            const frame = side === 'A' ? a : b;
            const opposite = side === 'A' ? b : a;
            const currentSaved = sameTrackingPoint(frame, current);
            return <section key={side} className="tracking-slot" aria-label={side + ' 画面'}>
              <div><span className="tracking-slot-letter">{side}</span><strong>{frame?.title ?? '未保存'}</strong></div>
              {frame && <button className="workspace-button" type="button" onClick={() => onView(frame)}>查看 {side} 画面</button>}
              {!reaction.schematic && <button className="workspace-button" type="button" onClick={() => onCapture(side)}
                disabled={!currentFrame || currentSaved || sameTrackingPoint(opposite, current)} aria-label={'保存为 ' + side + ' 画面'}>
                {currentSaved ? '当前步骤已保存' : frame ? '替换为当前步骤' : '保存当前步骤'}
              </button>}
            </section>;
          })}
        </div>

        {figures.length > 0 && <section className="tracking-comparison" aria-label="二维结构示意">
          <div className="tracking-comparison-heading">
            <h3>二维结构示意</h3>
            {figures.length > 1 && <button className="workspace-button" type="button" onClick={() => compareDialog.current?.showModal()}>
              <Maximize2 size={14} aria-hidden="true" />放大对照
            </button>}
          </div>
          {a && b && <p className="tracking-help">{alignment ? '共同碳骨架对照' : a.pathId === b.pathId && !reaction.schematic ? '按同一比例显示' : '分别展示所选结构'}</p>}
          <div className="tracking-figures" data-pair={figures.length > 1}>
            {figures.map((figure, index) => <TrackingDiagram key={index} figure={figure} />)}
          </div>
          <div className="tracking-actions">
            <button className="workspace-button" type="button" onClick={() => exportTrackingDiagrams(figures, reaction.title)}>
              <ImageDown size={15} aria-hidden="true" />导出结构图
            </button>
            {taskSeed && <button className="workspace-button tracking-primary" type="button" onClick={() => onTask(taskSeed)}>
              <FileQuestion size={15} aria-hidden="true" />用 A/B 出题
            </button>}
          </div>
        </section>}
      </div>
      {figures.length > 1 && <dialog ref={compareDialog} className="tracking-dialog" aria-labelledby="tracking-dialog-title" onKeyDown={event => event.stopPropagation()}>
        <div className="tracking-comparison-heading">
          <h2 id="tracking-dialog-title">A/B 结构对照</h2>
          <button className="workspace-button" type="button" onClick={() => compareDialog.current?.close()}>关闭对照</button>
        </div>
        <div className="tracking-figures" data-pair="true">
          {figures.map(figure => <TrackingDiagram key={figure.title} figure={figure} />)}
        </div>
      </dialog>}
    </aside>
  );
}
