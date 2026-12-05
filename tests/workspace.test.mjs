import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

const reactionModule = await vite.ssrLoadModule('/src/data/reactions/index.ts');

test('reaction loader exposes the default entry, deduplicates requests and rejects unknown IDs', async () => {
  assert.equal(reactionModule.DEFAULT_REACTION.id, 'ch8-sn2');
  const first = reactionModule.loadReaction('ch8-e2');
  assert.equal(first, reactionModule.loadReaction('ch8-e2'));
  const e2 = await first;
  assert.equal(e2.id, 'ch8-e2');
  assert.equal(await reactionModule.loadReaction('ch8-e2'), e2);
  await assert.rejects(reactionModule.loadReaction('__proto__'), /Unknown reaction/);
});

const [{ getTeachingSteps, getCurrentStepIndex }, { getReactionBounds, frameReaction }, { TEXTBOOK_CHAPTERS, BASIC_CURATED_IDS }, { interpolateReactionFrame }] = await Promise.all([
  vite.ssrLoadModule('/src/utils/teachingSteps.ts'),
  vite.ssrLoadModule('/src/components/viewer/cameraFraming.ts'),
  vite.ssrLoadModule('/src/data/catalog.ts'),
  vite.ssrLoadModule('/src/utils/interpolation.ts'),
]);
const REACTION_MAP = Object.fromEntries(await Promise.all(reactionModule.REACTION_IDS.map(async id => [
  id, await reactionModule.loadReaction(id),
])));

test('reaction challenges score the prediction and a different transfer question', async () => {
  const { getReactionChallenge, scoreChallenge } = await vite.ssrLoadModule('/src/data/reactionChallenges.ts');
  const alkyne = getReactionChallenge('alkyne');
  const e2 = getReactionChallenge('e2');
  assert.equal(getReactionChallenge('unknown'), undefined);
  assert.equal(scoreChallenge(alkyne.prediction, 'z')?.correct, true);
  assert.equal(scoreChallenge(alkyne.prediction, 'e')?.correct, false);
  assert.equal(scoreChallenge(alkyne.transfer, 'e')?.correct, true);
  assert.equal(scoreChallenge(e2.prediction, 'anti')?.correct, true);
  assert.equal(scoreChallenge(e2.transfer, 'rotate')?.correct, true);
  assert.equal(scoreChallenge(e2.transfer, 'absent'), undefined);
});

test('challenge evidence reaches the authored geometry and measurement', async () => {
  const { getReactionChallenge } = await vite.ssrLoadModule('/src/data/reactionChallenges.ts');
  const [cis, trans] = getReactionChallenge('alkyne').evidence;
  function orientation(evidence) {
    const reaction = REACTION_MAP[evidence.reactionId];
    const variant = reaction.variants.find(value => value.id === evidence.variantId);
    const frame = variant.keyframes.find(value => value.t === evidence.t);
    for (const atom of evidence.highlightAtoms) assert.ok(frame.positions[atom]);
    const [left, start, end, right] = ['C1', 'C2', 'C3', 'C4'].map(id => new Vector3(...frame.positions[id]));
    const axis = end.clone().sub(start).normalize();
    const projected = direction => direction.addScaledVector(axis, -direction.dot(axis));
    return projected(left.sub(start)).dot(projected(right.sub(end)));
  }
  assert.ok(orientation(cis) > 0, 'The methyl groups point to the same side');
  assert.ok(orientation(trans) < 0, 'The methyl groups point to opposite sides');
  const [angle] = getReactionChallenge('e2').evidence;
  const snapshot = interpolateReactionFrame(REACTION_MAP[angle.reactionId].keyframes, angle.t);
  assert.ok(angle.measurements);
  assert.ok(snapshot.measurements.some(item => item.valueText.includes('180')));
});

function pathsOf(reaction) {
  return reaction.variants ?? [{ keyframes: reaction.keyframes, atoms: reaction.atoms }];
}

test('every catalogued path has a distinct, authored observation for each frame', () => {
  const availableIds = TEXTBOOK_CHAPTERS.flatMap(chapter => chapter.items.filter(item => item.available).map(item => item.id));
  assert.deepEqual([...availableIds].sort(), Object.keys(REACTION_MAP).sort());
  assert.deepEqual([...BASIC_CURATED_IDS].sort(), Object.values(REACTION_MAP).filter(reaction => reaction.basicTeaching).map(reaction => reaction.id).sort());
  for (const reaction of Object.values(REACTION_MAP)) {
    for (const path of pathsOf(reaction)) {
      const steps = getTeachingSteps(path.keyframes);
      const label = [reaction.id, path.id].filter(Boolean).join('/');
      assert.equal(steps.length, path.keyframes.length, label);
      assert.equal(new Set(steps.map(step => step.cue)).size, steps.length, label);
      for (const step of steps) {
        assert.ok(step.frame.teaching?.title.trim(), label + ' missing title at ' + step.frame.t);
        assert.ok(step.frame.teaching?.cue.trim(), label + ' missing cue at ' + step.frame.t);
        assert.notEqual(step.cue, step.frame.description, label + ' repeats the long description');
      }
    }
  }
});

test('E2 is separately discoverable and demonstrates anti geometry and one concerted barrier', () => {
  const e2 = REACTION_MAP['ch8-e2'];
  assert.ok(e2, 'E2 is missing from the reaction registry');
  const item = TEXTBOOK_CHAPTERS.find(chapter => chapter.chapter === 8).items.find(entry => entry.id === e2.id);
  assert.ok(item?.available);
  const steps = getTeachingSteps(e2.keyframes);
  const transitions = steps.filter(step => step.kind === 'transition');
  assert.equal(transitions.length, 1);
  assert.equal(steps.some(step => step.kind === 'intermediate'), false);
  const [transition] = transitions;
  const states = e2.keyframes.map(frame => interpolateReactionFrame(e2.keyframes, frame.t));
  const start = states[0];
  const end = states.at(-1);
  const peak = states[transition.frameIndex];
  const torsion = state => state.measurements.find(measurement => measurement.type === 'dihedral');
  assert.equal(torsion(start)?.valueText, '60.0°');
  assert.equal(torsion(peak)?.valueText, '180.0°');
  assert.equal(peak.arrows.length, 3);
  assert.ok(peak.arrows.every(arrow => arrow.type === 'double'));
  assert.equal(peak.energy, Math.max(...states.map(state => state.energy)));
  const bond = (state, a, b) => state.bonds.find(entry => [entry.from, entry.to].includes(a) && [entry.from, entry.to].includes(b));
  assert.equal(bond(start, 'Ca', 'Br')?.style, 'solid');
  assert.equal(bond(peak, 'Ca', 'Br')?.style, 'dashed');
  assert.equal(bond(peak, 'Cb', 'Hb')?.style, 'dashed');
  assert.equal(bond(peak, 'O', 'Hb')?.style, 'dashed');
  assert.equal(bond(end, 'Ca', 'Br'), undefined);
  assert.equal(bond(end, 'Cb', 'Hb'), undefined);
  assert.equal(bond(end, 'O', 'Hb')?.style, 'solid');
  assert.equal(bond(end, 'Ca', 'Cb')?.order, 2);
  assert.equal(end.arrows.length, 0);
});

test('authored learning steps locate the corresponding curve point', () => {
  const reaction = REACTION_MAP['ch11-aldol-condensation'];
  const steps = getTeachingSteps(reaction.keyframes);
  assert.equal(steps.length, 7);
  assert.equal(getCurrentStepIndex(steps, 0.16), 1);
  assert.equal(getCurrentStepIndex(steps, 0.18), 2);
  assert.equal(steps[2].kind, 'intermediate');
  assert.equal(steps[3].kind, 'transition');
  assert.equal(steps[3].frame.t, 0.46);
});

test('the E2 lesson locates the anti-periplanar step and copies an assessment', async () => {
  const { createLessonPlan, formatLessonPlan, getLessonAnswer } = await vite.ssrLoadModule('/src/utils/lessonPlan.ts');
  const reaction = REACTION_MAP['ch8-e2'];
  const lesson = createLessonPlan(reaction, undefined, getTeachingSteps(reaction.keyframes));
  assert.equal(lesson.steps.length, 5);
  assert.equal(lesson.steps[1].frame.t, 0.24);
  assert.match(lesson.goals.join(' '), /180°/);
  assert.match(formatLessonPlan(lesson), /课堂检查/);
  const answer = getLessonAnswer(lesson, 1, 'mechanism');
  assert.match(answer.text, /反应物构象/);
  assert.equal(answer.step.frame.t, 0.24);
});

test('each conditional lesson follows its active reactant path', async () => {
  const { createLessonPlan, getLessonAnswer } = await vite.ssrLoadModule('/src/utils/lessonPlan.ts');
  const reaction = REACTION_MAP['ch4-peroxide-effect'];
  const [polar, radical] = reaction.variants;
  const first = createLessonPlan(reaction, polar, getTeachingSteps(polar.keyframes));
  const second = createLessonPlan(reaction, radical, getTeachingSteps(radical.keyframes));
  assert.notEqual(first.condition, second.condition);
  assert.notEqual(first.equation, second.equation);
  assert.match(getLessonAnswer(second, 0, 'compare').text, /自由基加成/);
  assert.doesNotMatch(getLessonAnswer(second, 0, 'compare').text, /质子转移/);
});

test('local classroom search answers from the selected lesson and signals unmatched questions', async () => {
  const { createLessonPlan, findLessonAnswer } = await vite.ssrLoadModule('/src/utils/lessonPlan.ts');
  const reaction = REACTION_MAP['ch8-e2'];
  const lesson = createLessonPlan(reaction, undefined, getTeachingSteps(reaction.keyframes));
  const angle = findLessonAnswer(lesson, 1, '当前的二面角是多少？');
  assert.match(angle.text, /180°/);
  assert.equal(angle.step.frame.t, 0.24);
  const transition = findLessonAnswer(lesson, 0, '哪一步能看到协同消去？');
  assert.equal(transition.step.frame.t, 0.52);
  assert.equal(findLessonAnswer(lesson, 1, '怎样写一个 Excel 函数？'), undefined);
});

test('custom classroom API resolves compatible URLs and sends the active lesson context', async () => {
  const { DEFAULT_LESSON_MODEL, resolveLessonEndpoint, buildLessonModelRequest } = await vite.ssrLoadModule('/src/utils/lessonModel.ts');
  assert.equal(DEFAULT_LESSON_MODEL, 'deepseek-flash');
  assert.equal(resolveLessonEndpoint('https://api.deepseek.com'), 'https://api.deepseek.com/chat/completions');
  assert.equal(resolveLessonEndpoint('https://models.example/v1/chat/completions'), 'https://models.example/v1/chat/completions');
  assert.throws(() => resolveLessonEndpoint('http://models.example/v1'), /HTTPS/);
  assert.throws(() => resolveLessonEndpoint('https://name:secret@models.example/v1'), /用户名/);
  const reaction = REACTION_MAP['ch8-e2'];
  const step = getTeachingSteps(reaction.keyframes)[1];
  const input = buildLessonModelRequest('https://api.deepseek.com/chat/completions', DEFAULT_LESSON_MODEL,
    '这个角度是多少？', { title: reaction.title, equation: reaction.equation, step }, []);
  assert.deepEqual(input.thinking, { type: 'disabled' });
  assert.match(input.messages.at(-1).content, /反应物构象/);
  assert.match(input.messages.at(-1).content, /180°/);
  const custom = buildLessonModelRequest('https://models.example/v1/chat/completions', 'custom', '问题',
    { title: reaction.title, equation: reaction.equation, step }, []);
  assert.equal(custom.thinking, undefined);
});

test('a balanced equation creates a transient scene with linked steps and preserves atoms', async () => {
  const { createLocalLesson, formatGeneratedLesson } = await vite.ssrLoadModule('/src/utils/lessonGeneration.ts');
  const input = { topic: 'CH4 + 2O2 -> CO2 + 2H2O', audience: '高中', minutes: 20 };
  const lesson = createLocalLesson(input);
  assert.equal(lesson.source, 'equation');
  assert.equal(lesson.equation, input.topic);
  assert.equal(lesson.scene.reaction.schematic, true);
  const frames = lesson.scene.reaction.keyframes;
  assert.deepEqual(lesson.activities.map(step => step.t), [0, 0.5, 1]);
  assert.equal(frames[1].bonds.some(bond => bond.style === 'dashed'), true);
  assert.deepEqual(frames.map(frame => Object.keys(frame.positions).length), [9, 9, 9]);
  assert.match(formatGeneratedLesson(lesson), /CH4 \+ 2O2/);
  assert.match(formatGeneratedLesson(lesson), /课堂检查/);
  const description = createLocalLesson({ ...input, topic: '比较乙醇和乙酸的官能团' });
  assert.equal(description.source, 'inquiry');
  assert.equal(description.equation, undefined);
});

test('schematic validation rejects unbalanced equations and mismatched structure hints', async () => {
  const { buildReactionSketch } = await vite.ssrLoadModule('/src/utils/reactionSketch.ts');
  assert.equal(buildReactionSketch('H2 + O2 -> H2O').reason, 'balance');
  assert.equal(buildReactionSketch('H⁺ → H').reason, 'balance');
  assert.equal(buildReactionSketch('C2H6O + O2 → C2H4O + H2O2').reason, 'structure');
  const equation = 'C2H6O + O2 → C2H4O + H2O2';
  assert.equal(buildReactionSketch(equation, { reactants: ['[CH3][OH]', ''], products: ['[CH3][CH]=O', ''] }).reason, 'structure');
  assert.equal(buildReactionSketch(equation, { reactants: ['[CH3][CH2][OH]', ''], products: ['[CH3][CH]=O', ''] }).reaction.schematic, true);
  assert.equal(buildReactionSketch('C2H6O + 3O2 → 2CO2 + 3H2O', { reactants: ['COC', ''] }).reaction.atoms.length, 15);
  assert.equal(buildReactionSketch('(CH3)2O + 3O2 → 2CO2 + 3H2O').reaction.atoms.length, 15);
  assert.equal(buildReactionSketch('[CH3][O][CH3] + 3O2 → 2CO2 + 3H2O', {
    reactants: ['[CH3][O][CH3]', '[O][O]'], products: ['O=C=O', '[OH2]'],
  }).reaction.atoms.length, 15);
  assert.equal(buildReactionSketch('[CH3)OCH3 + 3O2 → 2CO2 + 3H2O').reason, 'syntax');
  assert.equal(buildReactionSketch('H⁺ + OH⁻ → H₂O').reaction.atoms.length, 3);
  assert.equal(buildReactionSketch('100H2 + 50O2 → 100H2O').reason, 'size');
});

test('image reading uses a multimodal request and returns editable text or an uncertainty marker', async () => {
  const { buildEquationImageRequest, parseEquationImage } = await vite.ssrLoadModule('/src/utils/lessonImage.ts');
  const image = 'data:image/png;base64,AA==';
  const body = buildEquationImageRequest({ endpoint: 'https://api.deepseek.com/chat/completions', model: 'deepseek-flash' }, image);
  assert.equal(body.messages[1].content[1].image_url.url, image);
  assert.equal(parseEquationImage('{"transcription":"2H₂ + O₂ → 2H₂O","review":""}').transcription, '2H₂ + O₂ → 2H₂O');
  assert.equal(parseEquationImage(JSON.stringify({ transcription: '\\ce{H^+ + OH^{-} \\rightarrow H_2O}' })).transcription, 'H⁺ + OH⁻ → H₂O');
  assert.match(parseEquationImage('{"transcription":"Fe? → Fe","review":"核对下标"}').review, /下标/);
  assert.throws(() => parseEquationImage('{"transcription":""}'), /识别/);
});

test('a known reaction keeps its real steps and rejects invented links from model output', async () => {
  const { createLocalLesson, findLessonReference, parseModelLesson } = await vite.ssrLoadModule('/src/utils/lessonGeneration.ts');
  const input = { topic: '介绍 E2 的反式共平面', audience: '大学', minutes: 10 };
  const reference = await findLessonReference(input.topic, REACTION_MAP['ch8-sn2']);
  const formula = await findLessonReference('CH3CH2Br + OH- -> CH2=CH2 + H2O + Br-', REACTION_MAP['ch8-sn2']);
  assert.equal(formula.reaction.id, 'ch8-e2');
  const oxidation = await findLessonReference('2CH3CH2OH + O2 -> 2CH3CHO + 2H2O', REACTION_MAP['ch8-sn2']);
  assert.equal(oxidation.reaction.id, 'ch9-ethanol-oxidation');
  const lesson = createLocalLesson(input, reference);
  assert.equal(lesson.scene.reactionId, 'ch8-e2');
  assert.equal(lesson.activities[1].t, 0.24);
  const json = JSON.stringify({ title:'反应示例', equation:'A → B', goals:['辨认生成物'], opening:'复习', activities:[{ title:'观察', description:'对照 A 和 B', t: 0.5 }], checkpoint:{ question:'有什么变化？', answer:'组成变化。' }, scene: { reactionId:'ch8-e2' } });
  const modeled = parseModelLesson(json, { ...input, topic: 'A -> B' });
  assert.equal(modeled.equation, 'A -> B');
  assert.equal(modeled.scene, undefined);
  assert.equal(modeled.activities[0].t, undefined);
  assert.throws(() => parseModelLesson('{"title":"不完整"}', input), /格式/);
});

test('the equation lookup covers all authored reactions and variants without preloading their scenes', async () => {
  const { default: equations } = await vite.ssrLoadModule('/src/data/lessonEquations.json');
  const expected = Object.values(REACTION_MAP).flatMap(reaction => [
    { reactionId: reaction.id, equation: reaction.equation },
    ...(reaction.variants ?? []).flatMap(variant => variant.equation ? [
      { reactionId: reaction.id, variantId: variant.id, equation: variant.equation },
    ] : []),
  ]);
  assert.deepEqual(equations, expected, 'Update with node scripts/index-lesson-equations.mjs');
});

test('legacy reaction paths retain ordered steps and both endpoints', () => {
  for (const reaction of Object.values(REACTION_MAP)) {
    for (const path of pathsOf(reaction)) {
      const steps = getTeachingSteps(path.keyframes);
      assert.equal(steps[0].frame, path.keyframes[0], reaction.id);
      assert.equal(steps.at(-1).frame, path.keyframes.at(-1), reaction.id);
      steps.forEach((step, index) => {
        assert.equal(getCurrentStepIndex(steps, step.frame.t), index, reaction.id);
      });
    }
  }
});

test('all reaction paths fit portrait and landscape viewports with overlays enabled', () => {
  for (const reaction of Object.values(REACTION_MAP)) {
    for (const path of pathsOf(reaction)) {
      const bounds = getReactionBounds(path.keyframes, path.atoms ?? reaction.atoms, true, true);
      assert.equal(bounds.isEmpty(), false, reaction.id);
      for (const [width, height] of [[308, 660], [372, 320], [505, 218]]) {
        const camera = new PerspectiveCamera(42, width / height, 0.1, 1_000);
        const target = new Vector3();
        camera.position.set(0, 1.6, 8);
        frameReaction(camera, target, bounds, width, height);
        camera.updateMatrixWorld();
        for (const x of [bounds.min.x, bounds.max.x]) {
          for (const y of [bounds.min.y, bounds.max.y]) {
            for (const z of [bounds.min.z, bounds.max.z]) {
              const projected = new Vector3(x, y, z).project(camera);
              assert.ok(Math.abs(projected.x) <= 0.912 && Math.abs(projected.y) <= 0.802, reaction.id);
            }
          }
        }
      }
    }
  }
});

test('inquiry records the original prediction and only completes after valid evidence and transfer', async () => {
  const { INQUIRIES, INITIAL_INQUIRY_PROGRESS, advanceInquiry } = await vite.ssrLoadModule('/src/data/reactionInquiries.ts');
  for (const task of INQUIRIES) {
    const original = task.answer === 'same' ? 'different' : 'same';
    const wrongEvidence = task.evidence.find(item => item.id !== task.correctEvidence).id;
    const wrongTransfer = task.transferChoices.find(item => item.id !== task.transferAnswer).id;
    let state = INITIAL_INQUIRY_PROGRESS;
    const choose = choice => { state = advanceInquiry(task, state, { type: 'choose', choice }); };
    const submit = () => { state = advanceInquiry(task, state, { type: 'submit' }); };
    submit();
    assert.equal(state.phase, 'predict');
    choose(wrongEvidence);
    assert.equal(state.prediction, null);
    choose(original);
    submit();
    assert.equal(state.phase, 'observe');
    choose(wrongEvidence);
    submit();
    assert.equal(state.phase, 'observe');
    assert.equal(state.retry, true);
    choose(task.correctEvidence);
    submit();
    assert.equal(state.phase, 'transfer');
    choose(wrongTransfer);
    submit();
    assert.equal(state.phase, 'transfer');
    assert.equal(state.retry, true);
    choose(task.transferAnswer);
    submit();
    assert.equal(state.phase, 'done');
    assert.equal(state.prediction, original);
    assert.equal(state.evidence, task.correctEvidence);
    assert.equal(state.transfer, task.transferAnswer);
  }
});

test('inquiry reserves product names and evidence annotations for confirmed observations', async () => {
  const { INQUIRIES, getInquiryPanel } = await vite.ssrLoadModule('/src/data/reactionInquiries.ts');
  const [alkyne, neutralization] = INQUIRIES;
  const [lindlar, liquidAmmonia] = alkyne.conditions;
  const firstLook = getInquiryPanel(lindlar, 'after', 'observe');
  assert.equal(firstLook.caption, '主要有机产物');
  assert.equal(firstLook.formula, 'CH₃–CH=CH–CH₃');
  assert.equal(firstLook.evidence, undefined);
  assert.match(firstLook.clue, /双键同侧/);
  assert.equal(getInquiryPanel(lindlar, 'after', 'transfer').evidence, '甲基同侧');
  assert.equal(getInquiryPanel(liquidAmmonia, 'after', 'done').caption, 'E-2-丁烯');
  assert.equal(getInquiryPanel(lindlar, 'before', 'done').evidence, undefined);
  assert.equal(getInquiryPanel(neutralization.conditions[0], 'after', 'done').evidence,
    getInquiryPanel(neutralization.conditions[1], 'after', 'done').evidence);
});

test('recording uses the current equation and step across authored and generated reaction paths', async () => {
  const { getRecordingNotes } = await vite.ssrLoadModule('/src/utils/recordingNotes.ts');
  const { createLocalLesson } = await vite.ssrLoadModule('/src/utils/lessonGeneration.ts');
  for (const reaction of Object.values(REACTION_MAP)) {
    for (const variant of reaction.variants ?? [undefined]) {
      const steps = getTeachingSteps(variant?.keyframes ?? reaction.keyframes);
      const notes = getRecordingNotes(reaction, variant, steps[0]);
      assert.equal(notes.equation, variant?.equation ?? reaction.equation);
      assert.equal(notes.cue, steps[0].cue);
      assert.equal(notes.condition, variant?.conditionLabel);
    }
  }
  const draft = createLocalLesson({ topic: 'CH4 + 2O2 -> CO2 + 2H2O', audience: '高中', minutes: 10 });
  const scene = draft.scene.reaction;
  const step = getTeachingSteps(scene.keyframes)[1];
  assert.equal(getRecordingNotes(scene, undefined, step, draft).activity?.t, step.frame.t);
  assert.equal(getRecordingNotes(REACTION_MAP['ch8-e2'], undefined, undefined, draft).activity, undefined);
  const alkyne = REACTION_MAP['ch5-alkyne-reduction'];
  const [source, other] = alkyne.variants;
  const reference = createLocalLesson(draft.input, { reaction: alkyne, variant: source });
  assert.equal(getRecordingNotes(alkyne, other, getTeachingSteps(other.keyframes)[0], reference).activity, undefined);
  const sourceStep = getTeachingSteps(source.keyframes)[0];
  const customActivity = { title: '组织讨论', description: '请学生说出自己的预测。', t: sourceStep.frame.t };
  const recording = getRecordingNotes(alkyne, source, sourceStep, { ...reference, activities: [customActivity] });
  assert.equal(recording.cue, sourceStep.cue);
  assert.equal(recording.activity, customActivity);
});

test('alkyne inquiry uses the authored endpoints and isolates the same carbon skeleton in both paths', async () => {
  const { buildAlkyneStructures, projectInquiryPoint } = await vite.ssrLoadModule('/src/components/inquiry/alkyneStructures.ts');
  const frames = buildAlkyneStructures(REACTION_MAP['ch5-alkyne-reduction']);
  assert.equal(frames.length, 2);
  const centralOrder = structure => structure.bonds.find(bond => bond.from === 'C2' && bond.to === 'C3').order;
  for (const { before, after } of frames) {
    assert.equal(centralOrder(before), 3);
    assert.equal(centralOrder(after), 2);
    assert.equal(before.atoms.length, 10);
    assert.equal(after.atoms.length, 12);
    assert.ok(after.atoms.every(atom => atom.element === 'C' || atom.element === 'H'));
  }
  const [lindlar, sodium] = frames.map(path => path.after);
  assert.ok(lindlar.positions.C1[1] * lindlar.positions.C4[1] > 0);
  assert.ok(sodium.positions.C1[1] * sodium.positions.C4[1] < 0);
  assert.notDeepEqual(projectInquiryPoint(lindlar.positions.C1, 0), projectInquiryPoint(lindlar.positions.C1, 45));
});
