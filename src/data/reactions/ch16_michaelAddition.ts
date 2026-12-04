import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第16章 16.4节：Michael 共轭加成反应 — 丙二酸二甲酯碳负离子对丁烯酮的 1,4-亲核加成
 * CH2=CH-COCH3 + ⁻CH(COOCH3)2 --(质子溶剂)--> (CH3OOC)2CH-CH2CH2-COCH3
 *
 * 严格呈现软亲核-软亲电 1,4-共轭加成与构建 1,5-二羰基化合物的全历程（全程精确守恒 30 个原子）：
 * - 下层为 α,β-不饱和酮受体：丁烯酮 (CH2=CH-COCH3, 11 原子)
 * - 上层为共振稳定的软碳负离子给体：丙二酸二甲酯碳负离子 (⁻CH(COOCH3)2, 16 原子)
 * - 外侧为溶剂质子源 H2O / ROH (3 原子)
 * - 经历：β-碳亲核进攻 → 共轭烯醇负离子中间体 → 质子化互变异构 → 1,5-二羰基加成产物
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

  const dA = 0.34;
  const rP = 0.98;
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

// 丙二酸二甲酯双翼酯基构建辅助（给定中心碳 C_mal 坐标与是否已由 sp2 转为 sp3）
function malonateWings(cMal: Vec3, sp3Fold: number): Record<string, Vec3> {
  const liftY = 0.62 + sp3Fold * 0.25;
  const cE1: Vec3 = [cMal[0] - 1.18, cMal[1] + liftY, cMal[2] - 0.58];
  const oC1: Vec3 = [cE1[0] - 0.22, cE1[1] + 1.16, cE1[2] - 0.28];
  const oM1: Vec3 = [cE1[0] - 1.12, cE1[1] - 0.58, cE1[2] - 0.52];
  const cOm1: Vec3 = [oM1[0] - 1.22, oM1[1] - 0.15, oM1[2] - 0.62];

  const cE2: Vec3 = [cMal[0] + 0.95, cMal[1] + liftY, cMal[2] - 0.82];
  const oC2: Vec3 = [cE2[0] + 0.18, cE2[1] + 1.16, cE2[2] - 0.32];
  const oM2: Vec3 = [cE2[0] + 1.12, cE2[1] - 0.52, cE2[2] - 0.62];
  const cOm2: Vec3 = [oM2[0] + 1.24, oM2[1] - 0.08, oM2[2] - 0.72];

  return {
    C_e1: cE1,
    O_c1: oC1,
    O_m1: oM1,
    C_om1: cOm1,
    ...methylH(cOm1, oM1, 'H_1'),
    C_e2: cE2,
    O_c2: oC2,
    O_m2: oM2,
    C_om2: cOm2,
    ...methylH(cOm2, oM2, 'H_2'),
  };
}

const STATIC_BONDS = [
  // 丁烯酮不变单键
  { from: 'C_b', to: 'H_b1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_b', to: 'H_b2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_a', to: 'H_a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_co', to: 'C_me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_ma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mc', order: 1 as const, style: 'solid' as const, opacity: 1 },

  // 丙二酸二甲酯不变骨架键
  { from: 'C_mal', to: 'H_mal', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_mal', to: 'C_e1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'O_c1', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'O_m1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_m1', to: 'C_om1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om1', to: 'H_1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om1', to: 'H_1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om1', to: 'H_1c', order: 1 as const, style: 'solid' as const, opacity: 1 },

  { from: 'C_mal', to: 'C_e2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e2', to: 'O_c2', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e2', to: 'O_m2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_m2', to: 'C_om2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om2', to: 'H_2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om2', to: 'H_2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_om2', to: 'H_2c', order: 1 as const, style: 'solid' as const, opacity: 1 },

  // 质子源不变 O-H 键
  { from: 'O_w', to: 'H_wb', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  // 丁烯酮受体 CH2=CH-COCH3
  { id: 'C_b', element: 'C', label: 'Cβ(受体)' },
  { id: 'H_b1', element: 'H', radius: 0.21 },
  { id: 'H_b2', element: 'H', radius: 0.21 },
  { id: 'C_a', element: 'C', label: 'Cα' },
  { id: 'H_a', element: 'H', radius: 0.21 },
  { id: 'C_co', element: 'C', label: 'C=O' },
  { id: 'O_co', element: 'O', label: 'O(酮)' },
  { id: 'C_me', element: 'C' },
  { id: 'H_ma', element: 'H', radius: 0.2 },
  { id: 'H_mb', element: 'H', radius: 0.2 },
  { id: 'H_mc', element: 'H', radius: 0.2 },

  // 丙二酸二甲酯碳负离子给体 ⁻CH(COOCH3)2
  { id: 'C_mal', element: 'C', label: 'C⁻(给体)' },
  { id: 'H_mal', element: 'H', radius: 0.21 },
  { id: 'C_e1', element: 'C' },
  { id: 'O_c1', element: 'O' },
  { id: 'O_m1', element: 'O' },
  { id: 'C_om1', element: 'C' },
  { id: 'H_1a', element: 'H', radius: 0.19 },
  { id: 'H_1b', element: 'H', radius: 0.19 },
  { id: 'H_1c', element: 'H', radius: 0.19 },
  { id: 'C_e2', element: 'C' },
  { id: 'O_c2', element: 'O' },
  { id: 'O_m2', element: 'O' },
  { id: 'C_om2', element: 'C' },
  { id: 'H_2a', element: 'H', radius: 0.19 },
  { id: 'H_2b', element: 'H', radius: 0.19 },
  { id: 'H_2c', element: 'H', radius: 0.19 },

  // 溶剂质子源 H2O
  { id: 'O_w', element: 'O', label: 'ROH/H₂O' },
  { id: 'H_wa', element: 'H', label: 'H⁺' },
  { id: 'H_wb', element: 'H', radius: 0.21 },
];

export const ch16MichaelAddition: ReactionData = {
  id: 'ch16-michael-addition',
  chapter: 16,
  textbookSection: '第16章 16.4节',
  title: 'Michael 共轭加成（丙二酸二甲酯 + 丁烯酮）',
  equation: 'CH₂=CHCOCH₃ + ⁻CH(COOCH₃)₂ --(CH₃OH)--> (CH₃OOC)₂CH-CH₂CH₂-COCH₃',
  equationNote: '丁烯酮 (Michael 受体) + 丙二酸二甲酯碳负离子 (给体) ──▶ 共轭烯醇盐 ──▶ 1,5-二羰基化合物',
  mechanismType: '碳负离子反应',
  cameraDistance: 11.4,
  cameraTargetY: 0.35,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '找 Michael 受体', cue: '在丁烯酮上标出羰基碳、α-碳和 β-碳，再看给体对准哪一个。' },
      stageName: '反应物态：软碳负离子给体 (HOMO) 对准受体 β-碳 (LUMO)',
      description:
        '丙二酸二甲酯碳负离子的负电荷离域在两个酯基上，属于极化率高、碱性较弱的「软亲核试剂」（Michael 给体）；丁烯酮作为 α,β-不饱和酮（Michael 受体），其软亲电位点位于共轭末端 β-碳（Cβ）。软亲核试剂优先选择性进攻 Cβ 发生 1,4-共轭加成！',
      energy: 34,
      positions: {
        // 下层水平展开的丁烯酮
        C_b: [-1.15, -0.65, 0.35],
        H_b1: [-1.98, -0.65, -0.35],
        H_b2: [-1.32, -0.65, 1.42],
        C_a: [0.14, -0.65, -0.05],
        H_a: [0.35, -0.65, -1.12],
        C_co: [1.28, -0.65, 0.86],
        O_co: [1.14, -0.65, 2.08],
        C_me: [2.66, -0.65, 0.24],
        ...methylH([2.66, -0.65, 0.24], [1.28, -0.65, 0.86], 'H_m'),

        // 上层双翼展开的丙二酸二甲酯碳负离子
        C_mal: [-1.18, 1.78, 0.35],
        H_mal: [-1.22, 1.85, 1.44],
        ...malonateWings([-1.18, 1.78, 0.35], 0),

        // 右前下方候场的质子源
        O_w: [0.42, -2.55, -0.85],
        H_wa: [0.28, -1.78, -0.28],
        H_wb: [1.25, -2.92, -0.52],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_b', to: 'C_a', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_co', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_co', to: 'O_co', order: 2, style: 'solid', opacity: 1 },
        { from: 'O_w', to: 'H_wa', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_mal', to: 'C_b', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: 'C_mal', to: 'C_b', type: 'double', activeRange: [0.04, 0.46] },
        { from: ['C_b', 'C_a'], to: ['C_a', 'C_co'], type: 'double', activeRange: [0.06, 0.46], curveHeight: 0.6 },
        { from: ['C_co', 'O_co'], to: 'O_co', type: 'double', activeRange: [0.08, 0.46] },
      ],
      orbitals: [
        { atomId: 'C_mal', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 1.12, opacity: 0.7 },
        { atomId: 'C_b', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.1, opacity: 0.68 },
        { atomId: 'C_co', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 0.85, opacity: 0.48 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_mal', 'C_b'],
          label: 'C(给体)···Cβ',
          labelOffset: [-1.15, 0.1, 0.3],
        },
        {
          type: 'distance',
          atomIds: ['C_b', 'C_a'],
          label: '受体 C=C 双键',
          labelOffset: [-0.35, -0.65, -0.5],
        },
      ],
    },
    {
      t: 0.28,
      teaching: { title: '共轭成键 ‡', cue: '跟随电子箭头确认给体碳与 β-碳成键，观察 π 电子沿链移向氧。', kind: 'transition' },
      stageName: '1,4-共轭加成过渡态 TS₁‡（新 C—Cβ 键生成与 π 云内移）',
      description:
        '丙二酸二甲酯碳负离子 C_mal 向下进攻丁烯酮 β-碳 Cβ，C=C π 电子顺势向内转移至 Cα—C(羰) 之间，同时酮羰基 π 电子推向电负性大的氧原子 O_co，形成离域低能过渡态！',
      energy: 76,
      positions: {
        C_b: [-1.16, -0.35, 0.35],
        H_b1: [-2.02, -0.68, -0.24],
        H_b2: [-1.32, -0.68, 1.38],
        C_a: [0.15, -0.58, -0.04],
        H_a: [0.36, -0.62, -1.1],
        C_co: [1.3, -0.6, 0.82],
        O_co: [1.18, -0.6, 2.08],
        C_me: [2.66, -0.62, 0.2],
        ...methylH([2.66, -0.62, 0.2], [1.3, -0.6, 0.82], 'H_m'),

        C_mal: [-1.18, 1.35, 0.35],
        H_mal: [-1.22, 1.56, 1.42],
        ...malonateWings([-1.18, 1.35, 0.35], 0.5),

        O_w: [0.42, -2.5, -0.8],
        H_wa: [0.28, -1.72, -0.25],
        H_wb: [1.25, -2.88, -0.48],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_mal', to: 'C_b', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'C_b', to: 'C_a', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C_a', to: 'C_co', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C_co', to: 'O_co', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'O_w', to: 'H_wa', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'C_mal', to: 'C_b', type: 'double', activeRange: [0.04, 0.46] },
        { from: ['C_b', 'C_a'], to: ['C_a', 'C_co'], type: 'double', activeRange: [0.06, 0.46], curveHeight: 0.6 },
        { from: ['C_co', 'O_co'], to: 'O_co', type: 'double', activeRange: [0.08, 0.46] },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'O_co', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_mal', 'C_b'],
          label: 'C···Cβ 成键中',
          labelOffset: [-1.15, 0.1, 0.3],
        },
      ],
    },
    {
      t: 0.54,
      teaching: { title: '烯醇盐中间体', cue: '确认新 C–C 键仍留在 β 位，并定位形成共轭的氧与相邻碳。', kind: 'intermediate' },
      stageName: '共轭烯醇负离子中间体（Cα=C(O⁻) 电荷离域）',
      description:
        '新碳-碳 σ 单键（C_mal—Cβ = 1.54 Å）正式建立，Cβ 由 sp² 平面转为 sp³ 四面体构型！受体其余部分形成热力学稳定的共轭烯醇负离子中间体（负电荷分布在 O_co 与 Cα 上），准备从质子溶剂中获取 H⁺。',
      energy: 44,
      positions: {
        C_b: [-1.18, -0.32, 0.35],
        H_b1: [-2.06, -0.68, -0.18],
        H_b2: [-1.32, -0.68, 1.38],
        C_a: [0.16, -0.62, -0.06],
        H_a: [0.34, -0.62, -1.14],
        C_co: [1.3, -0.62, 0.78],
        O_co: [1.22, -0.62, 2.08],
        C_me: [2.66, -0.62, 0.15],
        ...methylH([2.66, -0.62, 0.15], [1.3, -0.62, 0.78], 'H_m'),

        C_mal: [-1.18, 1.22, 0.35],
        H_mal: [-1.22, 1.54, 1.39],
        ...malonateWings([-1.18, 1.22, 0.35], 1),

        O_w: [0.36, -2.42, -0.52],
        H_wa: [0.24, -1.62, -0.18],
        H_wb: [1.22, -2.76, -0.22],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_mal', to: 'C_b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_b', to: 'C_a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_co', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_co', to: 'O_co', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_w', to: 'H_wa', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_co', to: ['C_co', 'O_co'], type: 'double', activeRange: [0.58, 0.94] },
        { from: ['C_a', 'C_co'], to: 'H_wa', type: 'double', activeRange: [0.6, 0.94], curveHeight: 0.65 },
        { from: ['O_w', 'H_wa'], to: 'O_w', type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.05, opacity: 0.65 },
        { atomId: 'C_co', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.56 },
        { atomId: 'O_co', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.62 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_mal', 'C_b'],
          label: '新 C-Cβ 单键',
          labelOffset: [-1.15, 0.1, 0.3],
        },
        {
          type: 'distance',
          atomIds: ['C_a', 'C_co'],
          label: '烯醇 Cα=C 双键',
          labelOffset: [0.55, 0.55, 0],
        },
      ],
    },
    {
      t: 0.78,
      teaching: { title: '恢复酮羰基 ‡', cue: '跟踪质子转移，观察受体一侧重新形成的 C=O。', kind: 'transition' },
      stageName: '质子化互变异构过渡态 TS₂‡（恢复酮羰基 C=O）',
      description:
        '虽然氧原子质子化动力学更快生成烯醇，但烯醇会迅速互变异构为更稳定的酮式：O⁻ 电子对回流重建强键能的 C=O 酮羰基，Cα 捕获来自溶剂的质子 H⁺ 转为饱和亚甲基 -CH₂-，从而在热力学上完成总体的 1,4-共轭加成！',
      energy: 58,
      positions: {
        C_b: [-1.18, -0.32, 0.35],
        H_b1: [-2.06, -0.68, -0.18],
        H_b2: [-1.32, -0.68, 1.38],
        C_a: [0.16, -0.62, -0.06],
        H_a: [0.34, -0.25, -1.08],
        C_co: [1.34, -0.58, 0.8],
        O_co: [1.26, -0.58, 2.04],
        C_me: [2.68, -0.58, 0.16],
        ...methylH([2.68, -0.58, 0.16], [1.34, -0.58, 0.8], 'H_m'),

        C_mal: [-1.18, 1.22, 0.35],
        H_mal: [-1.22, 1.54, 1.39],
        ...malonateWings([-1.18, 1.22, 0.35], 1),

        H_wa: [0.22, -1.82, -0.25],
        O_w: [0.38, -2.92, -0.62],
        H_wb: [1.24, -3.26, -0.32],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_mal', to: 'C_b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_b', to: 'C_a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_co', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_co', to: 'O_co', order: 2, style: 'dashed', opacity: 0.86 },
        { from: 'C_a', to: 'H_wa', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'O_w', to: 'H_wa', order: 1, style: 'dashed', opacity: 0.42 },
      ],
      arrows: [
        { from: 'O_co', to: ['C_co', 'O_co'], type: 'double', activeRange: [0.58, 0.94] },
        { from: ['C_a', 'C_co'], to: 'H_wa', type: 'double', activeRange: [0.6, 0.94], curveHeight: 0.65 },
        { from: ['O_w', 'H_wa'], to: 'O_w', type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'C_a', type: 'sp3', axis: [0, -0.95, -0.2], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_a', 'H_wa'],
          label: 'Cα···H⁺ 质子化',
          labelOffset: [0.95, -0.25, 0],
        },
        {
          type: 'distance',
          atomIds: ['C_co', 'O_co'],
          label: '酮 C=O 恢复',
          labelOffset: [0.95, 0.25, 0.5],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: 'Michael 加成产物', cue: '沿新碳骨架找到连接给体和受体的单键，并核对两侧的羰基。' },
      stageName: '产物态：1,5-二羰基化合物 (4,4-二甲氧羰基-2-丁酮)',
      description:
        'Michael 共轭加成完成！原来的 C=C 双键饱和化，得到特征性的「1,5-二羰基化合物」骨架（酯羰基 C1 与酮羰基 C5 相隔五个碳原子），同时再生催化量碱性物种继续催化下一轮循环。Michael 加成与分子内羟醛缩合串联即为著名的 Robinson 增环反应！',
      energy: 12,
      positions: {
        C_b: [-1.18, -0.32, 0.35],
        H_b1: [-2.06, -0.68, -0.18],
        H_b2: [-1.32, -0.68, 1.38],
        C_a: [0.18, -0.66, -0.12],
        H_a: [0.32, -0.22, -1.12],
        H_wa: [0.22, -1.75, -0.22],
        C_co: [1.36, -0.52, 0.82],
        O_co: [1.26, -0.52, 2.04],
        C_me: [2.72, -0.52, 0.18],
        ...methylH([2.72, -0.52, 0.18], [1.36, -0.52, 0.82], 'H_m'),

        C_mal: [-1.18, 1.22, 0.35],
        H_mal: [-1.22, 1.54, 1.39],
        ...malonateWings([-1.18, 1.22, 0.35], 1),

        // 再生碱性催化剂退至下方安全距离
        O_w: [0.55, -3.45, -0.85],
        H_wb: [1.42, -3.72, -0.52],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_mal', to: 'C_b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_b', to: 'C_a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'H_wa', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_a', to: 'C_co', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_co', to: 'O_co', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C_co', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'O_co', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_mal', 'C_b'],
          label: '新 C-Cβ (1.54Å)',
          labelOffset: [-1.2, 0.1, 0.3],
        },
        {
          type: 'distance',
          atomIds: ['C_co', 'O_co'],
          label: '酮 C=O (1.22Å)',
          labelOffset: [0.95, 0.35, 0.4],
        },
      ],
    },
  ],
};
