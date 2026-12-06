import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
const { getWorkbenchStructureSteps, resolveWorkbenchStructure } = await server.ssrLoadModule('/src/components/workbench/WorkbenchStructure.tsx');
const { readTrackingView } = await server.ssrLoadModule('/src/utils/reactionTracking.ts');
const { prepareClassroomComparison } = await server.ssrLoadModule('/src/utils/classroomComparison.ts');

const emptyHints = { reactants: [], products: [] };
const layers = { orbitals: false, arrows: false, measurements: false };

test('workbench resolves a reviewed catalog equation to its named condition and authored steps', async () => {
  const result = await resolveWorkbenchStructure('CH₃-C≡C-CH₃ + 2Na + 2NH₃ --(液 NH₃, -33℃)--> 反-2-丁烯 + 2NaNH₂', emptyHints);
  assert.equal(result.reaction.id, 'ch5-alkyne-reduction');
  assert.equal(result.pathId, 'sodium-nh3-anti');
  assert.equal(result.schematic, false);
  const steps = getWorkbenchStructureSteps(result.reaction, result.pathId);
  assert.ok(steps.some(step => step.frame.t > 0 && step.frame.t < 1));
  assert.match(steps.at(-1).title, /反式/);
});

test('workbench allows sketch endpoint comparisons without exposing a middle frame or mapping', async () => {
  const result = await resolveWorkbenchStructure('2H₂ + O₂ → 2H₂O', emptyHints);
  assert.equal(result.schematic, true);
  const steps = getWorkbenchStructureSteps(result.reaction, result.pathId);
  assert.deepEqual(steps.map(step => step.frame.t), [0, 1]);
  assert.equal(readTrackingView(result.reaction, { pathId: result.pathId, t: 0.5, layers }), undefined);
  const views = {
    A: { pathId: result.pathId, t: 0, layers, selection: { pathId: '', target: { kind: 'atom', atomId: 'atom-0' } } },
    B: { pathId: result.pathId, t: 1, layers },
  };
  const { figures } = prepareClassroomComparison(result.reaction, views);
  assert.equal(figures.A.annotation, '');
  assert.ok(figures.A.atoms.length && figures.B.atoms.length);
});

test('workbench builds endpoint structures from validated species hints', async () => {
  const equation = 'C₃H₆O + H₂ → C₃H₈O';
  assert.deepEqual(await resolveWorkbenchStructure(equation, emptyHints), { reason: 'structure' });
  assert.deepEqual(await resolveWorkbenchStructure(equation, { reactants: ['CCO', ''], products: ['CC(O)C'] }), { reason: 'structure' });
  const result = await resolveWorkbenchStructure(equation, { reactants: ['CC(=O)C', ''], products: ['CC(O)C'] });
  assert.equal(result.schematic, true);
  assert.deepEqual(getWorkbenchStructureSteps(result.reaction, result.pathId).map(step => step.frame.t), [0, 1]);
});

test('workbench preserves a useful fallback for blank and unbalanced equations', async () => {
  assert.deepEqual(await resolveWorkbenchStructure('   ', emptyHints), { reason: 'empty' });
  assert.deepEqual(await resolveWorkbenchStructure('H₂ + O₂ → H₂O', emptyHints), { reason: 'balance' });
});
