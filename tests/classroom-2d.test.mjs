import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());
const { loadReaction } = await server.ssrLoadModule('/src/data/reactions/index.ts');
const { prepareClassroomComparison, concealClassroomAtomHints } = await server.ssrLoadModule('/src/utils/classroomComparison.ts');
const layers = { arrows: false, orbitals: false, measurements: false };

test('a 2D atom question keeps the saved geometry and answer hidden until reveal', async () => {
  const reaction = await loadReaction('ext-esterification-18o');
  const selection = { pathId: '', target: { kind: 'atom', atomId: 'O18' } };
  const saved = { A: { pathId: '', t: 0, selection, layers }, B: { pathId: '', t: 1, selection, layers } };
  const hidden = prepareClassroomComparison(reaction, saved, { concealMarks: true, identify: true, neutralTitles: true });
  const revealed = prepareClassroomComparison(reaction, saved, { identify: true, neutralTitles: true });
  assert.equal(hidden.figures.A.title, '当前结构');
  assert.equal(hidden.figures.A.annotation, '');
  assert.deepEqual(hidden.figures.A.atoms.map(({ id, x, y }) => ({ id, x, y })), revealed.figures.A.atoms.map(({ id, x, y }) => ({ id, x, y })));
  assert.equal(hidden.figures.A.atoms.find(atom => atom.id === 'O18').label, 'O');
  assert.equal(hidden.figures.A.atoms.some(atom => atom.mark), false);
  assert.equal(revealed.figures.A.atoms.find(atom => atom.id === 'O18').mark, 'atom');
  assert.equal(revealed.figures.A.annotation, '原子 ¹⁸O');
  assert.ok(hidden.figures.A.atoms.some(atom => atom.element === 'H'));
});

test('teacher 2D figures keep the original A/B frame and use the model’s common skeleton', async () => {
  const reaction = await loadReaction('ch5-alkyne-reduction');
  const [a, b] = reaction.variants;
  const selection = { pathId: a.id, target: { kind: 'bond', from: 'C2', to: 'C3' } };
  const views = { A: { pathId: a.id, t: 1, selection, layers }, B: { pathId: b.id, t: 1, selection, layers } };
  const { aligned, figures } = prepareClassroomComparison(reaction, views);
  assert.equal(aligned, true);
  assert.equal(figures.A.title, 'A · 顺式烯烃');
  assert.equal(figures.B.title, 'B · 反式烯烃');
  for (const figure of [figures.A, figures.B]) {
    assert.equal(figure.bonds.find(bond => bond.marked).order, 2);
  }
});

test('concealed atom-identification styles do not preserve labels, radius or custom colour', async () => {
  const reaction = await loadReaction('ch8-e2');
  const neutral = concealClassroomAtomHints(reaction.atoms, true);
  assert.ok(neutral.every(atom => !atom.label && !atom.color && !atom.highlightColor && !atom.radius && !atom.isotopeTag));
  assert.deepEqual(neutral.map(atom => atom.id), reaction.atoms.map(atom => atom.id));
});

test('teachers can pick atoms outside the common skeleton on a saved 2D frame', async () => {
  const reaction = await loadReaction('ch5-alkyne-reduction');
  const [a, b] = reaction.variants;
  const views = { A: { pathId: a.id, t: 1, layers }, B: { pathId: b.id, t: 1, layers } };
  const standard = prepareClassroomComparison(reaction, views);
  const interactive = prepareClassroomComparison(reaction, views, { pickAllAtoms: true });
  assert.equal(standard.figures.B.atoms.some(atom => atom.id === 'Hn1b'), false);
  assert.equal(interactive.figures.B.atoms.some(atom => atom.id === 'Hn1b'), true);
});
