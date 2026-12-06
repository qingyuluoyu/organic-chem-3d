import { normalizeEquationNotation, parseEquationSides, REACTION_ARROW } from './reactionStructure';
import type { TrackingView } from './reactionTracking';
import { trackingView } from './trackingFile';

export type WorkbenchSection = 'equation' | 'amounts' | 'structure' | 'lesson';
export type WorkbenchSide = 'A' | 'B';

export interface WorkbenchHints {
  reactants: string[];
  products: string[];
}

type WorkbenchViews<T> = Partial<Record<WorkbenchSide, T>>;

export interface WorkbenchDocument {
  equation: string;
  hints: WorkbenchHints;
  quantities: number[];
  amountViews: WorkbenchViews<number[]>;
  structureViews: WorkbenchViews<TrackingView>;
  notes: {
    conditions: string;
    observation: string;
    source: string;
    question: string;
  };
}

export const MAX_WORKBENCH_FILE_BYTES = 32 * 1024;
export const MAX_WORKBENCH_EQUATION_LENGTH = 800;
export const MAX_WORKBENCH_HINT_LENGTH = 160;
export const MAX_WORKBENCH_NOTE_LENGTH = 1200;
const FILE_KIND = 'chemistry-workbench';
const FILE_VERSION = 1;
const DEFAULT_QUANTITY = 10;
const VIEW_SIDES = ['A', 'B'] as const;

export function createWorkbenchDocument(equation: string): WorkbenchDocument {
  const sides = equation.length <= MAX_WORKBENCH_EQUATION_LENGTH ? parseEquationSides(equation) : undefined;
  return {
    equation,
    hints: { reactants: [], products: [] },
    quantities: sides?.reactants.map(() => DEFAULT_QUANTITY) ?? [],
    amountViews: {},
    structureViews: {},
    notes: { conditions: '', observation: '', source: '', question: '' },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isBoundedText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength;
}

function isQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 999;
}

function readList<T>(value: unknown, length: number, accepts: (item: unknown) => item is T): T[] | undefined {
  if (!Array.isArray(value) || value.length !== length) return;
  const list: T[] = [];
  for (const item of value) {
    if (!accepts(item)) return;
    list.push(item);
  }
  return list;
}

function readHints(value: unknown, length: number): string[] | undefined {
  if (Array.isArray(value) && value.length === 0) return [];
  return readList(value, length, (item): item is string => isBoundedText(item, MAX_WORKBENCH_HINT_LENGTH));
}

function readViews<T>(value: unknown, readView: (item: unknown) => T | undefined): WorkbenchViews<T> | undefined {
  if (!isRecord(value)) return;
  const views: WorkbenchViews<T> = {};
  for (const side of VIEW_SIDES) {
    if (!Object.prototype.hasOwnProperty.call(value, side) || value[side] === undefined) continue;
    const view = readView(value[side]);
    if (view === undefined) return;
    views[side] = view;
  }
  return views;
}

function readNotes(value: unknown): WorkbenchDocument['notes'] | undefined {
  if (!isRecord(value)) return;
  const { conditions, observation, source, question } = value;
  if (!isBoundedText(conditions, MAX_WORKBENCH_NOTE_LENGTH) || !isBoundedText(observation, MAX_WORKBENCH_NOTE_LENGTH) ||
    !isBoundedText(source, MAX_WORKBENCH_NOTE_LENGTH) || !isBoundedText(question, MAX_WORKBENCH_NOTE_LENGTH)) return;
  return { conditions, observation, source, question };
}

function readDocument(value: unknown): WorkbenchDocument | undefined {
  if (!isRecord(value) || !isBoundedText(value.equation, MAX_WORKBENCH_EQUATION_LENGTH) || !isRecord(value.hints)) return;
  const { equation } = value;
  const sides = parseEquationSides(equation);
  const reactantCount = sides?.reactants.length ?? 0;
  const reactants = readHints(value.hints.reactants, reactantCount);
  const products = readHints(value.hints.products, sides?.products.length ?? 0);
  const quantities = readList(value.quantities, reactantCount, isQuantity);
  const amountViews = readViews(value.amountViews, item => sides ? readList(item, reactantCount, isQuantity) : undefined);
  const hasReactionNotation = Boolean(sides || REACTION_ARROW.test(normalizeEquationNotation(equation)));
  const structureViews = readViews(value.structureViews, item => hasReactionNotation ? trackingView(item) : undefined);
  const notes = readNotes(value.notes);
  if (!reactants || !products || !quantities || !amountViews || !structureViews || !notes) return;
  return { equation, hints: { reactants, products }, quantities, amountViews, structureViews, notes };
}

function withinByteLimit(raw: string): boolean {
  return raw.length <= MAX_WORKBENCH_FILE_BYTES && new TextEncoder().encode(raw).byteLength <= MAX_WORKBENCH_FILE_BYTES;
}

export function serializeWorkbenchDocument(document: WorkbenchDocument): string {
  const normalized = readDocument(document);
  if (!normalized) throw new TypeError('Invalid workbench document');
  const raw = JSON.stringify({ kind: FILE_KIND, version: FILE_VERSION, ...normalized }, null, 2);
  if (!withinByteLimit(raw)) throw new TypeError('Workbench document exceeds the file size limit');
  return raw;
}

export function parseWorkbenchDocument(raw: string): WorkbenchDocument | undefined {
  if (typeof raw !== 'string' || !withinByteLimit(raw)) return;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return;
  }
  if (isRecord(value) && value.kind === FILE_KIND && value.version === FILE_VERSION) return readDocument(value);
}
