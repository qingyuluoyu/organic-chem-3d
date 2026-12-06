import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());

const { createWorkbenchDocument, MAX_WORKBENCH_FILE_BYTES, parseWorkbenchDocument, serializeWorkbenchDocument } =
  await vite.ssrLoadModule('/src/utils/workbenchDocument.ts');
const equation = '2H₂ + O₂ → 2H₂O';
const layers = { orbitals: false, arrows: true, measurements: false };
const camera = { position: [0, 1.7, 7.9], target: [0, 0.25, 0], up: [0, 1, 0] };
const view = { pathId: '', t: 0, camera, layers, selection: { pathId: '', target: { kind: 'atom', atomId: 'H1' } } };

function file() {
  return {
    kind: 'chemistry-workbench', version: 1, equation,
    quantities: [0, 999], hints: { reactants: ['', 'O=O'], products: [] },
    amountViews: { A: [2, 7] }, structureViews: { B: view },
    notes: { conditions: '常温', observation: '有生成物', source: '课本', question: '哪种反应物先耗完？' },
  };
}

test('versioned workbench files round-trip notes and independently captured views', () => {
  const { kind, version, ...document } = file();
  assert.deepEqual(JSON.parse(serializeWorkbenchDocument(document)), { kind, version, ...document });
  assert.deepEqual(parseWorkbenchDocument(serializeWorkbenchDocument(document)), document);
});

test('new workbench drafts derive quantities from parsed reactants', () => {
  const document = createWorkbenchDocument(equation);
  assert.equal(document.equation, equation);
  assert.deepEqual(document.quantities, [10, 10]);
  assert.deepEqual(document.amountViews, {});
  assert.deepEqual(document.structureViews, {});
  assert.deepEqual(parseWorkbenchDocument(serializeWorkbenchDocument(document)), document);
});

test('invalid equation drafts retain notes when they have no linked species or views', () => {
  const draft = createWorkbenchDocument('H2 +');
  draft.notes.observation = '待核对方程式';
  assert.deepEqual(draft.quantities, []);
  assert.deepEqual(parseWorkbenchDocument(serializeWorkbenchDocument(draft)), draft);
  assert.throws(() => serializeWorkbenchDocument({ ...draft, structureViews: { A: view } }), TypeError);
  assert.equal(parseWorkbenchDocument(JSON.stringify({ ...file(), equation: draft.equation })), undefined);
});

test('workbench files reject malformed versions, field bounds and per-species arrays', () => {
  const valid = file();
  for (const invalid of [
    { ...valid, kind: undefined },
    { ...valid, version: 2 },
    { ...valid, equation: 'H'.repeat(801) },
    { ...valid, quantities: [1] },
    { ...valid, quantities: [0, 1000] },
    { ...valid, quantities: [0, -1] },
    { ...valid, quantities: [0, 1.5] },
    { ...valid, quantities: [0, '2'] },
    { ...valid, amountViews: { B: [1, 2, 3] } },
    { ...valid, amountViews: { A: null } },
    { ...valid, hints: { ...valid.hints, reactants: ['HH'] } },
    { ...valid, hints: { ...valid.hints, products: ['H'.repeat(161)] } },
    { ...valid, notes: { ...valid.notes, observation: [] } },
    { ...valid, notes: { ...valid.notes, observation: '文'.repeat(1201) } },
  ]) {
    assert.equal(parseWorkbenchDocument(JSON.stringify(invalid)), undefined);
  }
  const large = JSON.stringify({ ...valid, padding: '题'.repeat(MAX_WORKBENCH_FILE_BYTES / 3) });
  assert.ok(large.length < MAX_WORKBENCH_FILE_BYTES);
  assert.equal(parseWorkbenchDocument(large), undefined);
  assert.equal(parseWorkbenchDocument('invalid JSON'), undefined);
  assert.equal(parseWorkbenchDocument(null), undefined);
  assert.throws(() => serializeWorkbenchDocument({ ...valid, quantities: new Array(2) }), TypeError);
});

test('workbench imports reject invalid structure recipes and strip asserted results', () => {
  const valid = file();
  for (const invalid of [
    { ...view, t: -0.01 },
    { ...view, t: 1.01 },
    { ...view, t: '0' },
    { ...view, layers: { ...layers, arrows: 0 } },
    { ...view, camera: { ...camera, position: [0, 0] } },
    { ...view, camera: { ...camera, position: camera.target } },
    { ...view, camera: { ...camera, up: [0, 0, 0] } },
    { ...view, camera: { ...camera, position: [1e100, 0, 0] } },
    { ...view, selection: { ...view.selection, target: { kind: 'atom', atomId: '' } } },
    { ...view, selection: { ...view.selection, target: { kind: 'bond', from: 'H1', to: 'H1' } } },
  ]) {
    assert.equal(parseWorkbenchDocument(JSON.stringify({ ...valid, structureViews: { B: invalid } })), undefined);
  }
  const { kind, version, ...document } = valid;
  const raw = JSON.stringify({ kind, version, ...document, reactionId: 'forged-source',
    structureViews: { B: { ...view, authored: true, snapshot: { positions: {} } } },
  }).replace('"kind":"atom"', '"__proto__":{"polluted":true},"kind":"atom"');
  assert.deepEqual(parseWorkbenchDocument(raw), document);
  assert.equal({}.polluted, undefined);
});
