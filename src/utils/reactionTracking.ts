import { REACTION_IDS } from '../data/reactions';
import type { AtomDef, ReactionData } from '../types/reaction';
import type { CameraPose } from '../types/reactionCamera';
import { interpolateReactionFrame, type FrameSnapshot } from './interpolation';
import { getTaskPaths, type TaskEvidence, type TaskKind } from './reactionTask';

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

export interface TrackingView {
  pathId: string;
  t: number;
  selection?: TrackingSelection;
  camera?: CameraPose;
  layers: { orbitals: boolean; arrows: boolean; measurements: boolean };
}

export interface ResolvedTrackingView {
  pathId: string;
  t: number;
  title: string;
  atoms: readonly AtomDef[];
  snapshot: FrameSnapshot;
  authored: boolean;
}

export interface TrackingTaskSeed {
  a: TrackingPoint;
  b: TrackingPoint;
  kind: TaskKind;
}

export interface CapturedTaskSeed {
  a: TrackingView;
  b: TrackingView;
  kind: TaskKind;
}

export function sameTrackingPoint(a: TrackingPoint | undefined, b: TrackingPoint) {
  return a?.pathId === b.pathId && a.frameIndex === b.frameIndex;
}

export function sameTrackingView(a: TrackingView | undefined, b: TrackingView) {
  return a?.pathId === b.pathId && a.t === b.t;
}

export function getSchematicEndpoints(reaction: ReactionData): [TrackingPoint, TrackingPoint] | undefined {
  const count = reaction.keyframes?.length ?? 0;
  if (reaction.schematic && count > 1) return [{ pathId: '', frameIndex: 0 }, { pathId: '', frameIndex: count - 1 }];
}

export function readTrackingFrame(reaction: ReactionData, point: TrackingPoint): TrackingFrame | undefined {
  if (reaction.schematic && !getSchematicEndpoints(reaction)?.some(endpoint => sameTrackingPoint(endpoint, point))) return;
  const path = getTrackingPath(reaction, point.pathId);
  const frames = path?.keyframes;
  const frame = frames?.[point.frameIndex];
  if (!path || !frames || !frame) return;

  const snapshot = interpolateReactionFrame(frames, frame.t);
  return {
    ...point,
    title: frame.teaching?.title ?? frame.stageName,
    atoms: path.atoms,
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

export function getTrackingPath(reaction: ReactionData, pathId: string) {
  if (reaction.variants?.length) {
    const variant = reaction.variants.find(item => item.id === pathId);
    if (variant) return { keyframes: variant.keyframes, atoms: variant.atoms ?? reaction.atoms, condition: variant.conditionLabel };
  } else if (pathId === '' && reaction.keyframes) {
    return { keyframes: reaction.keyframes, atoms: reaction.atoms };
  }
}

function resolveTrackingTime(reaction: ReactionData, { pathId, t }: TrackingView) {
  if (!Number.isFinite(t) || t < 0 || t > 1) return;
  const path = getTrackingPath(reaction, pathId);
  if (!path?.keyframes.length) return;
  const frameIndex = path.keyframes.findIndex(frame => frame.t === t);
  if (reaction.schematic && !getSchematicEndpoints(reaction)?.some(endpoint => sameTrackingPoint(endpoint, { pathId, frameIndex }))) return;
  return { path, frameIndex };
}

function interpolatedTitle(t: number) {
  return `模型插值画面 · ${Math.round(t * 100)}% 进度`;
}

export function readTrackingView(reaction: ReactionData, view: TrackingView): ResolvedTrackingView | undefined {
  const resolved = resolveTrackingTime(reaction, view);
  if (!resolved) return;
  const { path, frameIndex } = resolved;
  const { pathId, t } = view;
  const exact = frameIndex >= 0 && readTrackingFrame(reaction, { pathId, frameIndex });
  if (exact) return { pathId, t, title: exact.title, atoms: exact.atoms, snapshot: exact.snapshot, authored: true };
  return {
    pathId, t, title: interpolatedTitle(t), atoms: path.atoms,
    snapshot: interpolateReactionFrame(path.keyframes, t), authored: false,
  };
}

export function getTrackingViewEvidence(reaction: ReactionData, view: TrackingView): TaskEvidence | undefined {
  if (reaction.schematic) return;
  const resolved = resolveTrackingTime(reaction, view);
  if (!resolved) return;
  const { path, frameIndex } = resolved;
  const frame = path.keyframes[frameIndex];
  const { pathId, t } = view;
  return {
    pathId,
    t,
    condition: path.condition,
    title: frame?.teaching?.title ?? frame?.stageName ?? interpolatedTitle(t),
    cue: frame?.teaching?.cue ?? frame?.description ?? '观察保存时模型中可见的原子位置和化学键。',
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

type TrackingStructure = Pick<TrackingFrame, 'pathId' | 'snapshot'>;

export function trackingAlignment(reaction: ReactionData, a: TrackingStructure, b: TrackingStructure) {
  if (reaction.schematic || a.pathId === b.pathId) return;
  const ids = reaction.trackingCorrespondence?.alignmentAtomIds;
  if (ids?.every(id => a.snapshot.positions[id] && b.snapshot.positions[id])) return ids;
}

export function getCapturedTaskSeed(reaction: ReactionData, a: TrackingView, b: TrackingView): CapturedTaskSeed | undefined {
  if (reaction.schematic || !REACTION_IDS.includes(reaction.id) || sameTrackingView(a, b)) return;
  if (resolveTrackingTime(reaction, a) && resolveTrackingTime(reaction, b)) {
    return { a, b, kind: a.pathId === b.pathId ? 'observation' : 'comparison' };
  }
}

export function getTrackingTaskSeed(reaction: ReactionData, a: TrackingPoint, b: TrackingPoint): TrackingTaskSeed | undefined {
  if (reaction.schematic || sameTrackingPoint(a, b)) return;
  const paths = getTaskPaths(reaction);
  const valid = (point: TrackingPoint) => paths.some(path =>
    path.id === point.pathId && path.steps.some(step => step.frameIndex === point.frameIndex));
  if (valid(a) && valid(b)) return { a, b, kind: a.pathId === b.pathId ? 'observation' : 'comparison' };
}
