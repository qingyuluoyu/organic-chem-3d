import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());

const [{ e2Reaction }, { ch5AlkyneReduction }, { interpolateReactionFrame }, { getCurrentStepIndex, getTeachingSteps }] = await Promise.all([
  vite.ssrLoadModule('/src/data/reactions/ch8_e2.ts'),
  vite.ssrLoadModule('/src/data/reactions/ch5_alkyneReduction.ts'),
  vite.ssrLoadModule('/src/utils/interpolation.ts'),
  vite.ssrLoadModule('/src/utils/teachingSteps.ts'),
]);

const frames = e2Reaction.keyframes;
const [start, anti, transition] = frames;
const betaHydrogens = ['Hb', 'Hb2', 'Hb3'];
const at = progress => interpolateReactionFrame(frames, progress);
const dihedral = snapshot => snapshot.measurements.find(measurement => measurement.type === 'dihedral')?.valueText;
const distance = (positions, a, b) => Math.hypot(...positions[a].map((value, axis) => value - positions[b][axis]));

function equalWithin(actual, expected, context) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${context}: measured ${actual}, expected ${expected}`);
}

test('E2 preorganization preserves beta-methyl geometry throughout the rotation', () => {
  const pairs = [
    ...betaHydrogens.map(id => ['Cb', id]),
    ['Hb', 'Hb2'], ['Hb', 'Hb3'], ['Hb2', 'Hb3'],
  ];
  for (let sample = 0; sample <= 24; sample++) {
    const time = anti.t * sample / 24;
    const snapshot = at(time);
    for (const [a, b] of pairs) {
      equalWithin(distance(snapshot.positions, a, b), distance(start.positions, a, b), `${a}–${b} at t=${time}`);
    }
    for (const id of ['Cb', 'Ca', 'Br', 'Ha1', 'Ha2']) {
      assert.deepEqual(snapshot.positions[id], start.positions[id], id);
    }
    assert.ok(snapshot.bonds.every(bond => bond.style === 'solid' && bond.opacity === 1));
  }

  for (const frame of frames) {
    const snapshot = at(frame.t);
    for (const [id, point] of Object.entries(frame.positions)) {
      point.forEach((coordinate, axis) => equalWithin(snapshot.positions[id][axis], coordinate, `${id}[${axis}] at t=${frame.t}`));
    }
  }
});

test('E2 live dihedral follows the authored arc and reaches its anti anchor', () => {
  assert.equal(dihedral(at(start.t)), '60.0°');
  assert.equal(dihedral(at(anti.t / 5)), '72.5°');
  assert.equal(dihedral(at(anti.t / 2)), '120.0°');
  assert.equal(dihedral(at(anti.t * 4 / 5)), '167.5°');
  assert.equal(dihedral(at(anti.t)), '180.0°');
});

test('E2 describes rotation in progress before selecting its anchored observation', () => {
  const steps = getTeachingSteps(frames);
  const before = at(0.13);
  const after = at(anti.t);

  assert.equal(before.activeKeyframeIndex, 0);
  assert.equal(dihedral(before), '127.5°');
  assert.match(before.motionTeaching?.title ?? '', /旋转/);
  assert.match(before.motionTeaching?.cue ?? '', /二面角/);
  assert.doesNotMatch(before.description, /二面角为 180°/);
  assert.equal(getCurrentStepIndex(steps, before.t, before.activeKeyframeIndex), 0);
  assert.equal(getCurrentStepIndex(steps, before.t), 1);

  assert.equal(after.activeKeyframeIndex, 1);
  assert.equal(after.motionTeaching, undefined);
  assert.equal(after.stageName, anti.stageName);
  assert.equal(steps[getCurrentStepIndex(steps, after.t)].title, '对准 180°');
});

test('nonrotating atoms and subsequent E2 intervals keep their usual coordinate interpolation', () => {
  for (const [left, right, atomId] of [[start, anti, 'O'], [anti, transition, 'Hb']]) {
    const midpoint = at((left.t + right.t) / 2);
    left.positions[atomId].forEach((coordinate, axis) => {
      equalWithin(midpoint.positions[atomId][axis], (coordinate + right.positions[atomId][axis]) / 2, `${atomId}[${axis}]`);
    });
  }
});

test('alkyne reduction reports the main stereoisomer under each condition', () => {
  const [lindlar, liquidAmmonia] = ch5AlkyneReduction.variants;
  assert.match(lindlar.keyframes.at(-1).description, /主要生成顺-2-丁烯/);
  assert.match(liquidAmmonia.keyframes.at(-1).description, /主要生成反-2-丁烯/);
  assert.doesNotMatch(liquidAmmonia.keyframes.at(-1).description, /100%|立体专一/);
});
