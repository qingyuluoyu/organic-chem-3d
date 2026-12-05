import type { AtomDef, ReactionData } from '../types/reaction';
import { projectTrackingMark, readTrackingView, trackingAlignment, type ResolvedTrackingView, type TrackingView } from './reactionTracking';
import { prepareTrackingDiagrams } from './trackingDiagram';

export type TrackingSide = 'A' | 'B';
export type TrackingPair = Partial<Record<TrackingSide, TrackingView>>;
export type CompleteTrackingPair = Record<TrackingSide, TrackingView>;

interface DiagramOptions {
  concealMarks?: boolean;
  identify?: boolean;
  pickAllAtoms?: boolean;
  neutralTitles?: boolean;
}

export function concealClassroomAtomHints(atoms: readonly AtomDef[], identify: boolean): AtomDef[] {
  return atoms.map(atom => ({
    ...atom,
    label: identify || atom.isotopeTag ? undefined : atom.label,
    radius: identify ? undefined : atom.radius,
    color: undefined,
    isotopeTag: undefined,
    highlightColor: undefined,
    showHalo: false,
  }));
}

export function prepareClassroomComparison(reaction: ReactionData, saved: TrackingPair, options: DiagramOptions = {}) {
  const a = saved.A && readTrackingView(reaction, saved.A);
  const b = saved.B && readTrackingView(reaction, saved.B);
  const entries: { side: TrackingSide; frame: ResolvedTrackingView; selection: TrackingView['selection'] }[] = [];
  if (a) entries.push({ side: 'A', frame: a, selection: saved.A?.selection });
  if (b) entries.push({ side: 'B', frame: b, selection: saved.B?.selection });

  const alignment = a && b ? trackingAlignment(reaction, a, b) : undefined;
  const backbone = alignment && reaction.trackingCorrespondence?.sharedAtomIds;
  // Use the full structure for student views so concealing a teacher selection
  // cannot change which atoms appear or where they are drawn.
  const markedIds = entries.flatMap(({ selection }) => {
    const target = selection?.target;
    return !target ? [] : target.kind === 'atom' ? [target.atomId] : [target.from, target.to];
  });
  const focusAtomIds = !options.neutralTitles && markedIds.every(id => backbone?.includes(id)) ? backbone : undefined;
  const prepared = prepareTrackingDiagrams(entries.map(({ side, frame, selection }) => {
    const mark = projectTrackingMark(reaction, options.concealMarks ? undefined : selection, frame.pathId, frame.snapshot);
    return {
      title: options.neutralTitles ? '当前结构' : side + ' · ' + frame.title,
      atoms: options.concealMarks ? concealClassroomAtomHints(frame.atoms, Boolean(options.identify)) : frame.atoms,
      snapshot: frame.snapshot,
      markedAtomId: mark.atomId,
      markedBond: mark.bond ?? mark.missingBond,
      focusAtomIds,
      showAllAtoms: options.identify || options.pickAllAtoms,
    };
  }), alignment);
  const figures: Partial<Record<TrackingSide, typeof prepared[number]>> = {};
  entries.forEach(({ side }, index) => { figures[side] = prepared[index]; });
  return { a, b, aligned: Boolean(alignment), figures };
}
