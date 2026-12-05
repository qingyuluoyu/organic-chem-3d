import type { AtomDef, ReactionData } from '../types/reaction';
import { interpolateReactionFrame, type FrameSnapshot } from './interpolation';
import { getTaskPaths, type TaskKind } from './reactionTask';

export interface TrackingPoint {
  pathId: string;
  frameIndex: number;
}

export type TrackingTarget =
  | { kind: 'atom'; atomId: string }
  | { kind: 'bond'; from: string; to: string };

export interface TrackingSelection {
  pathId: string;
  target: TrackingTarget;
}

export interface TrackingFrame extends TrackingPoint {
  title: string;
  atoms: readonly AtomDef[];
  snapshot: FrameSnapshot;
}

export interface TrackingTaskSeed {
  a: TrackingPoint;
  b: TrackingPoint;
  kind: TaskKind;
}

export function sameTrackingPoint(a: TrackingPoint | undefined, b: TrackingPoint) {
  return a?.pathId === b.pathId && a.frameIndex === b.frameIndex;
}

export function getSchematicEndpoints(reaction: ReactionData): [TrackingPoint, TrackingPoint] | undefined {
  const count = reaction.keyframes?.length ?? 0;
  if (reaction.schematic && count > 1) return [{ pathId: '', frameIndex: 0 }, { pathId: '', frameIndex: count - 1 }];
}

export function readTrackingFrame(reaction: ReactionData, point: TrackingPoint): TrackingFrame | undefined {
  if (reaction.schematic && !getSchematicEndpoints(reaction)?.some(endpoint => sameTrackingPoint(endpoint, point))) return;
  const variant = reaction.variants?.find(item => item.id === point.pathId);
  const frames = reaction.variants?.length ? variant?.keyframes : point.pathId === '' ? reaction.keyframes : undefined;
  const frame = frames?.[point.frameIndex];
  if (!frames || !frame) return;

  const snapshot = interpolateReactionFrame(frames, frame.t);
  return {
    ...point,
    title: frame.teaching?.title ?? frame.stageName,
    atoms: variant?.atoms ?? reaction.atoms,
    snapshot: {
      ...snapshot,
      positions: frame.positions,
      bonds: frame.bonds.filter(bond => bond.opacity > 0.02).map(bond => ({
        ...bond,
        key: [bond.from, bond.to].sort().join(':'),
        secondaryOpacity: bond.order === 1 ? 0 : bond.opacity,
        dashFactor: bond.style === 'dashed' ? 1 : 0,
      })),
    },
  };
}

export function projectTrackingMark(
  reaction: ReactionData,
  selection: TrackingSelection | undefined,
  pathId: string,
  snapshot: FrameSnapshot,
): { atomId?: string; bond?: [string, string]; missingBond?: [string, string] } {
  if (!selection || reaction.schematic) return {};
  const target = selection.target;
  const ids = target.kind === 'atom' ? [target.atomId] : [target.from, target.to];
  if (selection.pathId !== pathId && !ids.every(id => reaction.trackingCorrespondence?.sharedAtomIds.includes(id))) return {};
  if (!ids.every(id => Object.prototype.hasOwnProperty.call(snapshot.positions, id))) return {};

  if (target.kind === 'atom') return { atomId: target.atomId };
  const { from, to } = target;
  const bond = snapshot.bonds.find(item => item.opacity > 0.02 &&
    ((item.from === from && item.to === to) || (item.to === from && item.from === to)));
  return bond ? { bond: [from, to] } : { missingBond: [from, to] };
}

export function trackingAlignment(reaction: ReactionData, a: TrackingFrame, b: TrackingFrame) {
  if (reaction.schematic || a.pathId === b.pathId) return;
  const ids = reaction.trackingCorrespondence?.alignmentAtomIds;
  if (ids?.every(id => a.snapshot.positions[id] && b.snapshot.positions[id])) return ids;
}

export function getTrackingTaskSeed(reaction: ReactionData, a: TrackingPoint, b: TrackingPoint): TrackingTaskSeed | undefined {
  if (reaction.schematic || sameTrackingPoint(a, b)) return;
  const paths = getTaskPaths(reaction);
  const valid = (point: TrackingPoint) => paths.some(path =>
    path.id === point.pathId && path.steps.some(step => step.frameIndex === point.frameIndex));
  if (valid(a) && valid(b)) return { a, b, kind: a.pathId === b.pathId ? 'observation' : 'comparison' };
}
