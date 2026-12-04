export type ChallengeId = 'alkyne' | 'e2';

export interface ChallengeQuestion {
  context: string;
  formula?: string;
  prompt: string;
  choices: { id: string; label: string }[];
  answer: string;
  explanation: string;
}

export interface ChallengeEvidence {
  id: string;
  label: string;
  reactionId: string;
  variantId?: string;
  t: number;
  observation: string;
  highlightAtoms: string[];
  measurements?: boolean;
}

interface ReactionChallenge {
  id: ChallengeId;
  title: string;
  prediction: ChallengeQuestion;
  evidence: ChallengeEvidence[];
  transfer: ChallengeQuestion;
  reference: string;
}

const alkeneChoices = [
  { id: 'z', label: '顺式（Z）' },
  { id: 'e', label: '反式（E）' },
];

export const REACTION_CHALLENGES: ReactionChallenge[] = [
  {
    id: 'alkyne',
    title: '2-丁炔的还原',
    prediction: {
      context: '2-丁炔 · Lindlar 催化氢化',
      formula: 'CH₃–C≡C–CH₃',
      prompt: '主要产物中，两个甲基怎样排列？',
      choices: alkeneChoices,
      answer: 'z',
      explanation: '这条路径中两个氢从同侧加入，产物的两个甲基位于双键同侧，得到顺-2-丁烯（Z）。',
    },
    evidence: [
      {
        id: 'cis', label: 'Lindlar 路径', reactionId: 'ch5-alkyne-reduction', variantId: 'lindlar-syn', t: 1,
        observation: '两个蓝色高亮碳标出甲基的位置。它们在双键的同一侧。',
        highlightAtoms: ['C1', 'C4'],
      },
      {
        id: 'trans', label: '液氨还原路径', reactionId: 'ch5-alkyne-reduction', variantId: 'sodium-nh3-anti', t: 1,
        observation: '换到金属钠液氨还原，两个高亮甲基分居双键两侧，形成反式产物。',
        highlightAtoms: ['C1', 'C4'],
      },
    ],
    transfer: {
      context: '换一个底物 · 3-己炔',
      formula: 'CH₃CH₂–C≡C–CH₂CH₃',
      prompt: '换成金属钠液氨还原，主要得到哪种 3-己烯？',
      choices: alkeneChoices,
      answer: 'e',
      explanation: '这种还原条件倾向得到反式烯烃。3-己烯的两个乙基位于双键两侧，对应 E 构型。',
    },
    reference: 'https://openstax.org/books/organic-chemistry/pages/9-5-reduction-of-alkynes',
  },
  {
    id: 'e2',
    title: 'E2 的反应构象',
    prediction: {
      context: '溴乙烷 · E2 消去',
      formula: 'CH₃–CH₂–Br',
      prompt: 'β-H 与 Br 的哪一种相对构象更有利于协同消去？',
      choices: [
        { id: 'anti', label: '反式共平面 · 约 180°' },
        { id: 'syn', label: '顺式共平面 · 约 0°' },
      ],
      answer: 'anti',
      explanation: '在本例中，反式共平面构象更有利于相邻的 C–H 和 C–Br 键协同断裂，并形成 C=C。',
    },
    evidence: [
      {
        id: 'angle', label: '观察二面角', reactionId: 'ch8-e2', t: 0.24,
        observation: '读取 β-H–Cβ–Cα–Br 的二面角。约 180° 时，β-H 与 Br 分居碳碳轴两侧。',
        highlightAtoms: ['Hb', 'Br'],
        measurements: true,
      },
      {
        id: 'elimination', label: '观察协同消去', reactionId: 'ch8-e2', t: 0.52,
        observation: '沿电子箭头追踪夺氢、C=C 开始形成与 Br 离去。',
        highlightAtoms: ['Hb', 'Br'],
      },
    ],
    transfer: {
      context: '换一个底物 · 2-溴丁烷',
      prompt: '选定的 β-H 与 Br 的二面角约为 60°，要走反式共平面路径，先怎样调整？',
      choices: [
        { id: 'leave', label: '保持 60°，先让 Br 离去' },
        { id: 'rotate', label: '绕相邻碳的单键转到约 180°' },
      ],
      answer: 'rotate',
      explanation: '先通过单键旋转获得反式共平面构象。在 E2 路径里，夺氢与离去基团脱离发生于同一反应步骤。',
    },
    reference: 'https://openstax.org/books/organic-chemistry/pages/11-8-the-e2-reaction-and-the-deuterium-isotope-effect',
  },
];

export function getReactionChallenge(id: string | null) {
  return REACTION_CHALLENGES.find(challenge => challenge.id === id);
}

export function scoreChallenge(question: ChallengeQuestion, choiceId: string | null) {
  const choice = question.choices.find(item => item.id === choiceId);
  if (!choice) return;
  return { correct: choice.id === question.answer, explanation: question.explanation };
}
