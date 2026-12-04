import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第14章 14.3节：β-酮酸加热脱羧反应 — 乙酰乙酸经六元环状过渡态脱 CO₂（王积涛《有机化学 第三版 下册》）
 * CH3COCH2COOH --(Δ, 100℃)--> [CH2=C(OH)CH3 + CO2↑] ---> CH3COCH3 + CO2↑
 *
 * 严格几何与原子守恒（全程精确追踪 12 个原子）：
 * - 乙酰乙酸通过分子内氢键 (O_keto ··· H_oh) 折叠成无张力六元环状构象
 * - 协同发生 3 对电子环状转移，断裂 Cα—COOH 单键并脱去 180° 直线型中性 CO₂，直接生成丙酮烯醇式中间体
 * - 随后烯醇式中间体发生酮-烯醇互变异构，转化为热力学更稳定的丙酮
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

  const dA = 0.36;
  const rP = 1.01;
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
  { from: 'C3', to: 'C4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'O_c1', order: 2 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  { id: 'C3', element: 'C', label: 'Cβ' },
  { id: 'O_keto', element: 'O', label: 'O(酮)' },
  { id: 'C4', element: 'C', label: 'CH₃' },
  { id: 'H4a', element: 'H', radius: 0.22 },
  { id: 'H4b', element: 'H', radius: 0.22 },
  { id: 'H4c', element: 'H', radius: 0.22 },
  { id: 'C2', element: 'C', label: 'Cα' },
  { id: 'H2a', element: 'H', radius: 0.23 },
  { id: 'H2b', element: 'H', radius: 0.23 },
  { id: 'C1', element: 'C', label: 'COOH' },
  { id: 'O_c1', element: 'O' },
  { id: 'O_oh', element: 'O', label: 'O(羧)' },
  { id: 'H_oh', element: 'H', label: 'H⁺' },
];

export const ch14BetaKetoDecarboxylation: ReactionData = {
  id: 'ch14-beta-keto-decarboxylation',
  chapter: 14,
  textbookSection: '第14章 14.3节',
  title: 'β-酮酸加热脱羧反应（六元环状过渡态与互变异构）',
  equation: 'CH₃COCH₂COOH --(Δ)--> [CH₃C(OH)=CH₂ + CO₂↑] ---> CH₃COCH₃ + CO₂↑',
  equationNote: '乙酰乙酸 ──▶ 六元环协同过渡态 ──▶ 2-丙烯-2-醇（烯醇中间体） + CO₂ ──▶ 丙酮',
  mechanismType: '周环/协同反应',
  cameraDistance: 9.0,
  cameraTargetY: 0.15,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '折叠成六元排列', cue: '定位羧酸羟基和酮羰基氧，观察它们间的接触如何折叠碳链。' },
      stageName: '反应物态：分子内氢键预折叠构象',
      description:
        '普通饱和一元羧酸需高温碱熔才能脱羧，而 β-酮酸（如乙酰乙酸）受热至 100℃ 左右即可平稳脱羧！原因在于 β-羰基氧（O_keto）与羧基氢（H_oh）可形成稳定的分子内氢键，将分子预折叠为无张力的平面六元环构象。',
      energy: 28,
      positions: {
        C3: [-1.15, -0.35, 0],
        O_keto: [-1.12, 0.89, 0],
        C4: [-2.46, -1.1, 0],
        ...methylH([-2.46, -1.1, 0], [-1.15, -0.35, 0], 'H4'),
        C2: [0.12, -1.12, 0],
        H2a: [0.12, -1.76, 0.88],
        H2b: [0.12, -1.76, -0.88],
        C1: [1.38, -0.25, 0],
        O_c1: [2.52, -0.68, 0],
        O_oh: [1.22, 1.08, 0],
        H_oh: [0.24, 1.22, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C3', to: 'O_keto', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_oh', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_keto', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.42 },
      ],
      arrows: [
        { from: ['C3', 'O_keto'], to: 'H_oh', type: 'double', activeRange: [0.05, 0.46], curveHeight: 0.55 },
        { from: ['O_oh', 'H_oh'], to: ['C1', 'O_oh'], type: 'double', activeRange: [0.06, 0.46], curveHeight: 0.55 },
        { from: ['C1', 'C2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.07, 0.46], curveHeight: 0.6 },
      ],
      orbitals: [
        { atomId: 'O_keto', type: 'sp2', axis: [0.95, 0.25, 0], invertPhase: false, scale: 0.85, opacity: 0.52 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O_keto', 'H_oh'],
          label: 'O···H 氢键',
          labelOffset: [-0.15, 0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C2', 'C1'],
          label: 'Cα-COOH 键长',
          labelOffset: [0.55, -0.58, 0],
        },
      ],
    },
    {
      t: 0.28,
      teaching: { title: '协同脱羧 ‡', cue: '沿六元排列追踪三个电子箭头，定位正在断开的 C–C 键。', kind: 'transition' },
      stageName: '六元环状协同过渡态 TS₁‡（3 对电子环状转移）',
      description:
        '受热激发经由准芳香性六电子六元环状过渡态：酮羰基 π 电子夺取氢键质子 H⁺，羧基 O—H 成键电子内流形成第二个 C=O 双键，同时 Cα—C(羧) σ 键异裂/协同转移至 Cα—Cβ 之间形成烯醇双键！无需经历高能游离碳负离子。',
      energy: 78,
      positions: {
        C3: [-1.18, -0.3, 0],
        O_keto: [-1.05, 0.98, 0],
        C4: [-2.5, -1.04, 0],
        ...methylH([-2.5, -1.04, 0], [-1.18, -0.3, 0], 'H4'),
        C2: [0.04, -1.06, 0],
        H2a: [0.22, -1.66, 0.9],
        H2b: [0.22, -1.66, -0.9],
        C1: [1.82, -0.18, 0],
        O_c1: [2.85, -0.75, 0],
        O_oh: [1.45, 1.02, 0],
        H_oh: [0.12, 1.12, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C3', to: 'O_keto', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C3', to: 'C2', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C2', to: 'C1', order: 1, style: 'dashed', opacity: 0.48 },
        { from: 'C1', to: 'O_oh', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'O_oh', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.48 },
        { from: 'O_keto', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: ['C3', 'O_keto'], to: 'H_oh', type: 'double', activeRange: [0.05, 0.46], curveHeight: 0.55 },
        { from: ['O_oh', 'H_oh'], to: ['C1', 'O_oh'], type: 'double', activeRange: [0.06, 0.46], curveHeight: 0.55 },
        { from: ['C1', 'C2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.07, 0.46], curveHeight: 0.6 },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.92, opacity: 0.55 },
        { atomId: 'C3', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C2', 'C1'],
          label: 'Cα···C 断裂中',
          labelOffset: [0.55, -0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['O_keto', 'H_oh'],
          label: 'O···H 转移',
          labelOffset: [-0.25, 0.58, 0],
        },
      ],
    },
    {
      t: 0.54,
      teaching: { title: '烯醇与二氧化碳', cue: '从模型中辨认离开的 CO₂ 和仍含 O–H 与 C=C 的烯醇。', kind: 'intermediate' },
      stageName: '烯醇式中间体 + 直线型 CO₂ 气体逸出',
      description:
        'Cα—COOH 键彻底断裂！注意脱羧的直接初产物并非丙酮，而是平面 sp² 结构的烯醇式中间体（2-丙烯-2-醇，CH₃C(OH)=CH₂）；右侧脱出的羧基重杂化为 sp 直线型（180°）中性 CO₂ 气体逸出，熵增显著驱动反应不可逆进行！',
      energy: 42,
      positions: {
        // 平面烯醇 CH3-C(OH)=CH2
        C3: [-1.25, -0.22, 0],
        O_keto: [-1.18, 1.14, 0],
        H_oh: [-0.26, 1.44, 0],
        C4: [-2.58, -0.92, 0],
        ...methylH([-2.58, -0.92, 0], [-1.25, -0.22, 0], 'H4'),
        C2: [-0.1, -0.92, 0],
        H2a: [0.88, -0.45, 0],
        H2b: [-0.16, -2.0, 0],

        // 右侧直线型 O=C=O (sp 杂化 180°, C=O 1.16 Å)
        C1: [2.75, 0.15, 0],
        O_oh: [2.32, 1.23, 0],
        O_c1: [3.18, -0.93, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C3', to: 'O_keto', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_keto', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_oh', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['O_keto', 'H_oh'], to: ['C3', 'O_keto'], type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
        { from: ['C3', 'C2'], to: 'H_oh', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.75 },
      ],
      orbitals: [
        { atomId: 'C2', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.6 },
        { atomId: 'C3', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C3', 'C2'],
          label: '烯醇 C=C 双键',
          labelOffset: [-0.85, -0.58, 0],
        },
        {
          type: 'angle',
          atomIds: ['O_oh', 'C1', 'O_c1'],
          label: 'CO₂ 键角',
          labelOffset: [-0.72, 0.1, 0],
        },
      ],
    },
    {
      t: 0.78,
      teaching: { title: '烯醇互变 ‡', cue: '比较烯醇的 C=C 与新形成的 C=O，跟踪质子转移方向。', kind: 'transition' },
      stageName: '酮-烯醇互变异构过渡态 TS₂‡（质子迁移至 α-碳）',
      description:
        '由于 C=O 双键键能显著高于 C=C 双键，简单烯醇热力学不稳定，迅速经溶剂辅助质子迁移发生互变异构：烯醇羟基氧电子回流重建酮羰基 C=O 双键，富电子的端基 =CH₂ 碳捕获迁移质子 H⁺ 转化为甲基。',
      energy: 60,
      positions: {
        C3: [-1.28, -0.18, 0],
        O_keto: [-1.24, 1.08, 0],
        H_oh: [-0.12, 0.25, 0.35],
        C4: [-2.6, -0.9, 0],
        ...methylH([-2.6, -0.9, 0], [-1.28, -0.18, 0], 'H4'),
        C2: [-0.02, -0.92, 0],
        H2a: [0.68, -0.72, -0.82],
        H2b: [-0.18, -1.98, 0.18],

        C1: [3.25, 0.45, 0],
        O_oh: [2.82, 1.53, 0],
        O_c1: [3.68, -0.63, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C3', to: 'O_keto', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'C3', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_keto', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'C2', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'C1', to: 'O_oh', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['O_keto', 'H_oh'], to: ['C3', 'O_keto'], type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
        { from: ['C3', 'C2'], to: 'H_oh', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.75 },
      ],
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [-0.1, 0.92, 0.35], invertPhase: false, scale: 0.9, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C2', 'H_oh'],
          label: 'Cα···H 质子化',
          labelOffset: [0.85, 0.15, 0],
        },
        {
          type: 'distance',
          atomIds: ['C3', 'O_keto'],
          label: 'C=O 重建',
          labelOffset: [-0.95, 0.35, 0],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '丙酮与二氧化碳', cue: '确认有机产物的羰基和 CO₂ 的两条 C=O 键，并比较两者的几何。' },
      stageName: '产物分离态：丙酮 (CH₃COCH₃) + 二氧化碳 (CO₂↑)',
      description:
        '互变异构完成！左侧生成对称稳定的平面羰基化合物丙酮（CH₃COCH₃，C=O 键长 1.22 Å，∠C-C-C 约 117°），右侧为完全解离的 180.0° 直线型 CO₂ 分子。该反应是乙酰乙酸乙酯合成法制备甲基酮的核心收尾步骤！',
      energy: 10,
      positions: {
        C3: [-1.32, -0.12, 0],
        O_keto: [-1.32, 1.1, 0],
        C4: [-2.64, -0.88, 0],
        ...methylH([-2.64, -0.88, 0], [-1.32, -0.12, 0], 'H4'),
        C2: [0.0, -0.88, 0],
        H_oh: [0.36, -0.62, 0.99],
        H2a: [0.74, -0.58, -0.74],
        H2b: [-0.12, -1.96, -0.08],

        C1: [3.55, 0.65, 0],
        O_oh: [3.12, 1.73, 0],
        O_c1: [3.98, -0.43, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C3', to: 'O_keto', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_oh', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C3', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'O_keto', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C3', 'O_keto'],
          label: '丙酮 C=O',
          labelOffset: [-0.88, 0.35, 0],
        },
        {
          type: 'angle',
          atomIds: ['C4', 'C3', 'C2'],
          label: '∠C-C(=O)-C',
          labelOffset: [0, -0.68, 0],
        },
        {
          type: 'angle',
          atomIds: ['O_oh', 'C1', 'O_c1'],
          label: 'CO₂ 直线角',
          labelOffset: [-0.75, 0.1, 0],
        },
      ],
    },
  ],
};
