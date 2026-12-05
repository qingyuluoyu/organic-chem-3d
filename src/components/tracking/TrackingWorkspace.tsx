import { ArrowRightLeft, FileDown, FileQuestion, FolderOpen, ImageDown, Maximize2, Presentation, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { AtomDef, ReactionData } from '../../types/reaction';
import type { FrameSnapshot } from '../../utils/interpolation';
import {
  getCapturedTaskSeed, projectTrackingMark, readTrackingView, sameTrackingView, trackingAlignment,
  type CapturedTaskSeed, type ResolvedTrackingView, type TrackingTarget, type TrackingView,
} from '../../utils/reactionTracking';
import type { SavedTrackingTask } from '../../utils/trackingFile';
import { exportTrackingDiagrams, getTrackingAtomName, prepareTrackingDiagrams } from '../../utils/trackingDiagram';
import { TrackingDiagram } from './StructureTrackingDiagram';
import './structure-tracking.css';

const SIDES = ['A', 'B'] as const;
export type TrackingSide = typeof SIDES[number];
export type TrackingPair = Partial<Record<TrackingSide, TrackingView>>;
export type CompleteTrackingPair = Record<TrackingSide, TrackingView>;

interface Props {
  reaction: ReactionData;
  atoms: AtomDef[];
  snapshot: FrameSnapshot;
  current: TrackingView;
  activeSide?: TrackingSide;
  saved: TrackingPair;
  task?: SavedTrackingTask;
  taskNeedsReview?: boolean;
  onPick: (target: TrackingTarget | undefined) => void;
  onCapture: (side: TrackingSide) => void;
  onView: (side: TrackingSide) => void;
  onSyncSelection: () => void;
  onProject: (views: CompleteTrackingPair, origin: HTMLButtonElement) => void;
  onImport: (file: File) => void;
  onExport: (views: CompleteTrackingPair, task?: SavedTrackingTask) => void;
  onTask: (seed: CapturedTaskSeed) => void;
  onClose: () => void;
}

function targetKey(target: TrackingTarget) {
  return target.kind === 'atom'
    ? JSON.stringify(['atom', target.atomId])
    : JSON.stringify(['bond', ...[target.from, target.to].sort()]);
}

function makeOptions<T extends TrackingTarget>(targets: { name: string; target: T }[]) {
  const counts = new Map<string, number>();
  targets.forEach(({ name }) => counts.set(name, (counts.get(name) ?? 0) + 1));
  const seen = new Map<string, number>();
  return targets.map(({ name, target }) => {
    const index = (seen.get(name) ?? 0) + 1;
    seen.set(name, index);
    return { name: counts.get(name) === 1 ? name : name + ' · ' + index, target, key: targetKey(target) };
  });
}

export default function TrackingWorkspace({
  reaction, atoms, snapshot, current, activeSide, saved, task, taskNeedsReview, onPick, onCapture, onView,
  onSyncSelection, onProject, onImport, onExport, onTask, onClose,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const compareDialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const { selection, pathId } = current;
  const liveMark = projectTrackingMark(reaction, selection, pathId, snapshot);
  const selectedKey = selection && (liveMark.atomId || liveMark.bond || liveMark.missingBond) ? targetKey(selection.target) : '';
  const atomLabels = new Map(atoms.filter(atom => snapshot.positions[atom.id]).map(atom => [atom.id, getTrackingAtomName(atom)]));
  const atomOptions = makeOptions([...atomLabels].map(([atomId, name]) => ({ name, target: { kind: 'atom', atomId } })));
  const bondOptions = makeOptions(snapshot.bonds.filter(bond => bond.opacity > 0.02).map(bond => ({
    name: (atomLabels.get(bond.from) ?? bond.from) + ' — ' + (atomLabels.get(bond.to) ?? bond.to),
    target: { kind: 'bond', from: bond.from, to: bond.to },
  })));

  const a = useMemo(() => saved.A && readTrackingView(reaction, saved.A), [reaction, saved.A]);
  const b = useMemo(() => saved.B && readTrackingView(reaction, saved.B), [reaction, saved.B]);
  const alignment = a && b ? trackingAlignment(reaction, a, b) : undefined;
  const livePreview = a || b ? undefined : snapshot;
  const figures = useMemo(() => {
    if (livePreview) {
      const mark = projectTrackingMark(reaction, selection, pathId, livePreview);
      return prepareTrackingDiagrams([{
        title: '当前画面', atoms, snapshot: livePreview,
        markedAtomId: mark.atomId, markedBond: mark.bond ?? mark.missingBond,
      }]);
    }
    const entries: { side: TrackingSide; frame: ResolvedTrackingView; selection: TrackingView['selection'] }[] = [];
    if (a) entries.push({ side: 'A', frame: a, selection: saved.A?.selection });
    if (b) entries.push({ side: 'B', frame: b, selection: saved.B?.selection });
    const backbone = alignment && reaction.trackingCorrespondence?.sharedAtomIds;
    const markedIds = entries.flatMap(entry => {
      const target = entry.selection?.target;
      return !target ? [] : target.kind === 'atom' ? [target.atomId] : [target.from, target.to];
    });
    const focusAtomIds = markedIds.every(id => backbone?.includes(id)) ? backbone : undefined;
    return prepareTrackingDiagrams(entries.map(({ side, frame, selection: placedMark }) => {
      const mark = projectTrackingMark(reaction, placedMark, frame.pathId, frame.snapshot);
      return {
        title: side + ' · ' + frame.title, atoms: frame.atoms, snapshot: frame.snapshot,
        markedAtomId: mark.atomId, markedBond: mark.bond ?? mark.missingBond, focusAtomIds,
      };
    }), alignment);
  }, [a, b, alignment, atoms, livePreview, pathId, reaction, selection, saved.A?.selection, saved.B?.selection]);

  const views = saved.A && saved.B && a && b ? { A: saved.A, B: saved.B } : undefined;
  const taskSeed = views && getCapturedTaskSeed(reaction, views.A, views.B);
  const hasSelectionOption = [...atomOptions, ...bondOptions].some(option => option.key === selectedKey);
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
              onPick([...atomOptions, ...bondOptions].find(option => option.key === event.target.value)?.target);
            }}>
              <option value="">直接点选模型，或从列表选择</option>
              {selectionLabel === 'held' && <option value="held" disabled>保留上一步选择</option>}
              <optgroup label="原子">{atomOptions.map(option => <option key={option.key} value={option.key}>{option.name}</option>)}</optgroup>
              <optgroup label="键">{bondOptions.map(option => <option key={option.key} value={option.key}>{option.name}</option>)}</optgroup>
            </select>
            {selection && <button className="tracking-clear" type="button" onClick={() => onPick(undefined)}>清除标记</button>}
          </div>
          {selection && <p className="tracking-help" role="status">{liveMark.missingBond ? '选中的两端在当前画面未成键。' : selectedKey ? '已标记，切换步骤继续观察。' : '当前画面中没有可确认的对应对象。'}</p>}
        </>}

        <div className="tracking-comparison-heading">
          <h3 className="tracking-current">{activeSide ? '正在查看 ' + activeSide : '实时画面'}</h3>
          {!reaction.schematic && selection && views && <button className="workspace-button" type="button" onClick={onSyncSelection}>同步标记到 A/B</button>}
        </div>
        <div className="tracking-slots">
          {SIDES.map(side => {
            const frame = side === 'A' ? a : b;
            const opposite = side === 'A' ? saved.B : saved.A;
            return <section key={side} className="tracking-slot" aria-label={side + ' 画面'} data-active={activeSide === side}>
              <div><span className="tracking-slot-letter">{side}</span><strong>{frame?.title ?? '未保存'}</strong></div>
              {frame && <button className="workspace-button" type="button" aria-pressed={activeSide === side} onClick={() => onView(side)}>查看 {side} 画面</button>}
              {!reaction.schematic && <button className="workspace-button" type="button" onClick={() => onCapture(side)}
                disabled={sameTrackingView(opposite, current)} aria-label={'保存为 ' + side + ' 画面'}>
                {frame ? '替换为眼前画面' : '保存当前画面'}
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
            {views && <button className="workspace-button tracking-primary" type="button" onClick={event => onProject(views, event.currentTarget)}>
              <Presentation size={15} aria-hidden="true" />投屏 A/B
            </button>}
            {taskSeed && <button className="workspace-button" type="button" onClick={() => onTask(taskSeed)}>
              <FileQuestion size={15} aria-hidden="true" />用 A/B 出题
            </button>}
            <button className="workspace-button" type="button" onClick={() => exportTrackingDiagrams(figures, reaction.title)}>
              <ImageDown size={15} aria-hidden="true" />导出结构图
            </button>
          </div>
        </section>}

        {taskNeedsReview && <p className="tracking-help">重新预览题目后，可随对照文件一起下载。</p>}
        <div className="tracking-file-actions">
          <input ref={fileInput} type="file" accept=".json,application/json" aria-label="选择对照文件" hidden onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) onImport(file);
          }} />
          <button className="workspace-button" type="button" onClick={() => fileInput.current?.click()}>
            <FolderOpen size={15} aria-hidden="true" />导入对照文件
          </button>
          {views && !reaction.schematic && <button className="workspace-button" type="button" onClick={() => onExport(views, task)}>
            <FileDown size={15} aria-hidden="true" />下载对照文件
          </button>}
        </div>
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
