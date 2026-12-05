export type InquiryId = 'alkyne' | 'neutralization';
export type InquiryStage = 'before' | 'after';
export type InquiryPhase = 'predict' | 'observe' | 'transfer' | 'done';

interface InquiryChoice {
  id: string;
  label: string;
}

interface InquiryPanel {
  formula: string;
  caption: string;
  clue?: string;
  evidence?: string;
}

interface InquiryCondition {
  name: string;
  detail: string;
  before: InquiryPanel;
  after: InquiryPanel;
  confirmed: { formula?: string; caption: string; evidence: string };
}

export interface ReactionInquiry {
  id: InquiryId;
  label: string;
  title: string;
  fixed: string;
  variable: string;
  visual: string;
  conditions: [InquiryCondition, InquiryCondition];
  prediction: string;
  answer: string;
  evidence: InquiryChoice[];
  correctEvidence: string;
  evidenceHint: string;
  conclusion: string;
  transfer: string;
  transferChoices: InquiryChoice[];
  transferAnswer: string;
  transferExplanation: string;
  transferHint: string;
  reference: string;
}

export const RELATION_CHOICES = [
  { id: 'same', label: '相同' },
  { id: 'different', label: '不同' },
];

const BUTYNE = { formula: 'CH₃–C≡C–CH₃', caption: '2-丁炔' };
const BUTENE = { formula: 'CH₃–CH=CH–CH₃', caption: '主要有机产物' };
const NEUTRALIZATION = { formula: 'H⁺(aq) + OH⁻(aq) → H₂O(l)', caption: '中和后的粒子' };
const NEUTRALIZATION_EVIDENCE = { caption: '净离子变化相同', evidence: 'H⁺ 与 OH⁻ 生成水' };

export const INQUIRIES: ReactionInquiry[] = [
  {
    id: 'alkyne', label: '炔烃还原', title: '同一种炔烃，两种还原结果？',
    fixed: '底物 2-丁炔', variable: '还原条件', visual: '结构',
    conditions: [
      {
        name: 'Lindlar 催化氢化', detail: 'H₂／Lindlar', before: BUTYNE,
        after: { ...BUTENE, clue: '两个甲基位于双键同侧' },
        confirmed: { formula: '(Z)-CH₃CH=CHCH₃', caption: 'Z-2-丁烯', evidence: '甲基同侧' },
      },
      {
        name: '金属钠／液氨还原', detail: 'Na／NH₃(l)', before: BUTYNE,
        after: { ...BUTENE, clue: '两个甲基分居双键两侧' },
        confirmed: { formula: '(E)-CH₃CH=CHCH₃', caption: 'E-2-丁烯', evidence: '甲基分居两侧' },
      },
    ],
    prediction: 'A、B 主要产物的空间结构会相同吗？', answer: 'different',
    evidence: [
      { id: 'substituents', label: '两个甲基与双键的相对位置' },
      { id: 'bond', label: '两个中央碳之间的键级' },
    ],
    correctEvidence: 'substituents',
    evidenceHint: '两组中央碳都形成双键。改为比较双键两端的两个甲基。',
    conclusion: 'Lindlar 催化氢化得到 Z-2-丁烯，两个甲基同侧。金属钠／液氨还原得到 E-2-丁烯，两个甲基分居两侧。',
    transfer: '底物换成 3-己炔。在 B 条件下，产物的两个乙基在双键同侧还是两侧？',
    transferChoices: [{ id: 'same', label: '同侧' }, { id: 'different', label: '两侧' }],
    transferAnswer: 'different',
    transferExplanation: '3-己炔在金属钠／液氨条件下得到 E-3-己烯，两个乙基分居双键两侧。',
    transferHint: '保留 B 的还原条件。比较取代基从甲基换成乙基后，双键两侧的排列是否改变。',
    reference: 'https://openstax.org/books/organic-chemistry/pages/9-5-reduction-of-alkynes',
  },
  {
    id: 'neutralization', label: '酸碱中和', title: '换一种酸，净变化会变吗？',
    fixed: '碱 NaOH(aq) · 等物质的量中和', variable: '酸的种类', visual: '粒子',
    conditions: [
      { name: '盐酸与氢氧化钠', detail: 'HCl(aq)', before: { formula: 'HCl(aq) + NaOH(aq)', caption: '反应物中的离子' }, after: NEUTRALIZATION, confirmed: NEUTRALIZATION_EVIDENCE },
      { name: '硝酸与氢氧化钠', detail: 'HNO₃(aq)', before: { formula: 'HNO₃(aq) + NaOH(aq)', caption: '反应物中的离子' }, after: NEUTRALIZATION, confirmed: NEUTRALIZATION_EVIDENCE },
    ],
    prediction: 'A、B 中真正发生变化的粒子会相同吗？', answer: 'same',
    evidence: [
      { id: 'reacting', label: '两组中都消耗的 H⁺ 和 OH⁻' },
      { id: 'spectators', label: '两组里保留的阴离子' },
    ],
    correctEvidence: 'reacting',
    evidenceHint: 'Cl⁻ 和 NO₃⁻ 在各组反应前后仍留在溶液中。比较实际发生变化的粒子。',
    conclusion: '盐酸和硝酸分别与 NaOH 反应，两组都由 H⁺ 与 OH⁻ 生成水。Cl⁻ 和 NO₃⁻ 都是旁观离子。',
    transfer: '把 NaOH 换成 KOH，强酸与强碱中和的净离子方程式会改变吗？',
    transferChoices: [{ id: 'same', label: '保持相同' }, { id: 'different', label: '发生改变' }],
    transferAnswer: 'same',
    transferExplanation: '换用 KOH 后，K⁺ 仍是旁观离子，净离子方程式依然是 H⁺(aq) + OH⁻(aq) → H₂O(l)。',
    transferHint: 'KOH 同样提供 OH⁻。比较 Na⁺ 换成 K⁺ 会影响哪一处。',
    reference: 'https://openstax.org/books/chemistry-2e/pages/4-2-classifying-chemical-reactions',
  },
];

export function getInquiryPanel(condition: InquiryCondition, stage: InquiryStage, phase: InquiryPhase): InquiryPanel {
  const panel = condition[stage];
  if (stage !== 'after' || (phase !== 'transfer' && phase !== 'done')) return panel;
  const { caption, evidence, formula = panel.formula } = condition.confirmed;
  return { caption, evidence, formula };
}

export interface InquiryProgress {
  phase: InquiryPhase;
  prediction: string | null;
  evidence: string | null;
  transfer: string | null;
  retry: boolean;
}

type InquiryAction = { type: 'choose'; choice: string } | { type: 'submit' };

export const INITIAL_INQUIRY_PROGRESS: InquiryProgress = {
  phase: 'predict', prediction: null, evidence: null, transfer: null, retry: false,
};

export function advanceInquiry(task: ReactionInquiry, progress: InquiryProgress, action: InquiryAction): InquiryProgress {
  const { phase, prediction, evidence, transfer } = progress;
  if (phase === 'done') return progress;

  if (action.type === 'choose') {
    const { choice } = action;
    if (phase === 'predict' && RELATION_CHOICES.some(item => item.id === choice)) return { ...progress, prediction: choice };
    if (phase === 'observe' && task.evidence.some(item => item.id === choice)) return { ...progress, evidence: choice, retry: false };
    if (phase === 'transfer' && task.transferChoices.some(item => item.id === choice)) return { ...progress, transfer: choice, retry: false };
    return progress;
  }

  if (phase === 'predict' && prediction) return { ...progress, phase: 'observe' };
  if (phase === 'observe' && evidence) return evidence === task.correctEvidence
    ? { ...progress, phase: 'transfer', retry: false }
    : { ...progress, retry: true };
  if (phase === 'transfer' && transfer) return transfer === task.transferAnswer
    ? { ...progress, phase: 'done', retry: false }
    : { ...progress, retry: true };
  return progress;
}
