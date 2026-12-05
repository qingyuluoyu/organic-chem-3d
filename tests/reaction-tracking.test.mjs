import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());
const { loadReaction } = await vite.ssrLoadModule('/src/data/reactions/index.ts');
const {
  readTrackingFrame, projectTrackingMark, trackingAlignment, getTrackingTaskSeed, getSchematicEndpoints,
} = await vite.ssrLoadModule('/src/utils/reactionTracking.ts');

test('the labelled alcohol oxygen is present with the same identity at both ends', async () => {
  const reaction = await loadReaction('ext-esterification-18o');
  const first = { pathId: '', frameIndex: 0 };
  const last = { pathId: '', frameIndex: reaction.keyframes.length - 1 };
  const selection = { pathId: '', target: { kind: 'atom', atomId: 'O18' } };
  const start = readTrackingFrame(reaction, first);
  const end = readTrackingFrame(reaction, last);
  assert.deepEqual(projectTrackingMark(reaction, selection, '', start.snapshot), { atomId: 'O18' });
  assert.deepEqual(projectTrackingMark(reaction, selection, '', end.snapshot), { atomId: 'O18' });
  assert.notDeepEqual(start.snapshot.positions.O18, end.snapshot.positions.O18);
  assert.equal(end.snapshot.bonds.some(bond => [bond.from, bond.to].includes('O18') && [bond.from, bond.to].includes('C_ac')), true);
  assert.deepEqual(getTrackingTaskSeed(reaction, first, last), { a: first, b: last, kind: 'observation' });
  assert.equal(getTrackingTaskSeed(reaction, first, first), undefined);
});

test('a broken bond retains its endpoints without drawing a connected bond; stored frames have exact bond order', async () => {
  const reaction = await loadReaction('ch8-e2');
  const start = readTrackingFrame(reaction, { pathId: '', frameIndex: 0 });
  const end = readTrackingFrame(reaction, { pathId: '', frameIndex: reaction.keyframes.length - 1 });
  const selection = { pathId: '', target: { kind: 'bond', from: 'Br', to: 'C1' } };
  const leavingBond = start.snapshot.bonds.find(bond => [bond.from, bond.to].includes('Br'));
  assert.ok(leavingBond, 'E2 fixture has a leaving bond');
  selection.target = { kind: 'bond', from: leavingBond.to, to: leavingBond.from };
  assert.deepEqual(projectTrackingMark(reaction, selection, '', start.snapshot), { bond: [leavingBond.to, leavingBond.from] });
  assert.deepEqual(projectTrackingMark(reaction, selection, '', end.snapshot), { missingBond: [leavingBond.to, leavingBond.from] });
  assert.equal(end.snapshot.bonds.some(bond => bond.order === 2), true);
});

test('cross-path tracking and alignment use only explicitly shared carbon atoms', async () => {
  const reaction = await loadReaction('ch5-alkyne-reduction');
  const [left, right] = reaction.variants;
  const aRef = { pathId: left.id, frameIndex: left.keyframes.length - 1 };
  const bRef = { pathId: right.id, frameIndex: right.keyframes.length - 1 };
  const a = readTrackingFrame(reaction, aRef);
  const b = readTrackingFrame(reaction, bRef);
  const mainBond = { pathId: left.id, target: { kind: 'bond', from: 'C2', to: 'C3' } };
  const hydrogen = { pathId: left.id, target: { kind: 'atom', atomId: 'Hm1a' } };
  assert.deepEqual(projectTrackingMark(reaction, mainBond, right.id, b.snapshot), { bond: ['C2', 'C3'] });
  assert.deepEqual(projectTrackingMark(reaction, hydrogen, right.id, b.snapshot), {});
  assert.equal(b.snapshot.bonds.find(bond => [bond.from, bond.to].includes('C2') && [bond.from, bond.to].includes('C3')).order, 2);
  assert.deepEqual(trackingAlignment(reaction, a, b), ['C2', 'C3', 'C1']);
  assert.deepEqual(getTrackingTaskSeed(reaction, aRef, bRef), { a: aRef, b: bRef, kind: 'comparison' });
  assert.deepEqual(projectTrackingMark({ ...reaction, trackingCorrespondence: undefined }, mainBond, right.id, b.snapshot), {});
});

test('generated sketches expose only their two exact endpoints and never share an inferred identity', async () => {
  const authored = await loadReaction('ext-esterification-18o');
  const reaction = { ...authored, schematic: true };
  const endpoints = getSchematicEndpoints(reaction);
  assert.deepEqual(endpoints, [{ pathId: '', frameIndex: 0 }, { pathId: '', frameIndex: reaction.keyframes.length - 1 }]);
  const initial = readTrackingFrame(reaction, endpoints[0]);
  assert.equal(readTrackingFrame(reaction, { pathId: '', frameIndex: 1 }), undefined);
  assert.equal(readTrackingFrame(reaction, { pathId: '__proto__', frameIndex: 0 }), undefined);
  assert.deepEqual(projectTrackingMark(reaction, { pathId: '', target: { kind: 'atom', atomId: 'O18' } }, '', initial.snapshot), {});
  assert.equal(getTrackingTaskSeed(reaction, ...endpoints), undefined);
});

test('a shared camera fit includes both authored paths without changing the pose on switch', async () => {
  const { PerspectiveCamera, Vector3 } = await import('three');
  const { frameReaction, getComparisonBounds } = await vite.ssrLoadModule('/src/components/viewer/cameraFraming.ts');
  const reaction = await loadReaction('ch5-alkyne-reduction');
  const bounds = getComparisonBounds(reaction, false, true);
  for (const [width, height] of [[950, 740], [390, 290]]) {
    const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
    const target = new Vector3(0, 0.25, 0);
    camera.position.set(0, 1.85, 8.4);
    frameReaction(camera, target, bounds, width, height);
    camera.updateMatrixWorld();

    for (const path of reaction.variants) {
      for (const frame of path.keyframes) {
        for (const position of Object.values(frame.positions)) {
          const projected = new Vector3(...position).project(camera);
          assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1);
        }
      }
    }
  }
});
