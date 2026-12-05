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

test('all-atom snapshots retain ordinary bonded hydrogens and exclude missing and nonfinite positions', () => {
  const atoms = [
    { id: 'C1', element: 'C' }, { id: 'H1', element: 'H' },
    { id: 'H2', element: 'H' }, { id: 'O1', element: 'O' },
  ];
  const snapshot = frame('结构', atoms, { C1: [0, 0, 0], H1: [1, 0, 0], O1: [0, Infinity, 0], unknown: [1, 1, 0] },
    [bond('C1', 'H1'), bond('C1', 'O1')]);
  const [staticFigure] = prepare([snapshot]);
  const [allAtoms] = prepare([{ ...snapshot, focusAtomIds: ['C1'], showAllAtoms: true }]);
  assert.deepEqual(staticFigure.atoms.map(point => point.id), ['C1']);
  assert.deepEqual(allAtoms.atoms.map(point => point.id), ['C1', 'H1']);
  assert.deepEqual(allAtoms.bonds.map(edge => [edge.from.id, edge.to.id, edge.order]), [['C1', 'H1', 1]]);
  assert.ok(atom(allAtoms, 'H1').x > atom(allAtoms, 'C1').x);
});

test('all-atom aligned snapshots separate coincident hydrogen projections while preserving the alignment axis', () => {
  const frames = ch5AlkyneReduction.variants.map(variant => ({
    title: variant.conditionLabel,
    atoms: variant.atoms.map(({ id, element }) => ({ id, element })),
    snapshot: interpolateReactionFrame(variant.keyframes, 1),
    showAllAtoms: true,
  }));
  const [cis, trans] = prepare(frames, ['C2', 'C3', 'C1']);
  for (const figure of [cis, trans]) {
    assert.equal(atom(figure, 'C2').y, atom(figure, 'C3').y);
    assert.equal(new Set(figure.atoms.map(({ x, y }) => `${x},${y}`)).size, figure.atoms.length);
  }
  assert.equal(atom(cis, 'C2').y, atom(trans, 'C2').y);
  assert.equal(distance(cis, 'C2', 'C3'), distance(trans, 'C2', 'C3'));
});

for (const { reactionId, tA, tB, closeAtoms } of [
  { reactionId: 'ch9-pinacol-rearrangement', tA: 0.66, tB: 0.75, closeAtoms: ['C3', 'C_mig'] },
  { reactionId: 'ch6-eas-benzene', tA: 0.3, tB: 0.8, closeAtoms: ['Br1', 'Br2'] },
]) {
  test(`${reactionId} keeps nearby atom targets separately visible in the all-atom comparison`, async () => {
    const { loadReaction } = await vite.ssrLoadModule('/src/data/reactions/index.ts');
    const reaction = await loadReaction(reactionId);
    const frames = [tA, tB].map(t => ({
      title: '预测',
      atoms: reaction.atoms.map(({ id, element }) => ({ id, element })),
      snapshot: interpolateReactionFrame(reaction.keyframes, t),
      showAllAtoms: true,
    }));
    const [, afterFigure] = prepare(frames);
    const gap = distance(afterFigure, ...closeAtoms);
    assert.ok(gap >= 10, `Expected separate target centers, got ${gap.toFixed(3)} SVG units`);
  });
}

test('interactive SVG exposes neutral atom buttons and keeps selection out of the static export', async () => {
  const { TrackingDiagram } = await vite.ssrLoadModule('/src/components/tracking/StructureTrackingDiagram.tsx');
  const [figure] = prepare([frame('预测', [
    { id: 'C1', element: 'C' }, { id: 'answer-hydrogen', element: 'H' },
  ], { C1: [0, 0, 0], 'answer-hydrogen': [1, 0, 0] }, [bond('C1', 'answer-hydrogen')], { showAllAtoms: true })]);
  const selectedAtomId = 'answer-hydrogen';
  const interactive = renderToStaticMarkup(createElement(TrackingDiagram, { figure, onPickAtom() {}, selectedAtomId }));
  const locked = renderToStaticMarkup(createElement(TrackingDiagram, { figure, selectedAtomId }));
  const exported = diagram.createTrackingDiagramsSvg([figure], '预测');
  assert.match(interactive, /<svg[^>]*role="group"/);
  assert.match(interactive, /role="button"[^>]*tabindex="0"[^>]*aria-label="原子 C 1"[^>]*aria-pressed="false"/);
  assert.match(interactive, /role="button"[^>]*tabindex="0"[^>]*aria-label="原子 H 2"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(interactive, /answer-hydrogen/);
  assert.match(locked, /stroke-dasharray="4 2"/);
  assert.doesNotMatch(locked, /role="button"/);
  assert.doesNotMatch(exported, /stroke-dasharray="4 2"|role="button"|aria-pressed|tabindex/);
  const strokes = xml => Array.from(xml.matchAll(/<line ([^>]*?)(?:\/>|><\/line>)/g), ([, attributes]) => attributes);
  assert.equal(strokes(interactive).length, 1);
  assert.deepEqual(strokes(interactive), strokes(exported));
});

test('a candidate and a revealed mark can both be distinguished on the same atom', async () => {
  const { TrackingDiagram } = await vite.ssrLoadModule('/src/components/tracking/StructureTrackingDiagram.tsx');
  const [figure] = prepare([frame('答案', [{ id: 'O1', element: 'O' }], { O1: [0, 0, 0] }, [], { markedAtomId: 'O1' })]);
  const markup = renderToStaticMarkup(createElement(TrackingDiagram, { figure, selectedAtomId: 'O1' }));
  const rings = Array.from(markup.matchAll(/<circle [^>]*r="([\d.]+)" fill="none"[^>]*stroke-width="([\d.]+)"/g),
    ([, radius, strokeWidth]) => ({ radius: Number(radius), strokeWidth: Number(strokeWidth) }));
  assert.equal(rings.length, 2);
  assert.ok(rings[1].radius - rings[1].strokeWidth / 2 > rings[0].radius + rings[0].strokeWidth / 2);
});

test('atom buttons activate on Enter and Space and pick the nearer atom within overlapping targets', async () => {
  const { TrackingDiagram } = await vite.ssrLoadModule('/src/components/tracking/StructureTrackingDiagram.tsx');
  const [figure] = prepare([frame('预测', [
    { id: 'C1', element: 'C' }, { id: 'H1', element: 'H' },
  ], { C1: [0, 0, 0], H1: [0.15, 0, 0] }, [bond('C1', 'H1')], { showAllAtoms: true })]);
  const picked = [];
  const svg = TrackingDiagram({ figure, onPickAtom: id => picked.push(id) });
  const controls = svg.props.children.flat().filter(child => child?.props?.role === 'button');
  assert.equal(controls.length, 2);
  const [carbon, hydrogen] = controls;
  const pressed = [];
  for (const key of ['Enter', ' ', 'ArrowRight']) {
    hydrogen.props.onKeyDown({ key, preventDefault() { pressed.push(key); }, stopPropagation() {} });
  }
  assert.deepEqual(pressed, ['Enter', ' ']);
  assert.deepEqual(picked, ['H1', 'H1']);
  hydrogen.props.onClick({ detail: 0 });
  const point = atom(figure, 'C1');
  const ownerSVGElement = {
    getScreenCTM: () => ({ inverse: () => ({}) }),
    createSVGPoint: () => ({ matrixTransform() { return { x: this.x / 2, y: this.y / 2 }; } }),
  };
  // The topmost overlapping hydrogen target receives the event, but carbon is closer to the pointer.
  hydrogen.props.onClick({ detail: 1, clientX: point.x * 2, clientY: point.y * 2, currentTarget: { ownerSVGElement } });
  assert.deepEqual(picked, ['H1', 'H1', 'H1', 'C1']);
  assert.equal(carbon.props['aria-pressed'], false);
});
