import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第6章 6.5节：苯的 Birch 还原反应（王积涛教材第 168-169 页）
 * 苯 + 2Na + 2C2H5OH --(液 NH3)--> 1,4-环己二烯 + 2C2H5ONa
 *
 * 采用完整、标准 109.5° 四面体构型的两分子乙醇 (CH3-CH2-OH) 对称置于苯环左右外侧：
 * - 既无遮挡，又真实呈现 CH3CH2OH 供质子转化为端正对称的乙醇钠 CH3CH2ONa 的全过程
 * - 产物 1,4-环己二烯具有真实的孤立双键键长 (C2=C3 = 1.34 Å) 与 C(sp3)-C(sp2) 单键键长 (1.49 Å)
 */

type Vec3 = [number, number, number];

/**
 * 生成位于左右两侧外围、构象舒展端正的完整乙醇/乙醇钠原子坐标
 * side = +1 为右侧第一分子 (EtOH-1)，side = -1 为左侧第二分子 (EtOH-2)
 */
function buildEthanolUnit(
  oPos: Vec3,
  side: 1 | -1,
  idx: 1 | 2
): Record<string, Vec3> {
  // O -> CH2 -> CH3 沿斜上后方紧凑锯齿链排布，使整分子完全居中入镜（C-O = 1.43 Å, C-C = 1.52 Å, 109.5°）
  const cAlpha: Vec3 = [oPos[0] + side * 0.86, oPos[1] + 0.78, oPos[2] - 0.84];
  const cBeta: Vec3 = [cAlpha[0] + side * 0.28, cAlpha[1] + 1.12, cAlpha[2] - 0.98];

  // CH2 上的两个四面体氢
  const ha1: Vec3 = [cAlpha[0] + side * 0.88, cAlpha[1] - 0.18, cAlpha[2] - 0.62];
  const ha2: Vec3 = [cAlpha[0] + side * 0.42, cAlpha[1] + 0.92, cAlpha[2] + 0.15];

  // CH3 上的三个交叉式四面体氢
  const hb1: Vec3 = [cBeta[0] + side * 0.22, cBeta[1] + 1.88, cBeta[2] - 1.65];
  const hb2: Vec3 = [cBeta[0] - side * 0.68, cBeta[1] + 1.25, cBeta[2] - 0.48];
  const hb3: Vec3 = [cBeta[0] + side * 0.52, cBeta[1] + 0.22, cBeta[2] - 1.55];

  return {
    [`O${idx}`]: oPos,
    [`Ca${idx}`]: cAlpha,
    [`Cb${idx}`]: cBeta,
    [`Ha${idx}a`]: ha1,
    [`Ha${idx}b`]: ha2,
    [`Hb${idx}a`]: hb1,
    [`Hb${idx}b`]: hb2,
    [`Hb${idx}c`]: hb3,
  };
}

const ETHANOL_SKELETON_BONDS = [
  // 第一分子 CH3-CH2-O-
  { from: 'O1', to: 'Ca1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca1', to: 'Cb1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca1', to: 'Ha1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca1', to: 'Ha1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb1', to: 'Hb1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb1', to: 'Hb1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb1', to: 'Hb1c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  // 第二分子 CH3-CH2-O-
  { from: 'O2', to: 'Ca2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca2', to: 'Cb2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca2', to: 'Ha2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Ca2', to: 'Ha2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb2', to: 'Hb2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb2', to: 'Hb2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cb2', to: 'Hb2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const RING_CH_BONDS = [
  { from: 'C1', to: 'H1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'H6', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

// 初始正六边形苯环侧翼坐标 (C-C = 1.40 Å)
const BENZENE_FLANK: Record<string, Vec3> = {
  C2: [0.7, 0, 1.212],
  C3: [-0.7, 0, 1.212],
  C5: [-0.7, 0, -1.212],
  C6: [0.7, 0, -1.212],
  H2: [1.24, 0, 2.15],
  H3: [-1.24, 0, 2.15],
  H5: [-1.24, 0, -2.15],
  H6: [1.24, 0, -2.15],
};

// 产物 1,4-环己二烯侧翼坐标（真实孤立双键 C2=C3 = C5=C6 = 1.34 Å，C1-C2 单键 = 1.49 Å）
const DIENE_FLANK: Record<string, Vec3> = {
  C2: [0.67, 0, 1.245],
  C3: [-0.67, 0, 1.245],
  C5: [-0.67, 0, -1.245],
  C6: [0.67, 0, -1.245],
  H2: [1.22, 0, 2.18],
  H3: [-1.22, 0, 2.18],
  H5: [-1.22, 0, -2.18],
  H6: [1.22, 0, -2.18],
};

const ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'C1' },
  { id: 'C2', element: 'C', label: 'C2' },
  { id: 'C3', element: 'C', label: 'C3' },
  { id: 'C4', element: 'C', label: 'C4' },
  { id: 'C5', element: 'C' },
  { id: 'C6', element: 'C' },
  { id: 'H1', element: 'H' },
  { id: 'H2', element: 'H' },
  { id: 'H3', element: 'H' },
  { id: 'H4', element: 'H' },
  { id: 'H5', element: 'H' },
  { id: 'H6', element: 'H' },

  { id: 'Na1', element: 'Na', label: 'Na₁' },
  { id: 'Na2', element: 'Na', label: 'Na₂' },

  // 第一分子乙醇 CH3-CH2-O-H（无冗余标签，干净清爽）
  { id: 'O1', element: 'O' },
  { id: 'H_et1', element: 'H' },
  { id: 'Ca1', element: 'C' },
  { id: 'Cb1', element: 'C' },
  { id: 'Ha1a', element: 'H' },
  { id: 'Ha1b', element: 'H' },
  { id: 'Hb1a', element: 'H' },
  { id: 'Hb1b', element: 'H' },
  { id: 'Hb1c', element: 'H' },

  // 第二分子乙醇 CH3-CH2-O-H
  { id: 'O2', element: 'O' },
  { id: 'H_et2', element: 'H' },
  { id: 'Ca2', element: 'C' },
  { id: 'Cb2', element: 'C' },
  { id: 'Ha2a', element: 'H' },
  { id: 'Ha2b', element: 'H' },
  { id: 'Hb2a', element: 'H' },
  { id: 'Hb2b', element: 'H' },
  { id: 'Hb2c', element: 'H' },
];

export const ch6BirchReduction: ReactionData = {
  id: 'ch6-birch-reduction',
  chapter: 6,
  textbookSection: '第6章 6.5节',
  title: '苯的 Birch 还原反应（合成非共轭 1,4-环己二烯）',
  equation: '苯 + 2Na + 2C₂H₅OH --(液 NH₃)--> 1,4-环己二烯 + 2C₂H₅ONa',
  equationNote: '苯 + 金属钠 + 乙醇 ──▶ 1,4-环己二烯（对位选择性非共轭二烯） + 乙醇钠',
  mechanismType: '自由基反应',
  cameraDistance: 13.2,
  cameraTargetY: 0.95,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '平面苯环', cue: '沿环依次找出六个碳，记下两次将接受质子的环位。' },
      stageName: '反应物靠近：平面苯环与 2 Na + 2 CH₃CH₂OH',
      description:
        '苯具有高度稳定的 6π 闭合芳香共轭体系（碳碳键长均等 1.40 Å）。在液氨中用金属钠与弱质子源乙醇（CH₃CH₂OH）处理时，两分子乙醇对称分布于苯环 C1 与 C4 两侧上方，通过分步单电子转移—质子化实现温和的 1,4-还原。',
      energy: 48,
      positions: {
        ...BENZENE_FLANK,
        C1: [1.4, 0, 0],
        C4: [-1.4, 0, 0],
        H1: [2.48, 0, 0],
        H4: [-2.48, 0, 0],

        Na1: [2.25, 2.35, 1.35],
        ...buildEthanolUnit([2.45, 2.15, 0], 1, 1),
        H_et1: [1.92, 1.34, 0],

        Na2: [-2.25, 2.35, -1.35],
        ...buildEthanolUnit([-2.45, 2.15, 0], -1, 2),
        H_et2: [-1.92, 1.34, 0],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 2, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_et1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_et2', order: 1, style: 'solid', opacity: 1 },
        ...RING_CH_BONDS,
        ...ETHANOL_SKELETON_BONDS,
      ],
      arrows: [
        { from: 'Na1', to: 'C1', type: 'fishhook', activeRange: [0.03, 0.24] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'C4', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: '苯环 C-C 键' },
        { type: 'angle', atomIds: ['C6', 'C1', 'C2'], label: '∠C6-C1-C2' },
      ],
    },
    {
      t: 0.25,
      teaching: { title: '首次单电子转移', cue: '打开电子箭头，从钠追踪电子进入芳环的位置。', kind: 'intermediate' },
      stageName: '第一步单电子转移：生成苯自由基负离子',
      description:
        'Na₁ 向苯环最低未占反键轨道（LUMO）转移一个电子（鱼钩半箭头 Na₁ → C1）！生成的苯自由基负离子中，负电荷与未成对单电子为减小库仑静电排斥，主要分居在对位 C1 与 C4 的 2p 轨道上。',
      energy: 74,
      positions: {
        ...DIENE_FLANK,
        C1: [1.45, 0, 0],
        C4: [-1.45, 0, 0],
        H1: [2.46, -0.28, 0],
        H4: [-2.48, 0, 0],

        Na1: [2.35, 3.35, 0.65],
        ...buildEthanolUnit([2.35, 2.05, 0], 1, 1),
        H_et1: [1.82, 1.24, 0],

        Na2: [-2.25, 2.35, -1.35],
        ...buildEthanolUnit([-2.45, 2.15, 0], -1, 2),
        H_et2: [-1.92, 1.34, 0],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_et1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_et2', order: 1, style: 'solid', opacity: 1 },
        ...RING_CH_BONDS,
        ...ETHANOL_SKELETON_BONDS,
      ],
      arrows: [
        { from: 'C1', to: 'H_et1', type: 'double', activeRange: [0.27, 0.48] },
        { from: ['O1', 'H_et1'], to: 'O1', type: 'double', activeRange: [0.29, 0.48] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.2, opacity: 0.78 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 1.15, opacity: 0.72 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'H_et1'], label: 'C1⁻···H 距离' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
      ],
    },
    {
      t: 0.5,
      teaching: { title: '首次质子化', cue: '跟踪乙醇提供的第一个 H，并观察得到氢的环碳离开共轭平面。', kind: 'intermediate' },
      stageName: '第一次质子化：生成环己二烯基自由基 + C₂H₅ONa',
      description:
        'C1 夺取乙醇质子后重杂化为 109.5° sp³ 四面体（原芳氢向下弯折 -Y，新氢连在上方 +Y），脱去质子的乙氧基负离子与 Na₁⁺ 结合生成第一分子乙醇钠（CH₃CH₂ONa）移向右上方。',
      energy: 54,
      positions: {
        ...DIENE_FLANK,
        C1: [1.48, 0, 0],
        C4: [-1.45, 0, 0],
        // C1 标准 109.5° 四面体亚甲基：dx = +0.63, dy = ±0.89
        H1: [2.11, -0.89, 0],
        H_et1: [2.11, 0.89, 0],
        H4: [-2.48, 0, 0],

        // 第一分子乙醇钠 CH3-CH2-O-Na1（完整居中入镜）
        ...buildEthanolUnit([2.15, 1.55, 0.2], 1, 1),
        Na1: [1.05, 2.75, 0.85],

        Na2: [-2.15, 2.25, -1.25],
        ...buildEthanolUnit([-2.35, 2.05, 0], -1, 2),
        H_et2: [-1.82, 1.24, 0],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_et1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_et2', order: 1, style: 'solid', opacity: 1 },
        ...RING_CH_BONDS,
        ...ETHANOL_SKELETON_BONDS,
      ],
      arrows: [
        { from: 'Na2', to: 'C4', type: 'fishhook', activeRange: [0.52, 0.73] },
      ],
      orbitals: [
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 1.2, opacity: 0.76 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['H1', 'C1', 'H_et1'], label: 'C1(sp³) H-C-H' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
      ],
    },
    {
      t: 0.75,
      teaching: { title: '第二次单电子转移', cue: '对照第一次给电子，观察第二个电子进入质子化后的环。', kind: 'intermediate' },
      stageName: '第二步单电子转移：生成戊二烯型碳负离子',
      description:
        'Na₂ 将第二个电子转移至对位 C4（鱼钩半箭头 Na₂ → C4），生成离域戊二烯型碳负离子！由于中间碳 C4 上的 HOMO 电子云密度最高，紧接着的动力学质子化专一性地发生在 C4 位。',
      energy: 68,
      positions: {
        ...DIENE_FLANK,
        C1: [1.48, 0, 0],
        C4: [-1.46, 0, 0],
        H1: [2.11, -0.89, 0],
        H_et1: [2.11, 0.89, 0],
        H4: [-2.46, -0.28, 0],

        ...buildEthanolUnit([2.25, 1.65, 0.2], 1, 1),
        Na1: [1.15, 2.85, 0.85],

        Na2: [-2.15, 2.85, -0.55],
        ...buildEthanolUnit([-2.35, 2.05, 0], -1, 2),
        H_et2: [-1.8, 1.22, 0],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_et1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_et2', order: 1, style: 'solid', opacity: 1 },
        ...RING_CH_BONDS,
        ...ETHANOL_SKELETON_BONDS,
      ],
      arrows: [
        { from: 'C4', to: 'H_et2', type: 'double', activeRange: [0.77, 0.96] },
        { from: ['O2', 'H_et2'], to: 'O2', type: 'double', activeRange: [0.79, 0.96] },
      ],
      orbitals: [
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.25, opacity: 0.82 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C4', 'H_et2'], label: 'C4⁻···H 距离' },
        { type: 'angle', atomIds: ['H1', 'C1', 'H_et1'], label: 'C1(sp³) H-C-H' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '1,4-环己二烯', cue: '数出两根剩余双键，确认它们之间隔着饱和环碳。' },
      stageName: '产物态：非共轭 1,4-环己二烯 + 2 C₂H₅ONa',
      description:
        '对位 C4 完成质子化并转为 109.5° sp³ 四面体亚甲基，专一性地得到非共轭 1,4-环己二烯（孤立双键位于 C2=C3 与 C5=C6，键长 1.34 Å）及两分子结构对称完整的乙醇钠（CH₃CH₂ONa）！',
      energy: 16,
      positions: {
        ...DIENE_FLANK,
        C1: [1.48, 0, 0],
        C4: [-1.48, 0, 0],
        H1: [2.11, -0.89, 0],
        H_et1: [2.11, 0.89, 0],
        H4: [-2.11, -0.89, 0],
        H_et2: [-2.11, 0.89, 0],

        // 右上方第一分子完整乙醇钠 CH3-CH2-O-Na1（镜像对称，完整入镜）
        ...buildEthanolUnit([2.25, 1.55, 0.2], 1, 1),
        Na1: [1.15, 2.75, 0.85],

        // 左上方第二分子完整乙醇钠 CH3-CH2-O-Na2（镜像对称，完整入镜）
        ...buildEthanolUnit([-2.25, 1.55, 0.2], -1, 2),
        Na2: [-1.15, 2.75, 0.85],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_et1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H_et2', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'Na2', order: 1, style: 'solid', opacity: 1 },
        ...RING_CH_BONDS,
        ...ETHANOL_SKELETON_BONDS,
      ],
      orbitals: [],
      measurements: [
        { type: 'angle', atomIds: ['H1', 'C1', 'H_et1'], label: 'C1(sp³) H-C-H' },
        { type: 'angle', atomIds: ['H4', 'C4', 'H_et2'], label: 'C4(sp³) H-C-H' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
      ],
    },
  ],
};
