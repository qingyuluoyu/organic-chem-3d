import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());
const { loadReaction } = await vite.ssrLoadModule('/src/data/reactions/index.ts');
const tracking = await vite.ssrLoadModule('/src/utils/reactionTracking.ts');
const { interpolateReactionFrame } = await vite.ssrLoadModule('/src/utils/interpolation.ts');

function view(t, pathId = '') {
  return { pathId, t, layers: { orbitals: false, arrows: true, measurements: false } };
}

const alkyne = () => loadReaction('ch5-alkyne-reduction');
const camera = { position: [0, 1.7, 7.9], target: [0, 0.25, 0], up: [0, 1, 0] };

test('saved interpolation preserves fractional progress and visible chemistry', async () => {
  assert.equal(typeof tracking.readTrackingView, 'function');
  const reaction = await loadReaction('ch8-e2');
  const t = 0.51649;
  const saved = tracking.readTrackingView(reaction, view(t));
  assert.equal(saved.authored, false);
  assert.equal(saved.title, '模型插值画面 · 52% 进度');
  assert.deepEqual(saved.snapshot, interpolateReactionFrame(reaction.keyframes, t));
});

test('an authored frame retains its exact authored bonds at a changing bond order', async () => {
  assert.equal(typeof tracking.readTrackingView, 'function');
  const reaction = await alkyne();
  const path = reaction.variants[1];
  const t = path.keyframes[1].t;
  const saved = tracking.readTrackingView(reaction, view(t, path.id));
  const authored = tracking.readTrackingFrame(reaction, { pathId: path.id, frameIndex: 1 });
  assert.equal(saved.authored, true);
  assert.deepEqual(saved.snapshot, authored.snapshot);
  assert.equal(saved.title, authored.title);
  assert.equal(tracking.readTrackingView(reaction, view(t + Number.EPSILON, path.id)).authored, false);
});

test('invalid paths and progress never restore a frame, and schematic views expose only endpoints', async () => {
  assert.equal(typeof tracking.readTrackingView, 'function');
  const reaction = await loadReaction('ch8-e2');
  for (const t of [-0.002, 1.002, NaN, Infinity, '0.5']) {
    assert.equal(tracking.readTrackingView(reaction, view(t)), undefined);
  }
  assert.equal(tracking.readTrackingView(reaction, view(0, '__proto__')), undefined);
  const schematic = { ...reaction, schematic: true };
  assert.ok(tracking.readTrackingView(schematic, view(0)));
  assert.ok(tracking.readTrackingView(schematic, view(1)));
  assert.equal(tracking.readTrackingView(schematic, view(0.52)), undefined);
  assert.equal(tracking.readTrackingView(schematic, view(0.75)), undefined);
});

test('captured task choices use path and exact progress to distinguish views', async () => {
  assert.equal(typeof tracking.sameTrackingView, 'function');
  assert.equal(typeof tracking.getCapturedTaskSeed, 'function');
  const reaction = await alkyne();
  const [left, right] = reaction.variants;
  const a = view(0.12345, left.id);
  const b = view(0.12346, left.id);
  const otherPath = view(a.t, right.id);
  const otherPose = { ...a, camera, layers: { ...a.layers, arrows: false } };
  assert.equal(tracking.sameTrackingView(undefined, a), false);
  assert.equal(tracking.sameTrackingView(a, otherPose), true);
  assert.equal(tracking.sameTrackingView(a, b), false);
  assert.equal(tracking.getCapturedTaskSeed(reaction, a, otherPose), undefined);
  assert.deepEqual(tracking.getCapturedTaskSeed(reaction, a, b), { a, b, kind: 'observation' });
  assert.deepEqual(tracking.getCapturedTaskSeed(reaction, a, otherPath), { a, b: otherPath, kind: 'comparison' });
  assert.equal(tracking.getCapturedTaskSeed({ ...reaction, id: 'unknown' }, a, b), undefined);
});

test('only exact authored views use the authored explanation', async () => {
  assert.equal(typeof tracking.getTrackingViewEvidence, 'function');
  const reaction = await loadReaction('ch8-e2');
  const frame = reaction.keyframes.at(-1);
  const exact = tracking.getTrackingViewEvidence(reaction, view(frame.t));
  assert.equal(exact.cue, frame.teaching?.cue ?? frame.description);
  const interpolated = tracking.getTrackingViewEvidence(reaction, view(0.9834));
  assert.equal(interpolated.t, 0.9834);
  assert.equal(interpolated.title, '模型插值画面 · 98% 进度');
  assert.notEqual(interpolated.cue, exact.cue);
  assert.ok(!interpolated.cue.includes(exact.cue));
});

async function trackingFiles() {
  const api = await vite.ssrLoadModule('/src/utils/trackingFile.ts').catch(() => undefined);
  assert.ok(api, 'the comparison file utility should load');
  return api;
}

function comparisonFile() {
  return {
    reactionId: 'ch8-e2',
    views: {
      A: { ...view(0.51649), camera, selection: { pathId: '', target: { kind: 'bond', from: 'Ca', to: 'Br' } } },
      B: { ...view(1), layers: { orbitals: true, arrows: false, measurements: true } },
    },
    task: {
      question: '哪张画面里离去键仍然可见？', correct: 'A', mode: 'choice', hideMark: true,
      transferQuestion: '键断开以后，溴去了哪里？', transferAnswer: '溴仍作为离去基团出现。',
    },
  };
}

test('the versioned comparison file round-trips captured state and an optional question', async () => {
  const { parseTrackingFile, serializeTrackingFile } = await trackingFiles();
  const file = comparisonFile();
  const json = serializeTrackingFile(file);
  assert.equal(JSON.parse(json).version, 1);
  assert.deepEqual(parseTrackingFile(json), file);
  delete file.task;
  assert.deepEqual(parseTrackingFile(serializeTrackingFile(file)), file);
});

test('the file rejects malformed fields and enforces the UTF-8 size limit', async () => {
  const { MAX_TRACKING_FILE_BYTES, parseTrackingFile } = await trackingFiles();
  const file = { version: 1, ...comparisonFile() };
  assert.equal(parseTrackingFile('invalid JSON'), undefined);
  assert.equal(parseTrackingFile(null), undefined);
  for (const invalid of [
    { ...file, version: 2 },
    { ...file, reactionId: '' },
    { ...file, views: { A: file.views.A } },
    { ...file, views: { ...file.views, A: { ...file.views.A, t: -1 } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { ...camera, position: [0, '0', 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { ...camera, position: camera.target } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { ...camera, up: [0, 0, 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { position: [0, 3, 0], target: [0, 0, 0], up: [0, 1, 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { ...camera, position: [1e300, 0, 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { position: [1e155, 0, 10], target: [1e155, 0, 0], up: [0, 1, 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, camera: { position: [0, 0, 1e-11], target: [0, 0, 0], up: [0, 1, 0] } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, layers: { ...file.views.A.layers, measurements: 0 } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, selection: { pathId: '', target: { kind: 'atom', atomId: '' } } } } },
    { ...file, views: { ...file.views, A: { ...file.views.A, selection: { pathId: '', target: { kind: 'bond', from: 'Ca', to: 'Ca' } } } } },
    { ...file, task: { ...file.task, correct: 'C' } },
    { ...file, task: { ...file.task, mode: 'essay' } },
    { ...file, task: { ...file.task, question: ' '.repeat(160) } },
    { ...file, task: { ...file.task, question: '题'.repeat(161) } },
    { ...file, task: { ...file.task, transferAnswer: '' } },
  ]) {
    assert.equal(parseTrackingFile(JSON.stringify(invalid)), undefined);
  }
  const aboveByteLimit = JSON.stringify({ ...file, padding: '题'.repeat(Math.floor(MAX_TRACKING_FILE_BYTES / 3)) });
  assert.ok(aboveByteLimit.length < MAX_TRACKING_FILE_BYTES);
  assert.equal(parseTrackingFile(aboveByteLimit), undefined);
  assert.equal(parseTrackingFile(JSON.stringify(file).replace('7.9', '1e400')), undefined);
});

test('only expected fields from a comparison file become application state', async () => {
  const { parseTrackingFile } = await trackingFiles();
  const file = comparisonFile();
  const raw = JSON.stringify({ version: 1, ...file }).replace(
    '"pathId":""', '"__proto__":{"polluted":true},"geometry":[1,2,3],"pathId":""',
  );
  assert.deepEqual(parseTrackingFile(raw), file);
  assert.equal({}.polluted, undefined);
});

test('catalog validation checks the mark origin without projecting unrelated atoms into the current path', async () => {
  const { validateTrackingFile } = await trackingFiles();
  const reaction = await alkyne();
  const [left, right] = reaction.variants;
  const file = {
    reactionId: reaction.id,
    views: {
      A: {
        ...view(0.51649, left.id),
        selection: { pathId: right.id, target: { kind: 'atom', atomId: 'Hn1' } },
      },
      B: view(1, right.id),
    },
  };
  assert.equal(validateTrackingFile(reaction, file), true);
  const a = tracking.readTrackingView(reaction, file.views.A);
  assert.deepEqual(tracking.projectTrackingMark(reaction, file.views.A.selection, left.id, a.snapshot), {});
  assert.equal(validateTrackingFile({ ...reaction, schematic: true }, file), false);
  assert.equal(validateTrackingFile(reaction, { ...file, reactionId: 'unknown' }), false);
  assert.equal(validateTrackingFile(reaction, { ...file, views: { ...file.views, B: file.views.A } }), false);

  file.views.A.selection.pathId = left.id;
  assert.equal(validateTrackingFile(reaction, file), false);
  file.views.A.selection.target = { kind: 'atom', atomId: '__proto__' };
  assert.equal(validateTrackingFile(reaction, file), false);
});

test('catalog validation permits a retained mark for a previously connected bond', async () => {
  const { validateTrackingFile } = await trackingFiles();
  const reaction = await loadReaction('ch8-e2');
  const file = comparisonFile();
  file.views.B.selection = file.views.A.selection;
  assert.equal(validateTrackingFile(reaction, file), true);
  file.views.B.selection = { pathId: '', target: { kind: 'bond', from: 'Br', to: 'O' } };
  assert.equal(validateTrackingFile(reaction, file), false);
});

test('portable identify tasks require a visible marked atom in the reference capture', async () => {
  const { validateTrackingFile } = await trackingFiles();
  const reaction = await loadReaction('ch8-e2');
  const file = comparisonFile();
  file.task = { ...file.task, correct: 'A', mode: 'identify' };
  assert.equal(validateTrackingFile(reaction, file), false, 'a bond cannot be the answer to an atom question');
  file.views.A.selection = { pathId: '', target: { kind: 'atom', atomId: 'Ca' } };
  assert.equal(validateTrackingFile(reaction, file), true);
  file.views.A.selection = undefined;
  assert.equal(validateTrackingFile(reaction, file), false);
});
