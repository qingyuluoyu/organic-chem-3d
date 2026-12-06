import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());
const {
  calculateWorkbenchAmounts,
  formatWorkbenchSpecies,
  inspectWorkbenchEquation,
  suggestWorkbenchBalance,
} = await vite.ssrLoadModule('/src/utils/workbenchStoichiometry.ts');

test('inspects molecular coefficients with exact totals beyond the safe number range', () => {
  const result = inspectWorkbenchEquation('9007199254740991H₂ + O₂ → H₂O');
  assert.ok(result.equation);
  assert.equal(result.atomsBalanced, false);
  assert.equal(result.chargeBalanced, true);
  assert.deepEqual(result.rows, [
    { element: 'H', reactants: 18014398509481982n, products: 2n },
    { element: 'O', reactants: 2n, products: 1n },
  ]);
});

test('inspects ionic atom totals and independent charge conservation', () => {
  const balanced = inspectWorkbenchEquation(String.raw`Fe^{3+} + SCN^- \rightleftharpoons [Fe(SCN)]^{2+}`);
  assert.ok(balanced.equation);
  assert.equal(balanced.atomsBalanced, true);
  assert.equal(balanced.chargeBalanced, true);
  assert.equal(balanced.reactantCharge, 2n);
  assert.equal(balanced.productCharge, 2n);
  assert.deepEqual(balanced.rows.map(row => row.element), ['C', 'Fe', 'N', 'S']);

  const imbalanced = inspectWorkbenchEquation('Fe³⁺ + SCN⁻ → [Fe(SCN)]⁺');
  assert.equal(imbalanced.atomsBalanced, true);
  assert.equal(imbalanced.chargeBalanced, false);
  assert.equal(imbalanced.reactantCharge, 2n);
  assert.equal(imbalanced.productCharge, 1n);
});

test('returns an empty inspection for unsupported or incomplete equations', () => {
  for (const input of ['', 'H₂ +', 'Fe3+ + SCN⁻ → [Fe(SCN)]²⁺', '0H2 → H2']) {
    assert.deepEqual(inspectWorkbenchEquation(input), {
      atomsBalanced: false, chargeBalanced: false, rows: [], reactantCharge: 0n, productCharge: 0n,
    });
  }
});

test('formats molecular subscripts and explicit ionic charges without coefficients', () => {
  const { equation } = inspectWorkbenchEquation('2Fe³⁺ + 3SCN⁻ → 2[Fe(SCN)₃]');
  assert.ok(equation);
  assert.equal(formatWorkbenchSpecies(equation.reactants[0]), 'Fe³⁺');
  assert.equal(formatWorkbenchSpecies(equation.reactants[1]), 'SCN⁻');
  assert.equal(formatWorkbenchSpecies(equation.products[0]), '[Fe(SCN)₃]');
  const acetylene = inspectWorkbenchEquation('HC#CH → C2H2').equation;
  assert.ok(acetylene);
  assert.equal(formatWorkbenchSpecies(acetylene.reactants[0]), 'HC≡CH');
  assert.equal(formatWorkbenchSpecies(acetylene.products[0]), 'C₂H₂');
});

test('calculates ethene hydrogenation with each reagent limiting in turn', () => {
  const { equation } = inspectWorkbenchEquation('C₂H₄ + H₂ → C₂H₆');
  assert.ok(equation);
  assert.deepEqual(calculateWorkbenchAmounts(equation, [3, 2]), {
    batches: 2, productAmounts: [2], leftovers: [1, 0], limiting: [1],
  });
  assert.deepEqual(calculateWorkbenchAmounts(equation, [3, 4]), {
    batches: 3, productAmounts: [3], leftovers: [0, 1], limiting: [0],
  });
});

test('uses the simplest coefficients for batches while retaining the entered equation', () => {
  const { equation, rows } = inspectWorkbenchEquation('2C₂H₄ + 2H₂ → 2C₂H₆');
  assert.ok(equation);
  assert.deepEqual(calculateWorkbenchAmounts(equation, [1, 1]), {
    batches: 1, productAmounts: [1], leftovers: [0, 0], limiting: [0, 1],
  });
  assert.deepEqual(equation.reactants.map(entry => entry.count), [2, 2]);
  assert.deepEqual(equation.products.map(entry => entry.count), [2]);
  assert.deepEqual(rows, [
    { element: 'C', reactants: 4n, products: 4n },
    { element: 'H', reactants: 12n, products: 12n },
  ]);

  const water = inspectWorkbenchEquation('4H₂ + 2O₂ → 4H₂O').equation;
  assert.ok(water);
  assert.deepEqual(calculateWorkbenchAmounts(water, [3, 1]), {
    batches: 1, productAmounts: [2], leftovers: [1, 0], limiting: [1],
  });

  const oxygen = inspectWorkbenchEquation('2O → O₂').equation;
  assert.ok(oxygen);
  assert.deepEqual(calculateWorkbenchAmounts(oxygen, [1]), {
    batches: 0, productAmounts: [0], leftovers: [1], limiting: [0],
  });
});

test('floors complete batches and identifies limiting reagents by exact ratio', () => {
  const { equation } = inspectWorkbenchEquation('2H₂ + O₂ → 2H₂O');
  assert.ok(equation);
  assert.deepEqual(calculateWorkbenchAmounts(equation, [3, 1]), {
    batches: 1, productAmounts: [2], leftovers: [1, 0], limiting: [1],
  });
  assert.deepEqual(calculateWorkbenchAmounts(equation, [2, 1]), {
    batches: 1, productAmounts: [2], leftovers: [0, 0], limiting: [0, 1],
  });
  assert.deepEqual(calculateWorkbenchAmounts(equation, [0, 0]), {
    batches: 0, productAmounts: [0], leftovers: [0, 0], limiting: [0, 1],
  });
  assert.deepEqual(calculateWorkbenchAmounts(equation, [1, 3]), {
    batches: 0, productAmounts: [0], leftovers: [1, 3], limiting: [0],
  });
});

test('calculates ionic quantities and multiple products in equation order', () => {
  const { equation } = inspectWorkbenchEquation('MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O');
  assert.ok(equation);
  assert.deepEqual(calculateWorkbenchAmounts(equation, [2, 13, 20]), {
    batches: 2, productAmounts: [2, 10, 8], leftovers: [0, 3, 4], limiting: [0],
  });
});

test('rejects invalid initial quantities, nonconserving equations, and unsafe products', () => {
  const balanced = inspectWorkbenchEquation('O₂ → 2O').equation;
  assert.ok(balanced);
  assert.deepEqual(calculateWorkbenchAmounts(balanced, [Math.floor(Number.MAX_SAFE_INTEGER / 2)]), {
    batches: 4503599627370495, productAmounts: [9007199254740990], leftovers: [0], limiting: [0],
  });
  for (const initial of [[], [1, 1], Array(1), [-1], [0.5], [NaN], [Infinity], [Number.MAX_SAFE_INTEGER + 1], [Number.MAX_SAFE_INTEGER]]) {
    assert.equal(calculateWorkbenchAmounts(balanced, initial), undefined);
  }
  for (const input of ['H₂ + O₂ → H₂O', 'Fe³⁺ + SCN⁻ → [Fe(SCN)]⁺']) {
    const { equation } = inspectWorkbenchEquation(input);
    assert.ok(equation);
    assert.equal(calculateWorkbenchAmounts(equation, [2, 2]), undefined);
  }
});

test('suggests normalized positive coefficients for unique molecular and ionic balances', () => {
  const water = inspectWorkbenchEquation('6H₂ + O₂ → 6H₂O').equation;
  assert.ok(water);
  assert.equal(suggestWorkbenchBalance(water), '2H₂ + O₂ → 2H₂O');

  const redox = inspectWorkbenchEquation('MnO₄⁻ + Fe²⁺ + H⁺ → Mn²⁺ + Fe³⁺ + H₂O').equation;
  assert.ok(redox);
  const suggested = suggestWorkbenchBalance(redox);
  assert.equal(suggested, 'MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O');
  assert.equal(inspectWorkbenchEquation(suggested).atomsBalanced, true);
  assert.equal(inspectWorkbenchEquation(suggested).chargeBalanced, true);
});

test('with source text, a suggestion changes only the leading coefficients', () => {
  for (const [raw, expected] of [
    ['H₂(g) + O₂(g) ⇌ H₂O(g)', '2H₂(g) + O₂(g) ⇌ 2H₂O(g)'],
    ['6 H2(g) ＋ O2(g) --(Pt, Δ)--> 6 H2O(g)↑', '2 H2(g) ＋ O2(g) --(Pt, Δ)--> 2 H2O(g)↑'],
    [String.raw`H_{2}(g) + O_{2}(g) \rightleftharpoons H_{2}O(g)`, String.raw`2H_{2}(g) + O_{2}(g) \rightleftharpoons 2H_{2}O(g)`],
    ['H⁺(aq)+SO₄²⁻(aq)→H₂SO₄(aq)', '2H⁺(aq)+SO₄²⁻(aq)→H₂SO₄(aq)'],
  ]) {
    const { equation } = inspectWorkbenchEquation(raw);
    assert.ok(equation);
    assert.equal(suggestWorkbenchBalance(equation, raw), expected);
  }
});

test('withholds a source-preserving suggestion when the terms do not match', () => {
  const { equation } = inspectWorkbenchEquation('H₂ + O₂ → H₂O');
  assert.ok(equation);
  assert.equal(suggestWorkbenchBalance(equation, 'C + O₂ → CO₂'), undefined);
  assert.equal(suggestWorkbenchBalance(equation, 'O₂ + H₂ → H₂O'), undefined);
});

test('withholds balance suggestions when there is no unique positive solution', () => {
  for (const input of ['C + O₂ → CO + CO₂', 'H₂ → H₂O', 'H₂ + O₂ → H₂', 'Fe³⁺ + SCN⁻ → [Fe(SCN)]⁺']) {
    const { equation } = inspectWorkbenchEquation(input);
    assert.ok(equation);
    assert.equal(suggestWorkbenchBalance(equation), undefined);
  }
});
