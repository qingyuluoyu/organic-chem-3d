import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());
const { loadReaction } = await vite.ssrLoadModule('/src/data/reactions/index.ts');

test('an observation task resolves two different teaching frames of the same path', async () => {
  const { getTaskPaths, resolveReactionTask } = await vite.ssrLoadModule('/src/utils/reactionTask.ts');
  const reaction = await loadReaction('ch8-e2');
  const [path] = getTaskPaths(reaction);
  const draft = {
    kind: 'observation', question: ' 哪一步最适合读出反式共平面的角度？ ', correct: 'B',
    a: { pathId: path.id, frameIndex: path.steps[0].frameIndex },
    b: { pathId: path.id, frameIndex: path.steps[1].frameIndex },
    transferQuestion: '', transferAnswer: '',
  };
  const task = resolveReactionTask(reaction, draft);
  assert.equal(task.question, draft.question.trim());
  assert.equal(task.choices.B.t, 0.24);
  assert.equal(task.correct, 'B');
  assert.match(task.choices.B.cue, /180°/);
  assert.equal(resolveReactionTask(reaction, { ...draft, b: draft.a }), null);
  assert.equal(resolveReactionTask(reaction, { ...draft, b: { ...draft.b, frameIndex: 999 } }), null);
});

test('a comparison task resolves two existing branches and requires both parts of any transfer question', async () => {
  const { getTaskPaths, resolveReactionTask } = await vite.ssrLoadModule('/src/utils/reactionTask.ts');
  const reaction = await loadReaction('ch4-peroxide-effect');
  const [left, right] = getTaskPaths(reaction);
  const draft = {
    kind: 'comparison', question: '哪条路径的加成位置支持你的解释？', correct: 'A',
    a: { pathId: left.id, frameIndex: left.steps.at(-1).frameIndex },
    b: { pathId: right.id, frameIndex: right.steps.at(-1).frameIndex },
    transferQuestion: '写下用来辨认产物的一条证据。', transferAnswer: '比较溴原子的连接位置。',
  };
  const task = resolveReactionTask(reaction, draft);
  assert.equal(task.choices.A.t, 1);
  assert.equal(task.choices.B.pathId, right.id);
  assert.equal(resolveReactionTask(reaction, { ...draft, kind: 'observation' }), null);
  assert.equal(resolveReactionTask(reaction, { ...draft, transferAnswer: '' }), null);
  assert.equal(resolveReactionTask(reaction, { ...draft, a: { ...draft.a, pathId: '__proto__' } }), null);
});
