import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false } });
after(() => vite.close());

const [
  generation, { buildReactionSketch }, image, { LessonGenerator }, { DEFAULT_REACTION },
] = await Promise.all([
  vite.ssrLoadModule('/src/utils/lessonGeneration.ts'),
  vite.ssrLoadModule('/src/utils/reactionSketch.ts'),
  vite.ssrLoadModule('/src/utils/lessonImage.ts'),
  vite.ssrLoadModule('/src/components/lesson/LessonGenerator.tsx'),
  vite.ssrLoadModule('/src/data/reactions/index.ts'),
]);

test('preflight checks coefficients, polyatomic groups, ionic charges and conditions locally', () => {
  const { inspectLessonInput } = generation;
  const balanced = { status: 'balanced' };
  assert.deepEqual(inspectLessonInput('2H₂ + O₂ → 2H₂O'), balanced);
  assert.deepEqual(inspectLessonInput('Fe^3+ + 3OH^- → Fe(OH)3'), balanced);
  assert.deepEqual(inspectLessonInput('H⁺(aq) + OH⁻(aq) → H₂O(l)'), balanced);
  assert.deepEqual(inspectLessonInput('CH≡CH + 2H₂ → CH₃CH₃'), balanced);
  assert.deepEqual(inspectLessonInput('授课示例\n(CH₃)₂O + 3O₂ --(加热)--> 2CO₂ + 3H₂O'), balanced);
  assert.deepEqual(inspectLessonInput('H₂ + O₂ → H₂O'), { status: 'mismatch', atoms: false, charge: true });
  assert.deepEqual(inspectLessonInput('H⁺ → H'), { status: 'mismatch', atoms: true, charge: false });
  assert.deepEqual(inspectLessonInput('2H⁺ → H'), { status: 'mismatch', atoms: false, charge: false });
});

test('preflight requests review when the formula is absent, ambiguous or uncertain', () => {
  const { inspectLessonInput } = generation;
  assert.deepEqual(inspectLessonInput('  '), { status: 'empty' });
  assert.deepEqual(inspectLessonInput('演示乙烯加氢'), { status: 'review', reason: 'no-equation' });
  assert.deepEqual(inspectLessonInput('H? + OH⁻ → H₂O'), { status: 'review', reason: 'syntax' });
  assert.deepEqual(inspectLessonInput('Fe3+ + 3OH⁻ → Fe(OH)3'), { status: 'review', reason: 'syntax' });
  assert.deepEqual(inspectLessonInput('H₂O + → H₂O'), { status: 'review', reason: 'syntax' });
  assert.deepEqual(inspectLessonInput('H₂ + O₂ → H₂O₂\n\nH⁺ + OH⁻ → H₂O'), { status: 'review', reason: 'multiple' });
});

test('conservation accepts equations above scene size limits and counts large coefficients exactly', () => {
  const { inspectLessonInput } = generation;
  const large = '100H₂ + 50O₂ → 100H₂O';
  assert.deepEqual(inspectLessonInput(large), { status: 'balanced' });
  assert.equal(buildReactionSketch(large).reason, 'size');
  assert.deepEqual(inspectLessonInput('9007199254740991H₂ + H → 9007199254740991H₂'), {
    status: 'mismatch', atoms: false, charge: true,
  });
});

test('image stages only report identification after a successful transcription', () => {
  const { getLessonImageStage } = image;
  const preview = { hasImage: true, canRead: true, identified: false, failed: false };
  assert.equal(getLessonImageStage({ ...preview, hasImage: false }), undefined);
  assert.equal(getLessonImageStage({ ...preview, hasImage: false, work: 'loading' }), 'opening');
  assert.equal(getLessonImageStage({ ...preview, canRead: false }), 'manual');
  assert.equal(getLessonImageStage(preview), 'waiting');
  assert.equal(getLessonImageStage({ ...preview, identified: true, work: 'reading' }), 'reading');
  assert.equal(getLessonImageStage({ ...preview, failed: true }), 'manual');
  assert.equal(getLessonImageStage({ ...preview, identified: true }), 'identified');
});

function renderDraft(topic) {
  const result = generation.createLocalLesson({ topic, audience: '高中', minutes: 10 });
  const render = renderToStaticMarkup(React.createElement(LessonGenerator, {
    reaction: DEFAULT_REACTION,
    visible: true,
    api: null,
    result,
    onApiChange() {},
    onGenerate() {},
    onOpenScene() {},
    onPresentScene() {},
  }));
  return { result, render };
}

test('draft reports when a teaching scene is ready', () => {
  const { result, render } = renderDraft('2H₂ + O₂ → 2H₂O');
  assert.ok(result.scene?.reaction?.schematic);
  assert.match(render, /原子数与净电荷守恒/);
  assert.match(render, /3D 示意已就绪/);
  assert.match(render, /打开 3D 示意/);
});

test('formatted notation recognised by preflight generates from the same equation', () => {
  const topic = '\\ce{C_2H_2 + 2H_2 \\to C_2H_6}';
  assert.deepEqual(generation.inspectLessonInput(topic), { status: 'balanced' });
  const result = generation.createLocalLesson({ topic, audience: '高中', minutes: 10 });
  assert.equal(result.input.topic, topic);
  assert.equal(result.equation, 'C₂H₂ + 2H₂ → C₂H₆');
  assert.ok(result.scene?.reaction?.schematic);
});

test('an unbalanced formula still shows a textual draft and a correction path', () => {
  const { result, render } = renderDraft('H₂ + O₂ → H₂O');
  assert.equal(result.source, 'equation');
  assert.equal(result.scene, undefined);
  assert.match(render, /原子数不守恒/);
  assert.match(render, /3D 暂不可用/);
  assert.match(render, /核对系数和电荷后重新生成/);
  assert.match(render, /修改输入/);
  assert.match(render, /教学过程/);
  assert.match(render, /<button[^>]*type="submit">(.*?)生成教案/);
});

test('a description without a formula still shows an inquiry draft', () => {
  const { result, render } = renderDraft('比较乙醇和乙酸的官能团');
  assert.equal(result.source, 'inquiry');
  assert.equal(result.scene, undefined);
  assert.match(render, /未识别到反应式/);
  assert.match(render, /3D 暂不可用/);
});

test('the workbench equation screen offers photo recognition and generation from the editable equation', async () => {
  const { default: Workbench } = await vite.ssrLoadModule('/src/components/workbench/ChemistryWorkbench.tsx');
  const render = renderToStaticMarkup(React.createElement(Workbench, {
    section: 'equation',
    contextEquation: '2H₂ + O₂ → 2H₂O',
    contextCanOpenStructure: true,
    api: null,
    onApiChange() {},
    onDocumentChange() {},
    onNavigate() {},
    onClose() {},
  }));
  assert.match(render, /上传反应式参考图/);
  assert.match(render, /上传反应图片/);
  assert.match(render, /生成教案/);
  assert.match(render, /自定义 API/);
});

test('local lesson respects confirmed SMILES when building interactive endpoints', () => {
  const input = { topic: 'C₃H₆O + H₂ → C₃H₈O', audience: '高中', minutes: 10 };
  assert.equal(generation.createLocalLesson(input).scene, undefined);
  const result = generation.createLocalLesson(input, undefined, {
    structures: { reactants: ['CC(=O)C', ''], products: ['CC(O)C'] }, endpointsOnly: true,
  });
  assert.equal(result.scene?.reaction?.schematic, true);
  assert.deepEqual(result.activities.map(activity => activity.t), [0, 1]);
  assert.match(result.notes.join(' '), /手动补充的结构/);
  assert.doesNotMatch(result.sceneMessage, /模型推定/);
});


test('workbench reference matching preserves a corrected catalyst and reversible arrow', async () => {
  const options = { preserveEquationConditions: true };
  const withCatalyst = await generation.findLessonReference('C6H6 + Br2 --(FeBr3)--> C6H5Br + HBr', DEFAULT_REACTION, undefined, options);
  assert.equal(withCatalyst?.reaction.id, 'ch6-eas-benzene');
  assert.equal(await generation.findLessonReference('C₆H₆ + Br₂ --(不使用催化剂)--> C₆H₅Br + HBr', DEFAULT_REACTION, undefined, options), undefined);
  const forward = await generation.findLessonReference('CH3CH2Br + OH^- -> CH2=CH2 + H2O + Br^-', DEFAULT_REACTION, undefined, options);
  assert.equal(forward?.reaction.id, 'ch8-e2');
  assert.equal(await generation.findLessonReference('CH₃CH₂Br + OH⁻ ⇌ CH₂=CH₂ + H₂O + Br⁻', DEFAULT_REACTION, undefined, options), undefined);
});
