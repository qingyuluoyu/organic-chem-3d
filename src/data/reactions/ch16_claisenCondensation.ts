import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第16章 16.2节：Claisen 酯缩合反应 — 乙酸甲酯自身缩合与去质子化平衡驱动机理
 * 2 CH3COOCH3 --(CH3ONa)--> [CH3COCHCOOCH3]⁻ Na⁺ + 2 CH3OH --(H3O⁺)--> CH3COCH2COOCH3
 *
 * 采用紧凑的乙酸甲酯模型（避免冗余乙基遮挡反应中心，全程精确守恒 21 个原子）：
 * - #1 乙酸甲酯烯醇负离子 (HOMO) 对准第二分子乙酸甲酯羰基碳 (π*)
 * - #2 亲核加成形成 sp³ 四面体烷氧负离子中间体（新 C—C 键建立）
 * - #3 消除 CH₃O⁻ 生成中性乙酰乙酸甲酯（此步之前均为热力学不利的可逆平衡）
 * - #4 推动平衡的关键步：离去的 CH₃O⁻ 进攻双重羰基活化的高酸性 α-氢 (pKa ≈ 11)
 * - #5 不可逆生成共振高度稳定的共轭烯醇负离子与甲醇（解释为何底物酯必须含至少两个 α-H）
 */

type Vec3 = [number, number, number];

function methylH(mPos: Vec3, parentPos: Vec3, prefix: string): Record<string, Vec3> {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const len = Math.hypot(ux, uy, uz) || 1;
  ux /= len;
  uy /= len;
  uz /= len;

  let e1x = 0;
  let e1y = 1;
  let e1z = 0;
  if (Math.abs(uy) > 0.9) {
    e1x = 1;
    e1y = 0;
  }
  const dot = e1x * ux + e1y * uy + e1z * uz;
  e1x -= dot * ux;
  e1y -= dot * uy;
  e1z -= dot * uz;
  const l1 = Math.hypot(e1x, e1y, e1z) || 1;
  e1x /= l1;
  e1y /= l1;
  e1z /= l1;

  const e2x = uy * e1z - uz * e1y;
  const e2y = uz * e1x - ux * e1z;
  const e2z = ux * e1y - uy * e1x;

  const dA = 0.35;
  const rP = 0.99;
  const pt = (a: number): Vec3 => [
    mPos[0] + ux * dA + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rP,
    mPos[1] + uy * dA + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rP,
    mPos[2] + uz * dA + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rP,
  ];

  return {
    [`${prefix}a`]: pt(0),
    [`${prefix}b`]: pt((2 * Math.PI) / 3),
    [`${prefix}c`]: pt((4 * Math.PI) / 3),
  };
}

const STATIC_BONDS = [
  // 亲核组分不变单键
  { from: 'C_nuc', to: 'H_n2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'O_m1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_m1', to: 'C_m1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_m1', to: 'H_1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_m1', to: 'H_1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_m1', to: 'H_1c', order: 1 as const, style: 'solid' as const, opacity: 1 },

  // 受体组分不变单键
  { from: 'C_el', to: 'C_ac', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_ac', to: 'H_aa', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_ac', to: 'H_ab', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_ac', to: 'H_ac', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_lv', to: 'C_lv', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_lv', to: 'H_la', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_lv', to: 'H_lb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_lv', to: 'H_lc', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  // 亲核组分：乙酸甲酯烯醇负离子 [CH2=C(O⁻)OCH3]
  { id: 'C_nuc', element: 'C', label: 'Cα(亲核)' },
  { id: 'H_n1', element: 'H', label: '活泼α-H' },
  { id: 'H_n2', element: 'H', radius: 0.22 },
  { id: 'C_e1', element: 'C', label: '酯C' },
  { id: 'O_e1', element: 'O' },
  { id: 'O_m1', element: 'O' },
  { id: 'C_m1', element: 'C' },
  { id: 'H_1a', element: 'H', radius: 0.2 },
  { id: 'H_1b', element: 'H', radius: 0.2 },
  { id: 'H_1c', element: 'H', radius: 0.2 },

  // 亲电受体：第二分子乙酸甲酯 CH3COOCH3
  { id: 'C_el', element: 'C', label: '羰基C' },
  { id: 'O_el', element: 'O', label: 'O(酮)' },
  { id: 'C_ac', element: 'C' },
  { id: 'H_aa', element: 'H', radius: 0.2 },
  { id: 'H_ab', element: 'H', radius: 0.2 },
  { id: 'H_ac', element: 'H', radius: 0.2 },
  { id: 'O_lv', element: 'O', label: 'CH₃O⁻' },
  { id: 'C_lv', element: 'C' },
  { id: 'H_la', element: 'H', radius: 0.2 },
  { id: 'H_lb', element: 'H', radius: 0.2 },
  { id: 'H_lc', element: 'H', radius: 0.2 },
];

export const ch16ClaisenCondensation: ReactionData = {
  id: 'ch16-claisen-condensation',
  chapter: 16,
  textbookSection: '第16章 16.2节',
  title: 'Claisen 酯缩合反应（乙酸甲酯缩合与去质子驱动）',
  equation: '2 CH₃COOCH₃ --(1. CH₃ONa / 2. H₃O⁺)--> CH₃COCH₂COOCH₃ + CH₃OH',
  equationNote: '乙酸甲酯烯醇盐 + 乙酸甲酯 ──▶ 乙酰乙酸甲酯 ──▶ 不可逆去质子化生成稳定共轭碳负离子',
  mechanismType: '碳负离子反应',
  cameraDistance: 10.8,
  cameraTargetY: 0.25,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '识别亲核碳', cue: '找出烯醇盐的 α-碳以及第二分子酯的羰基碳。' },
      stageName: '反应物态：酯烯醇负离子 (HOMO) 亲核对准第二分子酯羰基',
      description:
        '在醇钠 CH₃ONa 作用下，一分子乙酸甲酯微量去质子化（pKa ≈ 25）生成亲核性的酯烯醇负离子。右上方烯醇盐 α-碳（C_nuc）携带高能 HOMO 轨道，沿 Bürgi–Dunitz 轨迹靠近左下方另一分子乙酸甲酯的缺电子羰基碳（C_el）。',
      energy: 40,
      positions: {
        // 左下方受体乙酸甲酯
        C_el: [-1.15, -0.35, 0],
        O_el: [-1.28, 0.86, 0],
        C_ac: [-2.42, -1.18, -0.15],
        ...methylH([-2.42, -1.18, -0.15], [-1.15, -0.35, 0], 'H_a'),
        O_lv: [-0.02, -1.02, 0.38],
        C_lv: [0.05, -2.42, 0.58],
        ...methylH([0.05, -2.42, 0.58], [-0.02, -1.02, 0.38], 'H_l'),

        // 右上方亲核酯烯醇负离子 [CH2=C(O⁻)OCH3]
        C_nuc: [0.85, 1.05, 0.25],
        H_n1: [0.68, 1.48, 1.22],
        H_n2: [0.55, 1.68, -0.58],
        C_e1: [2.02, 0.35, 0.05],
        O_e1: [2.25, -0.82, 0.38],
        O_m1: [3.02, 1.08, -0.55],
        C_m1: [4.28, 0.45, -0.78],
        ...methylH([4.28, 0.45, -0.78], [3.02, 1.08, -0.55], 'H_1'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_el', to: 'O_el', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_el', to: 'O_lv', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'H_n1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'C_e1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_e1', to: 'O_e1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'C_el', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: 'O_e1', to: ['C_e1', 'O_e1'], type: 'double', activeRange: [0.03, 0.24] },
        { from: ['C_nuc', 'C_e1'], to: 'C_el', type: 'double', activeRange: [0.04, 0.26], curveHeight: 0.72 },
        { from: ['C_el', 'O_el'], to: 'O_el', type: 'double', activeRange: [0.05, 0.26] },
      ],
      orbitals: [
        { atomId: 'C_nuc', type: 'p', axis: [-0.72, -0.68, -0.1], invertPhase: false, scale: 1.08, opacity: 0.68 },
        { atomId: 'C_el', type: 'p', axis: [0.72, 0.68, 0.1], invertPhase: false, scale: 1.08, opacity: 0.68 },
        { atomId: 'O_el', type: 'p', axis: [0.72, 0.68, 0.1], invertPhase: true, scale: 0.85, opacity: 0.5 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_nuc', 'C_el'],
          label: 'Cα···C(羰) 距离',
          labelOffset: [-0.25, 0.65, 0.2],
        },
      ],
    },
    {
      t: 0.28,
      teaching: { title: '四面体中间体', cue: '确认两分子之间出现新的 C–C 键，观察受进攻的羰基碳变为四面体。', kind: 'intermediate' },
      stageName: '四面体烷氧负离子中间体（新 C—C 键建立）',
      description:
        '亲核加成完成，建立起关键的新碳-碳单键（C_el—C_nuc）！原酯羰基碳 C_el 重杂化为 sp³ 四面体烷氧负离子中间体，同时连接 O⁻、甲基、乙氧/甲氧羰基甲基以及待离去的 -OCH₃ 基团。',
      energy: 76,
      positions: {
        C_el: [-0.95, -0.15, 0],
        O_el: [-1.48, 1.08, -0.22],
        C_ac: [-2.08, -1.16, -0.25],
        ...methylH([-2.08, -1.16, -0.25], [-0.95, -0.15, 0], 'H_a'),
        O_lv: [-0.52, -0.35, 1.38],
        C_lv: [-1.38, -1.18, 2.18],
        ...methylH([-1.38, -1.18, 2.18], [-0.52, -0.35, 1.38], 'H_l'),

        C_nuc: [0.38, 0.35, -0.58],
        H_n1: [0.32, 0.18, -1.66],
        H_n2: [0.46, 1.43, -0.42],
        C_e1: [1.62, -0.28, -0.02],
        O_e1: [1.72, -1.46, 0.22],
        O_m1: [2.66, 0.56, 0.18],
        C_m1: [3.94, 0.02, 0.58],
        ...methylH([3.94, 0.02, 0.58], [2.66, 0.56, 0.18], 'H_1'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_el', to: 'O_el', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_el', to: 'O_lv', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_el', to: 'C_nuc', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'H_n1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'C_e1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_e1', to: 'O_e1', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_el', to: ['C_el', 'O_el'], type: 'double', activeRange: [0.3, 0.5] },
        { from: ['C_el', 'O_lv'], to: 'O_lv', type: 'double', activeRange: [0.32, 0.5], curveHeight: 0.65 },
      ],
      orbitals: [
        { atomId: 'O_el', type: 'sp3', axis: [-0.45, 0.88, -0.15], invertPhase: false, scale: 0.95, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_el', 'C_nuc'],
          label: '新 C-C 键',
          labelOffset: [-0.25, 0.68, -0.2],
        },
        {
          type: 'distance',
          atomIds: ['C_el', 'O_lv'],
          label: 'C-OCH₃ 单键',
          labelOffset: [-0.95, -0.35, 0.5],
        },
      ],
    },
    {
      t: 0.54,
      teaching: { title: '产生 β-酮酸酯', cue: '跟踪离去的甲氧基，沿产物骨架找出被两个羰基夹住的碳。', kind: 'intermediate' },
      stageName: '消除 CH₃O⁻ 生成 β-酮酸酯：乙酰乙酸甲酯',
      description:
        '烷氧负离子 O⁻ 电子回流恢复酮羰基双键并推离甲氧负离子 CH₃O⁻，得到中性 β-酮酸酯（乙酰乙酸甲酯）！但请注意：前三步在热力学上整体不利且高度可逆，若反应停在此处平衡将倒向起始反应物！',
      energy: 54,
      positions: {
        C_el: [-1.05, 0.15, -0.25],
        O_el: [-1.18, 1.36, -0.25],
        C_ac: [-2.32, -0.66, -0.25],
        ...methylH([-2.32, -0.66, -0.25], [-1.05, 0.15, -0.25], 'H_a'),

        C_nuc: [0.32, -0.5, -0.25],
        H_n1: [0.35, -1.18, 0.62],
        H_n2: [0.42, -1.12, -1.15],
        C_e1: [1.52, 0.4, -0.18],
        O_e1: [1.52, 1.61, -0.18],
        O_m1: [2.66, -0.32, -0.12],
        C_m1: [3.94, 0.35, -0.08],
        ...methylH([3.94, 0.35, -0.08], [2.66, -0.32, -0.12], 'H_1'),

        // 消除离去的强碱 CH3O⁻ 绕向下方靠近夹在双羰基间的活泼 H_n1
        O_lv: [0.38, -2.45, 1.55],
        C_lv: [-0.65, -3.35, 1.92],
        ...methylH([-0.65, -3.35, 1.92], [0.38, -2.45, 1.55], 'H_l'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_el', to: 'O_el', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_el', to: 'C_nuc', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'H_n1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'C_e1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_e1', to: 'O_e1', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_lv', to: 'H_n1', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
        { from: ['C_nuc', 'H_n1'], to: ['C_nuc', 'C_el'], type: 'double', activeRange: [0.6, 0.94], curveHeight: 0.65 },
        { from: ['C_el', 'O_el'], to: 'O_el', type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'O_lv', type: 'sp3', axis: [0, 0.78, -0.62], invertPhase: false, scale: 0.95, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O_lv', 'H_n1'],
          label: 'CH₃O⁻···α-H',
          labelOffset: [1.05, -0.25, 0.2],
        },
      ],
    },
    {
      t: 0.78,
      teaching: { title: '再夺取 α-H ‡', cue: '看离去后形成的甲氧基从两个羰基中间的位置夺走哪个氢。', kind: 'transition' },
      stageName: '推动平衡关键过渡态 TS‡：CH₃O⁻ 不可逆夺取双重活化 α-氢',
      description:
        '推动全反应进行到底的决胜步骤：乙酰乙酸甲酯亚甲基夹在酮羰基与酯羰基之间，该 α-氢酸性激增（pKa ≈ 11，比甲醇 pKa ≈ 15.5 强逾万倍）！离去的强碱 CH₃O⁻ 立即定量夺取这颗活泼 α-氢！',
      energy: 60,
      positions: {
        C_el: [-1.08, 0.22, -0.2],
        O_el: [-1.18, 1.46, -0.2],
        C_ac: [-2.36, -0.58, -0.2],
        ...methylH([-2.36, -0.58, -0.2], [-1.08, 0.22, -0.2], 'H_a'),

        C_nuc: [0.26, -0.35, -0.2],
        H_n1: [0.36, -1.58, 0.72],
        H_n2: [0.35, -1.28, -0.76],
        C_e1: [1.5, 0.35, -0.18],
        O_e1: [1.56, 1.58, -0.18],
        O_m1: [2.62, -0.4, -0.15],
        C_m1: [3.92, 0.24, -0.12],
        ...methylH([3.92, 0.24, -0.12], [2.62, -0.4, -0.15], 'H_1'),

        O_lv: [0.42, -2.32, 1.56],
        C_lv: [-0.62, -3.22, 1.92],
        ...methylH([-0.62, -3.22, 1.92], [0.42, -2.32, 1.56], 'H_l'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_el', to: 'O_el', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C_el', to: 'C_nuc', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'C_nuc', to: 'H_n1', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'O_lv', to: 'H_n1', order: 1, style: 'dashed', opacity: 0.7 },
        { from: 'C_nuc', to: 'C_e1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_e1', to: 'O_e1', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_lv', to: 'H_n1', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
        { from: ['C_nuc', 'H_n1'], to: ['C_nuc', 'C_el'], type: 'double', activeRange: [0.6, 0.94], curveHeight: 0.65 },
        { from: ['C_el', 'O_el'], to: 'O_el', type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'C_nuc', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C_el', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_nuc', 'H_n1'],
          label: 'Cα···H 脱质子',
          labelOffset: [-0.85, -0.35, 0.2],
        },
        {
          type: 'distance',
          atomIds: ['O_lv', 'H_n1'],
          label: 'CH₃O···H 成键',
          labelOffset: [1.05, -0.25, 0.2],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '缩合后的烯醇盐', cue: '比较两个羰基与中央碳的连接，辨认同时形成的甲醇。' },
      stageName: '稳态产物：五中心共轭离域烯醇负离子 + 甲醇 (CH₃OH)',
      description:
        '不可逆酸碱反应放热将整个可逆缩合体系彻底拉向产物侧（能量降至最低谷 E = 12）！负电荷高度离域在平面 O—C—C—C—O 五原子共轭 π 体系上（实验中后处理加稀酸酸化即得游离 β-酮酸酯）。这也揭示了仅含 1 个 α-H 的酯（如异丁酸甲酯）用醇钠无法顺利缩合的根本原因！',
      energy: 12,
      positions: {
        // 平面五原子共轭烯醇负离子 (处于 Z = -0.2 平面，共轭 p 轨道沿 Z 轴整齐排列)
        C_el: [-1.12, 0.35, -0.2],
        O_el: [-1.18, 1.62, -0.2],
        C_ac: [-2.42, -0.44, -0.2],
        ...methylH([-2.42, -0.44, -0.2], [-1.12, 0.35, -0.2], 'H_a'),

        C_nuc: [0.18, -0.22, -0.2],
        H_n2: [0.22, -1.3, -0.2],
        C_e1: [1.42, 0.48, -0.2],
        O_e1: [1.5, 1.72, -0.2],
        O_m1: [2.56, -0.28, -0.2],
        C_m1: [3.86, 0.35, -0.2],
        ...methylH([3.86, 0.35, -0.2], [2.56, -0.28, -0.2], 'H_1'),

        // 下方脱离的中性甲醇 CH3OH
        O_lv: [0.45, -2.55, 1.45],
        H_n1: [1.18, -2.02, 1.82],
        C_lv: [-0.62, -3.28, 2.05],
        ...methylH([-0.62, -3.28, 2.05], [0.45, -2.55, 1.45], 'H_l'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_el', to: 'O_el', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_el', to: 'C_nuc', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_nuc', to: 'C_e1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_e1', to: 'O_e1', order: 2, style: 'solid', opacity: 1 },
        { from: 'O_lv', to: 'H_n1', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'O_el', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.9, opacity: 0.56 },
        { atomId: 'C_el', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.6 },
        { atomId: 'C_nuc', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 1.05, opacity: 0.68 },
        { atomId: 'C_e1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.9, opacity: 0.55 },
        { atomId: 'O_e1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.88, opacity: 0.52 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_el', 'C_nuc'],
          label: '共轭 C=C (1.38Å)',
          labelOffset: [-0.55, 0.58, 0.2],
        },
        {
          type: 'angle',
          atomIds: ['C_el', 'C_nuc', 'C_e1'],
          label: 'sp² ∠C-Cα-C',
          labelOffset: [0.15, 0.72, 0.2],
        },
      ],
    },
  ],
};
