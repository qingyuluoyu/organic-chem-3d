import type { ReactionData } from '../types/reaction';
import type { CameraPose } from '../types/reactionCamera';
import {
  getCapturedTaskSeed, getTrackingPath, projectTrackingMark, readTrackingView, type TrackingSelection, type TrackingView,
} from './reactionTracking';

export interface SavedTrackingTask {
  question: string;
  correct: 'A' | 'B';
  mode: 'choice' | 'identify';
  hideMark: boolean;
  transferQuestion: string;
  transferAnswer: string;
}

export interface TrackingComparisonFile {
  reactionId: string;
  views: { A: TrackingView; B: TrackingView };
  task?: SavedTrackingTask;
}

export const MAX_TRACKING_FILE_BYTES = 32 * 1024;
const VERSION = 1;
const MAX_IDENTIFIER_LENGTH = 128;
const MAX_CAMERA_COORDINATE = 4096;
const MIN_CAMERA_DISTANCE = 0.02;

function record(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return;
  return Object.assign(Object.create(null) as Record<string, unknown>, value);
}

function isIdentifier(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_IDENTIFIER_LENGTH && value === value.trim();
}

function isPathId(value: unknown): value is string {
  return value === '' || isIdentifier(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function vector(value: unknown): [number, number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 3) return;
  const [x, y, z] = value;
  if (isFiniteNumber(x) && isFiniteNumber(y) && isFiniteNumber(z) &&
    Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= MAX_CAMERA_COORDINATE) return [x, y, z];
}

function cameraPose(value: unknown): CameraPose | undefined {
  const input = record(value);
  if (!input) return;
  const position = vector(input.position);
  const target = vector(input.target);
  const up = vector(input.up);
  if (!position || !target || !up) return;

  const x = position[0] - target[0];
  const y = position[1] - target[1];
  const z = position[2] - target[2];
  const distanceSquared = x * x + y * y + z * z;
  const upLengthSquared = up[0] ** 2 + up[1] ** 2 + up[2] ** 2;
  if (distanceSquared < MIN_CAMERA_DISTANCE ** 2 || distanceSquared > MAX_CAMERA_COORDINATE ** 2 ||
    upLengthSquared < 0.01 || upLengthSquared > 100) return;

  const cross = Math.hypot(y * up[2] - z * up[1], z * up[0] - x * up[2], x * up[1] - y * up[0]);
  if (!Number.isFinite(cross) || cross / Math.sqrt(distanceSquared) / Math.sqrt(upLengthSquared) <= 1e-8) return;
  return { position, target, up };
}

function trackingSelection(value: unknown): TrackingSelection | undefined {
  const input = record(value);
  if (!input || !isPathId(input.pathId)) return;
  const target = record(input.target);
  if (!target) return;
  if (target.kind === 'atom' && isIdentifier(target.atomId)) {
    return { pathId: input.pathId, target: { kind: 'atom', atomId: target.atomId } };
  }
  if (target.kind === 'bond' && isIdentifier(target.from) && isIdentifier(target.to) && target.from !== target.to) {
    return { pathId: input.pathId, target: { kind: 'bond', from: target.from, to: target.to } };
  }
}

export function trackingView(value: unknown): TrackingView | undefined {
  const input = record(value);
  if (!input || !isPathId(input.pathId) || !isFiniteNumber(input.t) || input.t < 0 || input.t > 1) return;
  const layers = record(input.layers);
  if (!layers) return;
  const { orbitals, arrows, measurements } = layers;
  if (typeof orbitals !== 'boolean' || typeof arrows !== 'boolean' || typeof measurements !== 'boolean') return;

  const view: TrackingView = { pathId: input.pathId, t: input.t, layers: { orbitals, arrows, measurements } };
  if (input.selection !== undefined) {
    const selection = trackingSelection(input.selection);
    if (!selection) return;
    view.selection = selection;
  }
  if (input.camera !== undefined) {
    const camera = cameraPose(input.camera);
    if (!camera) return;
    view.camera = camera;
  }
  return view;
}

function savedTask(value: unknown): SavedTrackingTask | undefined {
  const input = record(value);
  if (!input) return;
  const { question, correct, mode, hideMark, transferQuestion, transferAnswer } = input;
  if (typeof question !== 'string' || !question.trim() || question.length > 160) return;
  if ((correct !== 'A' && correct !== 'B') || (mode !== 'choice' && mode !== 'identify') || typeof hideMark !== 'boolean') return;
  if (typeof transferQuestion !== 'string' || transferQuestion.length > 160 || typeof transferAnswer !== 'string' || transferAnswer.length > 320) return;
  if (Boolean(transferQuestion.trim()) !== Boolean(transferAnswer.trim())) return;
  return { question, correct, mode, hideMark, transferQuestion, transferAnswer };
}

function comparisonFile(input: Record<string, unknown>): TrackingComparisonFile | undefined {
  if (!isIdentifier(input.reactionId)) return;
  const views = record(input.views);
  const A = trackingView(views?.A);
  const B = trackingView(views?.B);
  if (!A || !B) return;
  const file: TrackingComparisonFile = { reactionId: input.reactionId, views: { A, B } };
  if (input.task !== undefined) {
    const task = savedTask(input.task);
    if (!task) return;
    file.task = task;
  }
  return file;
}

export function serializeTrackingFile(file: TrackingComparisonFile): string {
  const input = record(file);
  const normalized = input && comparisonFile(input);
  if (!normalized) throw new TypeError('Invalid tracking comparison file');
  return JSON.stringify({ version: VERSION, ...normalized }, null, 2);
}

export function parseTrackingFile(raw: string): TrackingComparisonFile | undefined {
  if (typeof raw !== 'string' || raw.length > MAX_TRACKING_FILE_BYTES) return;
  if (new TextEncoder().encode(raw).byteLength > MAX_TRACKING_FILE_BYTES) return;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return;
  }
  const input = record(value);
  if (input?.version === VERSION) return comparisonFile(input);
}

function hasKnownMark(reaction: ReactionData, selection: TrackingSelection | undefined): boolean {
  if (!selection) return true;
  const path = getTrackingPath(reaction, selection.pathId);
  if (!path) return false;
  const { target } = selection;
  const ids = target.kind === 'atom' ? [target.atomId] : [target.from, target.to];
  if (!ids.every(id => path.atoms.some(atom => atom.id === id))) return false;

  return path.keyframes.some(frame => {
    if (!ids.every(id => Object.prototype.hasOwnProperty.call(frame.positions, id))) return false;
    return target.kind === 'atom' || frame.bonds.some(bond => bond.opacity > 0.02 && (
      (bond.from === target.from && bond.to === target.to) || (bond.from === target.to && bond.to === target.from)
    ));
  });
}

export function validateTrackingFile(reaction: ReactionData, file: TrackingComparisonFile): boolean {
  if (reaction.id !== file.reactionId) return false;
  const { A, B } = file.views;
  if (!getCapturedTaskSeed(reaction, A, B) || !hasKnownMark(reaction, A.selection) || !hasKnownMark(reaction, B.selection)) return false;
  if (file.task?.mode === 'identify') {
    const view = file.views[file.task.correct];
    const frame = readTrackingView(reaction, view);
    return Boolean(frame && projectTrackingMark(reaction, view.selection, view.pathId, frame.snapshot).atomId);
  }
  return true;
}
