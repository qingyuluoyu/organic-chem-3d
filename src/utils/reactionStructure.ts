import type { AtomDef } from '../types/reaction';
import { ELEMENT_VISUALS } from './elements';

export const MAX_ATOMS = 36;
export const REACTION_ARROW = /--\([^\n]*?\)-->|->|→|⟶|⇒|⇌|⇄|==|\s+=\s+/;
export type Element = AtomDef['element'];
type Order = 1 | 2 | 3;
export type Edge = [number, number, Order];
export type Molecule = { atoms: Element[]; bonds: Edge[]; charge: number };
export type Species = { formula: string; atoms: Element[]; charge: number; count: number };
type EquationSides = { reactants: Species[]; products: Species[] };

const templates: Record<string, string> = {
  H2: 'HH', O2: 'O=O', N2: 'N#N', F2: 'FF', Cl2: 'ClCl', Br2: 'BrBr', I2: 'II',
  HF: 'HF', HCl: 'HCl', HBr: 'HBr', HI: 'HI',
  H2O: '[OH2]', H2O2: '[OH][OH]', OHM: '[OH-]', HP: '[H+]', H3OP: '[OH3+]',
  CH4: '[CH4]', NH3: '[NH3]', NH4P: '[NH4+]', CO2: 'O=C=O', CO: '[C-]#[O+]',
  C2H2: '[CH]#[CH]', C2H4: '[CH2]=[CH2]', 'CH2=CH2': '[CH2]=[CH2]',
  C2H6: '[CH3][CH3]', CH3CH3: '[CH3][CH3]', CH3OH: '[CH3][OH]', CH4O: '[CH3][OH]',
  CH3CH2OH: '[CH3][CH2][OH]', CH3OCH3: 'COC', '(CH3)2O': 'COC', 'CH3-O-CH3': 'COC',
  CH3CHO: '[CH3][CH]=O', CH3COOH: '[CH3]C(=O)[OH]',
  CH3Br: '[CH3]Br', CH3Cl: '[CH3]Cl', CH3I: '[CH3]I',
  CH3CH2Br: '[CH3][CH2]Br', C2H5Br: '[CH3][CH2]Br',
  NaCl: '[Na+].[Cl-]', NaBr: '[Na+].[Br-]', NaOH: '[Na+].[OH-]',
  LiCl: '[Li+].[Cl-]', MgCl2: '[Mg+2].[Cl-].[Cl-]', ZnCl2: '[Zn+2].[Cl-].[Cl-]',
};
const valence: Partial<Record<Element, number>> = { H: 1, C: 4, O: 2, N: 3, B: 3, F: 1, Cl: 1, Br: 1, I: 1, P: 5, S: 6 };
const implicitHydrogenElements = new Set<Element>(['B', 'C', 'N', 'O', 'F', 'Cl', 'Br', 'I']);
const digits = '₀₁₂₃₄₅₆₇₈₉';
const superscriptDigits = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export function normalizeEquationNotation(value: string) {
  const styleDigits = (text: string, symbols: string) => text.replace(/\d/g, digit => symbols[Number(digit)]);
  return value
    .replace(/\\(?:rightleftharpoons|leftrightharpoons)\b/g, '⇌')
    .replace(/\\(?:rightarrow|longrightarrow|to)\b/g, '→')
    .replace(/\\[()[\]]|\$/g, '')
    .replace(/_(?:\{(\d+)\}|(\d+))/g, (_, grouped, plain) => styleDigits(grouped ?? plain, digits))
    .replace(/\^(?:\{(\d*[+\-−])\}|(\d*[+\-−]))/g, (_, grouped, plain) =>
      styleDigits(grouped ?? plain, superscriptDigits).replace(/\+/g, '⁺').replace(/[-−]/g, '⁻'))
    .replace(/\\(?:ce|mathrm)\{([^{}]*)\}/g, '$1').trim();
}

function isElement(symbol: string): symbol is Element {
  return Object.prototype.hasOwnProperty.call(ELEMENT_VISUALS, symbol);
}

export function atomComposition(atoms: Element[]) {
  return [...atoms].sort().join(',');
}

function parseSpecies(value: string): Species | undefined {
  const notation = value.trim().replace(/[↑↓]$/, '').trimEnd().replace(/\((aq|s|l|g)\)$/i, '').trimEnd();
  if (/\s[+\-−]$/.test(notation)) return;
  const token = notation.replace(/\s+/g, '').replace(/−/g, '-');
  const coefficient = token.match(/^\d+/)?.[0] ?? '';
  const count = coefficient ? Number(coefficient) : 1;
  if (!Number.isSafeInteger(count) || count < 1) return;
  let formula = token.slice(coefficient.length);
  // A plain digit before the sign in Fe3+ or [Fe(CN)6]3- may be charge or atom count.
  if (/^(?:[A-Z][a-z]?|\[.+\])\d+[+-]$/.test(formula)) return;
  formula = formula.replace(/[₀-₉]/g, digit => String(digits.indexOf(digit)));
  const marker = /(?:\^(?:[1-9]\d?)?[+-]|[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]|[+-])$/.exec(formula)?.[0];
  const charge = marker ? (/[-⁻]/.test(marker) ? -1 : 1) * (
    Number(marker.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, digit => String(superscriptDigits.indexOf(digit))).replace(/\D/g, '')) || 1
  ) : 0;
  if (marker) formula = formula.slice(0, -marker.length);
  if (Math.abs(charge) > 8) return;
  const parts = formula.match(/[A-Z][a-z]?|\d+|[\[\]()=#-]/g) ?? [];
  if (parts.join('') !== formula || !parts.length) return;
  const groups: Array<{ close: string; atoms: Element[] }> = [{ close: '', atoms: [] }];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part === '=' || part === '#' || part === '-') {
      const previous = parts[i - 1] ?? '';
      if (!(isElement(previous) || /^\d+$/.test(previous)) || !isElement(parts[i + 1] ?? '')) return;
      continue;
    }
    if (part === '(' || part === '[') {
      groups.push({ close: part === '(' ? ')' : ']', atoms: [] });
      continue;
    }
    const group = groups[groups.length - 1].close === part ? groups.pop()!.atoms : isElement(part) ? [part] : undefined;
    if (!group?.length) return;
    const multiplier = /^\d+$/.test(parts[i + 1] ?? '') ? Number(parts[++i]) : 1;
    const output = groups[groups.length - 1].atoms;
    if (multiplier < 1 || output.length + group.length * multiplier > MAX_ATOMS) return;
    for (let j = 0; j < multiplier; j++) output.push(...group);
  }
  if (groups.length !== 1 || !groups[0].atoms.length) return;
  return { formula, count, charge, atoms: groups[0].atoms };
}

export function parseEquationSides(equation: string): EquationSides | undefined {
  const sides = normalizeEquationNotation(equation).replace(/≡/g, '#').split(REACTION_ARROW);
  if (sides.length !== 2) return;
  const parsed = sides.map(side => side.replace(/＋/g, '+').split(/\s*\+\s*(?=(?:\d+\s*)?[A-Z(\[])/).map(parseSpecies));
  if (parsed.some(side => side.some(species => !species))) return;
  return { reactants: parsed[0] as Species[], products: parsed[1] as Species[] };
}

export function compareEquationConservation({ reactants, products }: EquationSides) {
  const totals = new Map<Element, bigint>();
  let charge = 0n;
  for (const [species, sign] of [[reactants, 1n], [products, -1n]] as const) {
    for (const entry of species) {
      const coefficient = BigInt(entry.count) * sign;
      charge += BigInt(entry.charge) * coefficient;
      for (const atom of entry.atoms) {
        totals.set(atom, (totals.get(atom) ?? 0n) + coefficient);
      }
    }
  }
  return { atoms: [...totals.values()].every(total => total === 0n), charge: charge === 0n };
}

function parseAtom(token: string) {
  const match = /^([A-Z][a-z]?)(H[1-4]?)?([+-][1-4]?)?$/.exec(token.replace(/^\[|\]$/g, ''));
  if (!match || !isElement(match[1])) return;
  const [, element, hydrogen, ion] = match;
  return {
    element,
    hydrogens: hydrogen ? Number(hydrogen.slice(1)) || 1 : 0,
    charge: ion ? (ion[0] === '-' ? -1 : 1) * (Number(ion.slice(1)) || 1) : 0,
  };
}

// A subset of SMILES for small molecules. Unsupported syntax returns no structure.
function readStructure(value: string): Molecule | undefined {
  if (!value || value.length > 160) return;
  const tokens = value.match(/\[[A-Za-z0-9+-]+\]|[A-Z][a-z]?|[.()=#1-9]/g) ?? [];
  if (tokens.join('') !== value) return;
  const atoms: Element[] = [];
  const bonds: Edge[] = [];
  const charges: number[] = [];
  const implicitHydrogenAtoms: number[] = [];
  const branches: number[] = [];
  const rings = new Map<string, { atom: number; order: Order }>();
  let current = -1;
  let pending: Order = 1;
  let needsAtom = true;
  function connect(a: number, b: number, order: Order) {
    if (a === b || bonds.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return false;
    bonds.push([a, b, order]);
    return true;
  }

  for (const token of tokens) {
    if (token === '=' || token === '#') {
      if (current < 0 || pending !== 1) return;
      pending = token === '=' ? 2 : 3;
      needsAtom = true;
    } else if (token === '(') {
      if (needsAtom) return;
      branches.push(current);
      needsAtom = true;
    } else if (token === ')') {
      if (needsAtom || !branches.length) return;
      current = branches.pop()!;
    } else if (token === '.') {
      if (needsAtom || branches.length || rings.size) return;
      current = -1;
      needsAtom = true;
    } else if (/^\d$/.test(token)) {
      if (current < 0) return;
      const other = rings.get(token);
      if (other) {
        if (pending !== 1 && other.order !== 1 && pending !== other.order) return;
        if (!connect(other.atom, current, Math.max(pending, other.order) as Order)) return;
        rings.delete(token);
      } else {
        rings.set(token, { atom: current, order: pending });
      }
      pending = 1;
      needsAtom = false;
    } else {
      const atom = parseAtom(token);
      if (!atom || atoms.length + atom.hydrogens + 1 > MAX_ATOMS) return;
      const next = atoms.length;
      atoms.push(atom.element);
      charges.push(atom.charge);
      if (!token.startsWith('[') && implicitHydrogenElements.has(atom.element)) implicitHydrogenAtoms.push(next);
      if (current >= 0) connect(current, next, pending);
      for (let i = 0; i < atom.hydrogens; i++) {
        connect(next, atoms.length, 1);
        atoms.push('H');
        charges.push(0);
      }
      current = next;
      pending = 1;
      needsAtom = false;
    }
  }
  if (needsAtom || branches.length || rings.size) return;
  const used = atoms.map((_, i) => bonds.reduce((sum, [a, b, order]) => sum + (a === i || b === i ? order : 0), 0));
  if (atoms.some((element, i) => {
    const charge = charges[i];
    if (element === 'O' || element === 'N' || element === 'H') return used[i] > valence[element]! + (element === 'H' ? -Math.abs(charge) : charge);
    return used[i] > (valence[element] ?? 0) || (Math.abs(charge) > 1 && valence[element] !== undefined);
  })) return;
  for (const i of implicitHydrogenAtoms) {
    const count = valence[atoms[i]]! - used[i];
    if (atoms.length + count > MAX_ATOMS) return;
    for (let j = 0; j < count; j++) {
      connect(i, atoms.length, 1);
      atoms.push('H');
    }
  }
  return { atoms, bonds, charge: charges.reduce((sum, charge) => sum + charge, 0) };
}

export function resolveStructure(species: Species, suggested?: string) {
  const { formula, charge, atoms } = species;
  const key = formula + (charge === 1 ? 'P' : charge === -1 ? 'M' : '');
  const template = (Math.abs(charge) <= 1 && Object.prototype.hasOwnProperty.call(templates, key) ? templates[key] : undefined)
    ?? (atoms.length === 1 ? '[' + atoms[0] + (charge ? (charge > 0 ? '+' : '-') + Math.abs(charge) : '') + ']' : undefined);
  const explicit = /^\[[A-Za-z0-9]+\](?:[=#]?\[[A-Za-z0-9]+\])+$/.test(formula) ? formula : undefined;
  // Known formulas take precedence. A model hint must describe the same individual species.
  const structure = readStructure(template ?? explicit ?? suggested ?? '');
  if (!structure || structure.charge !== charge || atomComposition(structure.atoms) !== atomComposition(atoms)) return;
  if (!template && !explicit && suggested?.includes('.')) return;
  return { structure, suggested: template || explicit ? undefined : suggested };
}
