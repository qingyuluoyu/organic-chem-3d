import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第15章 15.7节：酯的热消去反应（Ester Pyrolysis / Ei 分子内顺式消除）
 * CH3COOCH2CH3 --(400~500℃)--> CH2=CH2↑ + CH3COOH
 *
 * 严格立体化学与原子守恒（全程精确追踪 14 个原子）：
 * - 乙酸乙酯在高温气相下绕单键折叠，使酯羰基氧 O_carb 与乙基同侧 β-H 构成平面六元环
 * - 经顺式六元环状过渡态（Ei 机理）协同断裂 Cα—O 键与 β-C—H 键，不经碳正离子（无重排）
 * - 100% 立体专一顺式（syn）消去生成平面乙烯与乙酸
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
  { from: 'C_ac', to: 'C_me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_ma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mc', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_a', to: 'H_a1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_a', to: 'H_a2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_b', to: 'H_b1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_b', to: 'H_b2', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  { id: 'C_ac', element: 'C', label: '酯C' },
  { id: 'O_carb', element: 'O', label: '=O(内碱)' },
  { id: 'O_est', element: 'O', label: '酯氧O' },
  { id: 'C_me', element: 'C', label: 'CH₃' },
  { id: 'H_ma', element: 'H', radius: 0.22 },
  { id: 'H_mb', element: 'H', radius: 0.22 },
  { id: 'H_mc', element: 'H', radius: 0.22 },

  { id: 'C_a', element: 'C', label: 'Cα' },
  { id: 'H_a1', element: 'H', radius: 0.23 },
  { id: 'H_a2', element: 'H', radius: 0.23 },
  { id: 'C_b', element: 'C', label: 'Cβ' },
  { id: 'H_beta', element: 'H', label: 'β-H' },
  { id: 'H_b1', element: 'H', radius: 0.23 },
  { id: 'H_b2', element: 'H', radius: 0.23 },
];

export const ch15EsterPyrolysis: ReactionData = {
  id: 'ch15-ester-pyrolysis',
  chapter: 15,
  textbookSection: '第15章 15.7节',
  title: '酯的热消去反应（乙酸乙酯顺式六元环裂解）',
  equation: 'CH₃COOCH₂CH₃ --(400~500℃)--> CH₂=CH₂↑ + CH₃COOH',
  equationNote: '乙酸乙酯 ──▶ 顺式六元环状过渡态 (Ei) ──▶ 乙烯（顺式消除无重排） + 乙酸',
  mechanismType: '周环/协同反应',
  cameraDistance: 9.0,
  cameraTargetY: 0.25,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      stageName: '反应物态：乙酸乙酯受热旋转呈顺叠折叠构象',
      teaching: { title: '起始构象', cue: '找出酯基和标记的 β-H，观察它们的相对位置。' },
      description:
        '当酯类烷基部分含有 β-氢时，在 400～500℃ 气相热解条件下无需任何酸碱催化剂即可裂解为烯烃与羧酸。乙酸乙酯绕 Cα—O 单键旋转，使 β-C—H 键转向与酯羰基氧（=O）处于 Cα—Cβ 键的同一侧（顺式共平面前体）。',
      energy: 24,
      positions: {
        C_ac: [-1.32, 0.05, 0],
        O_carb: [-1.15, 1.26, 0],
        O_est: [-0.22, -0.76, 0],
        C_me: [-2.66, -0.62, 0],
        ...methylH([-2.66, -0.62, 0], [-1.32, 0.05, 0], 'H_m'),

        C_a: [1.12, -0.22, 0],
        H_a1: [1.62, -0.62, 0.89],
        H_a2: [1.62, -0.62, -0.89],
        C_b: [1.38, 1.28, 0],
        H_beta: [0.46, 1.85, 0],
        H_b1: [1.94, 1.62, 0.89],
        H_b2: [1.94, 1.62, -0.89],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_est', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_est', to: 'C_a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_b', to: 'H_beta', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'O_carb', type: 'sp2', axis: [0.95, 0.3, 0], invertPhase: false, scale: 0.85, opacity: 0.5 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O_carb', 'H_beta'],
          label: 'O···β-H 距离',
          labelOffset: [-0.25, 0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C_a', 'O_est'],
          label: 'Cα-O 酯键',
          labelOffset: [0.35, -0.58, 0],
        },
      ],
    },
    {
      t: 0.25,
      stageName: '六元环预组织靠近（分子内内碱对准同侧 β-H）',
      teaching: { title: '六元环预组织', cue: '观察羰基氧接近同侧 β-H 的方向。' },
      description:
        '高温热运动促使酯羰基氧（作为分子内内碱）进一步逼近同侧的 β-氢原子，Cα—O 键与 β-C—H 键处于同一平面同侧，开始启动周环 6 电子协同迁移。',
      energy: 54,
      positions: {
        C_ac: [-1.3, 0.08, 0],
        O_carb: [-1.06, 1.3, 0],
        O_est: [-0.25, -0.74, 0],
        C_me: [-2.64, -0.58, 0],
        ...methylH([-2.64, -0.58, 0], [-1.3, 0.08, 0], 'H_m'),

        C_a: [1.18, -0.2, 0],
        H_a1: [1.66, -0.64, 0.9],
        H_a2: [1.66, -0.64, -0.9],
        C_b: [1.36, 1.28, 0],
        H_beta: [0.28, 1.68, 0],
        H_b1: [1.92, 1.66, 0.9],
        H_b2: [1.92, 1.66, -0.9],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_est', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_est', to: 'C_a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_b', to: 'H_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_carb', to: 'H_beta', order: 1, style: 'dashed', opacity: 0.28 },
      ],
      arrows: [
        { from: ['C_ac', 'O_carb'], to: 'H_beta', type: 'double', activeRange: [0.2, 0.72], curveHeight: 0.55 },
        { from: ['C_b', 'H_beta'], to: ['C_a', 'C_b'], type: 'double', activeRange: [0.22, 0.72], curveHeight: 0.55 },
        { from: ['C_a', 'O_est'], to: ['C_ac', 'O_est'], type: 'double', activeRange: [0.24, 0.72], curveHeight: 0.55 },
      ],
      orbitals: [
        { atomId: 'O_carb', type: 'sp2', axis: [0.96, 0.25, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O_carb', 'H_beta'],
          label: 'O···β-H 靠近',
          labelOffset: [-0.25, 0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C_a', 'C_b'],
          label: 'Cα-Cβ 键长',
          labelOffset: [1.05, 0.0, 0],
        },
      ],
    },
    {
      t: 0.52,
      stageName: '顺式六元环状过渡态 TS‡（Ei 协同断裂 Cα—O 与 β-C—H）',
      teaching: { title: '环状过渡态 ‡', cue: '对照电子箭头观察 Cα–O 与 β-C–H 键同时变化。', kind: 'transition' },
      description:
        '分子内热消除（Ei）决速过渡态：六个原子（C_ac—O_carb···H_beta···Cβ—Cα···O_est）围成共平面六元环！羰基氧夺取 β-H、β-C—H 电子内流形成 Cα=Cβ π 键、Cα—O 酯键断裂将电子归还给酰氧基，三步同步协同完成，100% 顺式立体专一！',
      energy: 86,
      positions: {
        C_ac: [-1.42, 0.08, 0],
        O_carb: [-1.14, 1.32, 0],
        O_est: [-0.46, -0.78, 0],
        C_me: [-2.76, -0.58, 0],
        ...methylH([-2.76, -0.58, 0], [-1.42, 0.08, 0], 'H_m'),

        C_a: [1.46, -0.18, 0],
        H_a1: [1.72, -0.72, 0.92],
        H_a2: [1.72, -0.72, -0.92],
        C_b: [1.56, 1.24, 0],
        H_beta: [0.06, 1.48, 0],
        H_b1: [1.9, 1.76, 0.92],
        H_b2: [1.9, 1.76, -0.92],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 1, style: 'dashed', opacity: 0.85 },
        { from: 'C_ac', to: 'O_est', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'O_est', to: 'C_a', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C_a', to: 'C_b', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C_b', to: 'H_beta', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'O_carb', to: 'H_beta', order: 1, style: 'dashed', opacity: 0.68 },
      ],
      arrows: [
        { from: ['C_ac', 'O_carb'], to: 'H_beta', type: 'double', activeRange: [0.2, 0.72], curveHeight: 0.55 },
        { from: ['C_b', 'H_beta'], to: ['C_a', 'C_b'], type: 'double', activeRange: [0.22, 0.72], curveHeight: 0.55 },
        { from: ['C_a', 'O_est'], to: ['C_ac', 'O_est'], type: 'double', activeRange: [0.24, 0.72], curveHeight: 0.55 },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'p', axis: [-1, 0, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C_b', type: 'p', axis: [-1, 0, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_a', 'O_est'],
          label: 'Cα···O 断裂',
          labelOffset: [0.15, -0.62, 0],
        },
        {
          type: 'distance',
          atomIds: ['C_b', 'H_beta'],
          label: 'β-C···H 断裂',
          labelOffset: [0.25, 0.58, 0],
        },
      ],
    },
    {
      t: 0.78,
      stageName: 'C=C 双键成型与羧酸解离',
      teaching: { title: '双键形成', cue: '在分子上找到新出现的 C=C 双键。' },
      description:
        '六元环开裂为两个稳定的中性分子：右侧 Cα 与 Cβ 完成 sp³ → sp² 展平重杂化，形成 1.34 Å 乙烯双键；左侧原酯桥氧升级为新的羧基 C=O 双键，原羰基氧结合 β-H 成为乙酸羟基 -OH。',
      energy: 38,
      positions: {
        C_ac: [-1.72, 0.08, 0],
        O_carb: [-1.42, 1.38, 0],
        H_beta: [-0.46, 1.5, 0],
        O_est: [-0.84, -0.78, 0],
        C_me: [-3.08, -0.54, 0],
        ...methylH([-3.08, -0.54, 0], [-1.72, 0.08, 0], 'H_m'),

        C_a: [2.12, -0.15, 0],
        H_a1: [2.12, -0.72, 0.92],
        H_a2: [2.12, -0.72, -0.92],
        C_b: [2.12, 1.2, 0],
        H_b1: [2.12, 1.77, 0.92],
        H_b2: [2.12, 1.77, -0.92],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_carb', to: 'H_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_est', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_b', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'pi', axis: [1, 0, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
        { atomId: 'C_b', type: 'pi', axis: [1, 0, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_a', 'C_b'],
          label: '乙烯 C=C',
          labelOffset: [0.95, 0.0, 0],
        },
        {
          type: 'distance',
          atomIds: ['O_carb', 'H_beta'],
          label: '乙酸 O-H',
          labelOffset: [-0.25, 0.55, 0],
        },
      ],
    },
    {
      t: 1.0,
      stageName: '产物分离态：平面乙烯 (CH₂=CH₂) + 乙酸 (CH₃COOH)',
      teaching: { title: '产物分离', cue: '对照新双键和 O–H 键，分别辨认乙烯与乙酸。' },
      description:
        '热消去反应完成！右侧得到纯净的平面乙烯分子（键角 120°），左侧为乙酸分子。由于全程不经过碳正离子中间体且无需强酸强碱，酯热裂解绝不发生重排，是合成高纯度端烯烃的温和有效方法（Chugaev 反应亦遵循同类顺式消除机理）。',
      energy: 16,
      positions: {
        // 左侧乙酸 CH3-C(=O_est)(O_carb-H_beta)
        C_ac: [-1.95, 0.08, 0],
        O_carb: [-1.65, 1.38, 0],
        H_beta: [-0.69, 1.48, 0],
        O_est: [-1.08, -0.78, 0],
        C_me: [-3.32, -0.52, 0],
        ...methylH([-3.32, -0.52, 0], [-1.95, 0.08, 0], 'H_m'),

        // 右侧平面乙烯 CH2=CH2 (处于 Y-Z 竖直平面，π 轨道沿 X 轴清晰可见)
        C_a: [2.55, -0.15, 0],
        H_a1: [2.55, -0.72, 0.93],
        H_a2: [2.55, -0.72, -0.93],
        C_b: [2.55, 1.19, 0],
        H_b1: [2.55, 1.76, 0.93],
        H_b2: [2.55, 1.76, -0.93],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_carb', to: 'H_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_est', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_b', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'pi', axis: [1, 0, 0], invertPhase: false, scale: 0.88, opacity: 0.48 },
        { atomId: 'C_b', type: 'pi', axis: [1, 0, 0], invertPhase: false, scale: 0.88, opacity: 0.48 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_a', 'C_b'],
          label: '乙烯 C=C (1.34Å)',
          labelOffset: [1.1, 0.0, 0],
        },
        {
          type: 'angle',
          atomIds: ['H_b1', 'C_b', 'H_b2'],
          label: '乙烯 ∠H-C-H',
          labelOffset: [0.85, 0.65, 0],
        },
        {
          type: 'distance',
          atomIds: ['C_ac', 'O_est'],
          label: '乙酸 C=O',
          labelOffset: [-0.85, -0.58, 0],
        },
      ],
    },
  ],
};
