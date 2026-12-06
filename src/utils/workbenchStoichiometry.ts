import { compareEquationConservation, normalizeEquationNotation, parseEquationSides, REACTION_ARROW, type Element, type Species } from './reactionStructure';

export type WorkbenchEquation = NonNullable<ReturnType<typeof parseEquationSides>>;

type EquationInspection = {
  equation?: WorkbenchEquation;
  atomsBalanced: boolean;
  chargeBalanced: boolean;
  rows: { element: string; reactants: bigint; products: bigint }[];
  reactantCharge: bigint;
  productCharge: bigint;
};

const MAX_BALANCE_SPECIES = 12;
const MAX_SUGGESTED_COEFFICIENT = 999n;
const MAX_SAFE_AMOUNT = BigInt(Number.MAX_SAFE_INTEGER);
const SOURCE_ARROW = new RegExp(String.raw`${REACTION_ARROW.source}|\\(?:rightleftharpoons|leftrightharpoons|rightarrow|longrightarrow|to)\b`);
const SOURCE_TERM_SEPARATOR = /([+＋](?=\s*(?:\d+\s*)?[A-Z(\[]))/;

function sumSpecies(species: Species[]) {
  const atoms = new Map<Element, bigint>();
  let charge = 0n;
  for (const entry of species) {
    const coefficient = BigInt(entry.count);
    charge += BigInt(entry.charge) * coefficient;
    for (const element of entry.atoms) {
      atoms.set(element, (atoms.get(element) ?? 0n) + coefficient);
    }
  }
  return { atoms, charge };
}

export function inspectWorkbenchEquation(raw: string): EquationInspection {
  const equation = parseEquationSides(raw);
  if (!equation) {
    return { atomsBalanced: false, chargeBalanced: false, rows: [], reactantCharge: 0n, productCharge: 0n };
  }

  const reactants = sumSpecies(equation.reactants);
  const products = sumSpecies(equation.products);
  const conservation = compareEquationConservation(equation);
  const elements = new Set([...reactants.atoms.keys(), ...products.atoms.keys()]);
  return {
    equation,
    atomsBalanced: conservation.atoms,
    chargeBalanced: conservation.charge,
    rows: [...elements].sort().map(element => ({
      element,
      reactants: reactants.atoms.get(element) ?? 0n,
      products: products.atoms.get(element) ?? 0n,
    })),
    reactantCharge: reactants.charge,
    productCharge: products.charge,
  };
}

type WorkbenchAmounts = {
  batches: number;
  productAmounts: number[];
  leftovers: number[];
  limiting: number[];
};

export function calculateWorkbenchAmounts(equation: WorkbenchEquation, initial: number[]): WorkbenchAmounts | undefined {
  const { reactants, products } = equation;
  if (!reactants.length || !products.length || initial.length !== reactants.length) return;
  if ([...reactants, ...products].some(({ count }) => !Number.isSafeInteger(count) || count < 1)) return;

  const amounts: bigint[] = [];
  for (const count of initial) {
    if (!Number.isSafeInteger(count) || count < 0) return;
    amounts.push(BigInt(count));
  }

  const conservation = compareEquationConservation(equation);
  if (!conservation.atoms || !conservation.charge) return;

  const coefficients = reduceIntegers([...reactants, ...products].map(({ count }) => BigInt(count)));
  let limiting = [0];
  for (let index = 1; index < amounts.length; index += 1) {
    const reference = limiting[0];
    // Compare the ratios before flooring to complete batches.
    const candidateRatio = amounts[index] * coefficients[reference];
    const referenceRatio = amounts[reference] * coefficients[index];
    if (candidateRatio < referenceRatio) limiting = [index];
    if (candidateRatio === referenceRatio) limiting.push(index);
  }

  const batches = amounts[limiting[0]] / coefficients[limiting[0]];
  const productAmounts = coefficients.slice(reactants.length).map(coefficient => coefficient * batches);
  if (productAmounts.some(amount => amount > MAX_SAFE_AMOUNT)) return;

  return {
    batches: Number(batches),
    productAmounts: productAmounts.map(Number),
    leftovers: amounts.map((amount, index) => Number(amount - batches * coefficients[index])),
    limiting,
  };
}

export function formatWorkbenchSpecies(species: Species): string {
  const formula = species.formula.replace(/\d+/g, '_{$&}').replace(/#/g, '≡');
  const magnitude = Math.abs(species.charge);
  const sign = species.charge > 0 ? '+' : '-';
  const charge = magnitude ? `^{${magnitude === 1 ? '' : magnitude}${sign}}` : '';
  return normalizeEquationNotation(formula + charge);
}

function greatestCommonDivisor(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

function reduceIntegers(values: bigint[]): bigint[] {
  const divisor = values.reduce(greatestCommonDivisor, 0n);
  return divisor > 1n ? values.map(value => value / divisor) : values;
}

function solveConservationMatrix(matrix: bigint[][], speciesCount: number): bigint[] | undefined {
  const pivotColumns: number[] = [];
  for (let column = 0; column < speciesCount; column += 1) {
    const pivotIndex = pivotColumns.length;
    const rowIndex = matrix.findIndex((row, index) => index >= pivotIndex && row[column] !== 0n);
    if (rowIndex === -1) continue;

    [matrix[pivotIndex], matrix[rowIndex]] = [matrix[rowIndex], matrix[pivotIndex]];
    const pivot = matrix[pivotIndex];
    pivotColumns.push(column);
    for (let index = 0; index < matrix.length; index += 1) {
      const factor = matrix[index][column];
      if (index === pivotIndex || factor === 0n) continue;
      // Cross-multiply and reduce each row to keep the elimination integral.
      matrix[index] = reduceIntegers(matrix[index].map((value, entry) => pivot[column] * value - factor * pivot[entry]));
    }
  }

  if (pivotColumns.length !== speciesCount - 1) return;
  const coefficients = Array<bigint>(speciesCount).fill(0n);
  const freeColumn = coefficients.findIndex((_, index) => !pivotColumns.includes(index));
  const freeValue = pivotColumns.reduce((product, column, row) => product * matrix[row][column], 1n);
  coefficients[freeColumn] = freeValue < 0n ? -freeValue : freeValue;
  for (const [row, column] of pivotColumns.entries()) {
    coefficients[column] = -matrix[row][freeColumn] * (coefficients[freeColumn] / matrix[row][column]);
  }
  return reduceIntegers(coefficients);
}

function replaceSideCoefficients(source: string, prefixes: string[]) {
  const parts = source.split(SOURCE_TERM_SEPARATOR);
  if (parts.length !== 2 * prefixes.length - 1) return;
  for (const [index, prefix] of prefixes.entries()) {
    const termIndex = 2 * index;
    const term = parts[termIndex];
    const leading = /^(\s*)\d*(?=\s*[A-Z(\[])/.exec(term);
    if (!leading) return;
    parts[termIndex] = leading[1] + prefix + term.slice(leading[0].length);
  }
  return parts.join('');
}

function replaceSourceCoefficients(source: string, prefixes: string[], reactantCount: number) {
  const arrow = SOURCE_ARROW.exec(source);
  if (!arrow) return;
  const reactants = replaceSideCoefficients(source.slice(0, arrow.index), prefixes.slice(0, reactantCount));
  const products = replaceSideCoefficients(source.slice(arrow.index + arrow[0].length), prefixes.slice(reactantCount));
  if (reactants !== undefined && products !== undefined) return reactants + arrow[0] + products;
}

export function suggestWorkbenchBalance(equation: WorkbenchEquation, rawSource?: string): string | undefined {
  const { reactants, products } = equation;
  const species = [...reactants, ...products];
  if (!reactants.length || !products.length || species.length > MAX_BALANCE_SPECIES) return;

  const compositions = species.map(entry => sumSpecies([{ ...entry, count: 1 }]));
  const elements = new Set(compositions.flatMap(({ atoms }) => [...atoms.keys()]));
  const signFor = (index: number) => index < reactants.length ? 1n : -1n;
  const matrix = [...elements].map(element => compositions.map(({ atoms }, index) => signFor(index) * (atoms.get(element) ?? 0n)));
  matrix.push(compositions.map(({ charge }, index) => signFor(index) * charge));

  const coefficients = solveConservationMatrix(matrix, species.length);
  if (!coefficients || coefficients.some(value => value < 1n || value > MAX_SUGGESTED_COEFFICIENT)) return;

  const prefixes = coefficients.map(value => value === 1n ? '' : value.toString());
  let suggestion: string | undefined;
  if (rawSource === undefined) {
    const terms = species.map((entry, index) => prefixes[index] + formatWorkbenchSpecies(entry));
    suggestion = `${terms.slice(0, reactants.length).join(' + ')} → ${terms.slice(reactants.length).join(' + ')}`;
  } else {
    suggestion = replaceSourceCoefficients(rawSource, prefixes, reactants.length);
  }
  if (!suggestion) return;

  const parsed = parseEquationSides(suggestion);
  if (!parsed || parsed.reactants.length !== reactants.length || parsed.products.length !== products.length) return;
  const matched = [...parsed.reactants, ...parsed.products].every((entry, index) =>
    entry.formula === species[index].formula && entry.charge === species[index].charge && BigInt(entry.count) === coefficients[index]
  );
  const conservation = compareEquationConservation(parsed);
  if (matched && conservation.atoms && conservation.charge) return suggestion;
}
