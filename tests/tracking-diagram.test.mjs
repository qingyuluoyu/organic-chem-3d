import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());

const [{ ch5AlkyneReduction }, { interpolateReactionFrame }, diagram] = await Promise.all([
  vite.ssrLoadModule('/src/data/reactions/ch5_alkyneReduction.ts'),
  vite.ssrLoadModule('/src/utils/interpolation.ts'),
  vite.ssrLoadModule('/src/utils/trackingDiagram.ts').catch(error => ({ error })),
]);

function prepare(...args) {
  assert.equal(typeof diagram.prepareTrackingDiagrams, 'function', diagram.error?.message);
  return diagram.prepareTrackingDiagrams(...args);
}

function atom(figure, id) {
  const point = figure.atoms.find(item => item.id === id);
  assert.ok(point, `Expected to render atom ${id}`);
  return point;
}

function distance(figure, a, b) {
  const first = atom(figure, a);
  const second = atom(figure, b);
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function bond(from, to, order = 1, style = 'solid', opacity = 1) {
  return {
    key: `${from}__${to}`, from, to, order, style, opacity,
    secondaryOpacity: order > 1 ? opacity : 0,
    dashFactor: style === 'dashed' ? 1 : 0,
  };
}

function frame(title, atoms, positions, bonds, marks = {}) {
  return {
    title, atoms, ...marks,
    snapshot: { t: 0, activeKeyframeIndex: 0, stageName: title, description: '', energy: 0,
      positions, bonds, orbitals: [], arrows: [], measurements: [] },
  };
}

const chain = ['C1', 'C2', 'C3', 'C4'];

test('aligned 2-butene snapshots preserve same-side and opposite-side methyl placement at a shared scale', () => {
  const frames = ch5AlkyneReduction.variants.map(variant => ({
    title: variant.conditionLabel,
    atoms: variant.atoms,
    snapshot: interpolateReactionFrame(variant.keyframes, 1),
    focusAtomIds: chain,
  }));
  const [cis, trans] = prepare(frames, ['C2', 'C3', 'C1']);
  assert.deepEqual(cis.atoms.map(point => point.id).sort(), chain);
  assert.deepEqual(trans.atoms.map(point => point.id).sort(), chain);
  assert.equal(atom(cis, 'C2').y, atom(cis, 'C3').y);
  assert.equal(atom(trans, 'C2').y, atom(trans, 'C3').y);
  assert.equal(atom(cis, 'C2').y, atom(trans, 'C2').y);
  const side = (figure, id) => Math.sign(atom(figure, id).y - atom(figure, 'C2').y);
  assert.notEqual(side(cis, 'C1'), 0);
  assert.equal(side(cis, 'C1'), side(cis, 'C4'));
  assert.equal(side(cis, 'C1'), side(trans, 'C1'));
  assert.equal(side(trans, 'C1'), -side(trans, 'C4'));
  assert.equal(distance(cis, 'C2', 'C3'), distance(trans, 'C2', 'C3'));
});

test('snapshot changes preserve a selected hydrogen, the dashed order, and absent bond endpoints', () => {
  const atoms = [
    { id: 'C1', element: 'C' }, { id: 'C2', element: 'C' }, { id: 'H', element: 'H' },
    { id: 'H2', element: 'H' }, { id: 'C4', element: 'C' },
  ];
  const positions = { C1: [-1, 0, 0], C2: [1, 0, 0], H: [0, 1, 0], H2: [-1, -1, 0] };
  const marks = { markedAtomId: 'H', markedBond: ['C2', 'C1'] };
  const [before, after] = prepare([
    frame('前', atoms, positions, [bond('C1', 'C2', 3, 'dashed', 0.7), bond('C1', 'H'), bond('C1', 'H2')], marks),
    frame('后', atoms, positions, [bond('C1', 'C2', 3, 'dashed', 0), bond('C2', 'H'), bond('C1', 'H2')], marks),
  ]);
  for (const figure of [before, after]) {
    assert.equal(atom(figure, 'H').mark, 'atom');
    assert.equal(atom(figure, 'C1').mark, 'endpoint');
    assert.equal(atom(figure, 'C2').mark, 'endpoint');
    assert.equal(figure.atoms.some(point => ['H2', 'C4'].includes(point.id)), false);
  }
  const tracked = before.bonds.find(edge => edge.marked);
  assert.equal(tracked.order, 3);
  assert.equal(tracked.style, 'dashed');
  assert.equal(tracked.opacity, 0.7);
  assert.equal(after.bonds.some(edge => edge.marked), false);
});

test('snapshot SVG preserves labels, marks, and bond styling and escapes XML metacharacters', () => {
  const atoms = [{ id: 'C', element: 'C' }, { id: 'O', element: 'O', isotopeTag: '¹⁸O' }];
  const positions = { C: [0, 0, 0], O: [1.2, 0, 0] };
  const figures = prepare([
    frame('前 <组>', atoms, positions, [bond('C', 'O', 2, 'dashed', 0.85)], { markedBond: ['C', 'O'] }),
    frame('后 & "组"', atoms, positions, [bond('C', 'O')], { markedAtomId: 'O' }),
  ]);
  const svg = diagram.createTrackingDiagramsSvg(figures, '轨迹 & 对照');
  assert.match(svg, /<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /轨迹 &amp; 对照/);
  assert.match(svg, /前 &lt;组&gt;/);
  assert.match(svg, /后 &amp; &quot;组&quot;/);
  assert.match(svg, /¹⁸O/);
  assert.match(svg, /stroke-dasharray="5 4"/);
  assert.doesNotMatch(svg, /<组>|class=|var\(/);
});

test('a standalone snapshot and the on-screen SVG share the same marked bond strokes', async () => {
  const component = await vite.ssrLoadModule('/src/components/tracking/StructureTrackingDiagram.tsx').catch(error => ({ error }));
  assert.equal(typeof component.TrackingDiagram, 'function', component.error?.message);

  const atoms = [{ id: 'C1', element: 'C' }, { id: 'C2', element: 'C' }];
  const [figure] = prepare([
    frame('同一快照', atoms, { C1: [0, 0, 0], C2: [1.3, 0, 0] },
      [bond('C1', 'C2', 2, 'dashed', 0.75)], { markedBond: ['C1', 'C2'] }),
  ]);
  const preview = renderToStaticMarkup(createElement(component.TrackingDiagram, { figure, label: '结构图' }));
  const exported = diagram.createTrackingDiagramsSvg([figure], '结构图');
  const strokes = xml => Array.from(xml.matchAll(/<line ([^>]*?)(?:\/>|><\/line>)/g), ([, attributes]) => attributes);
  assert.equal(strokes(preview).length, 2);
  assert.deepEqual(strokes(preview), strokes(exported));
  assert.match(preview, /<title>结构图<\/title>/);
  assert.match(exported, /<title>同一快照<\/title>/);
  assert.match(preview, />C1<\/text>/);
  assert.match(preview, />C2<\/text>/);
});
