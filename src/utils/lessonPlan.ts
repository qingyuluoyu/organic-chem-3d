import type { ReactionData, ReactionVariant } from '../types/reaction';
import type { TeachingStep } from './teachingSteps';

const CLASSROOM_CASES: Record<string, { goals: string[]; opening: string; checkpoint: string; answer: string }> = {
  'ch8-e2': {
    goals: ['在分子上标出 Cα、Cβ 和 β-H。', '用 180° 二面角和三条电子箭头解释协同消去。'],
    opening: '先暂停模型。请学生指出 Br 连在哪个碳上，再预测哪一颗氢会被碱夺走。',
    checkpoint: '把模型停在第 2 步和第 3 步。如何用它们说明反式共平面是反应物构象，而协同断键只对应一个过渡态？',
    answer: '第 2 步 β-H 和 Br 的二面角为 180°，此时两根键仍完整。第 3 步显示夺氢、C=C 成键与溴离去同时进行，能量图只标出一个过渡态。',
  },
  'ch8-sn2': {
    goals: ['根据 C–Br 键辨认亲核进攻的方向。', '用中央碳周围 C–H 键的运动描述背面取代。'],
    opening: '把反应暂停在起点。请学生先预测氢氧根应从 C–Br 键的哪一侧靠近。',
    checkpoint: '哪一步可以同时观察 O···C 和 C···Br？这两条虚线分别表示什么？',
    answer: '第 3 步是单个协同过渡态。O···C 表示新键正在形成，C···Br 表示原键正在断裂。',
  },
};

export function createLessonPlan(reaction: ReactionData, variant: ReactionVariant | undefined, steps: TeachingStep[]) {
  const sample = CLASSROOM_CASES[reaction.id];
  const focus = steps.find(step => step.kind === 'transition') ?? steps[Math.floor(steps.length / 2)];
  return {
    title: reaction.title,
    condition: variant?.conditionLabel,
    equation: variant?.equation ?? reaction.equation,
    steps,
    walkthroughMinutes: Math.max(4, steps.length),
    goals: sample?.goals ?? ['在模型里辨认起始与最终的结构。', '选一个关键步骤，用结构变化或模型读数说明观察依据。'],
    opening: sample?.opening ?? '先展示起始模型，请学生指出接下来要追踪的原子、键或构象。',
    checkpoint: sample?.checkpoint ?? '在关键步骤停住，描述一项变化，并指出模型里哪里可以看到它。',
    answer: sample?.answer ?? focus?.cue ?? '',
    checkpointT: focus?.frame.t ?? 0,
  };
}

type LessonPlan = ReturnType<typeof createLessonPlan>;

export const LESSON_QUESTIONS = [
  { id: 'observe', label: '这一帧看什么？' },
  { id: 'mechanism', label: '为什么停在这里？' },
  { id: 'compare', label: '相邻步骤怎样比较？' },
] as const;

export function getLessonAnswer(lesson: LessonPlan, stepIndex: number, question: (typeof LESSON_QUESTIONS)[number]['id']) {
  const step = lesson.steps[stepIndex];
  if (!step) return;
  if (question === 'compare') {
    const adjacent = lesson.steps[stepIndex + 1] ?? lesson.steps[stepIndex - 1];
    if (adjacent) return {
      step: adjacent,
      text: `当前「${step.title}」：${step.cue}\n对照「${adjacent.title}」：${adjacent.cue}`,
    };
  }
  return { step, text: question === 'mechanism' ? step.frame.description : step.cue };
}

const SEARCH_TOPICS = /二面角|键角|键长|过渡态|中间体|反式共平面|背面进攻|构型翻转|脱质子|电子箭头|电子转移|β[-‐–]?h|成键|断键|试剂|产物|能量|碳正离子|自由基|异裂|[a-z]+=[a-z]+|\d+°/gi;

function searchText(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
}

export function findLessonAnswer(lesson: LessonPlan, stepIndex: number, question: string) {
  const query = searchText(question);
  if (query.length < 2) return;

  const ordinal = question.normalize('NFKC').match(/第\s*(\d+)\s*步/);
  if (ordinal) return getLessonAnswer(lesson, Number(ordinal[1]) - 1, 'mechanism');

  const ordered = [...lesson.steps];
  const active = ordered.splice(stepIndex, 1)[0];
  if (active) ordered.unshift(active);
  const named = ordered.find(step => {
    const title = searchText(step.title);
    return title.length > 1 && query.includes(title);
  });
  if (named) return { step: named, text: named.frame.description };

  const terms = (question.normalize('NFKC').match(SEARCH_TOPICS) ?? []).map(searchText);
  let best = 0;
  let match: TeachingStep | undefined;
  for (const step of ordered) {
    const text = searchText([step.title, step.frame.stageName, step.cue, step.frame.description].join(' '));
    const score = text.includes(query) ? terms.length + 1 : terms.filter(term => text.includes(term)).length;
    if (score > best) {
      best = score;
      match = step;
    }
  }
  if (match) return { step: match, text: match.frame.description };
  if (/^这一步看什么|^当前步骤看什么|^为什么停在这里/.test(query)) {
    return getLessonAnswer(lesson, stepIndex, query.startsWith('为什么') ? 'mechanism' : 'observe');
  }
}

export function formatLessonPlan(lesson: LessonPlan) {
  return [
    '# ' + lesson.title + ' · 课堂教案',
    lesson.condition, lesson.equation,
    '## 教学目标', ...lesson.goals.map(goal => '- ' + goal),
    '## 课堂导入（2 分钟）', lesson.opening,
    `## 分步观察（${lesson.walkthroughMinutes} 分钟）`,
    ...lesson.steps.map((step, index) => `${index + 1}. ${step.title}｜${step.cue}`),
    '## 课堂检查（2 分钟）', lesson.checkpoint, lesson.answer,
  ].filter(Boolean).join('\n');
}
