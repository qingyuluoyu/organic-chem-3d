import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第9章 9.4节：频哪醇重排反应（Pinacol Rearrangement，王积涛教材第 273-274 页）
 * (CH3)2C(OH)-C(OH)(CH3)2 --(H+)--> CH3-CO-C(CH3)3 + H2O
 *
 * 严格空间防穿模与原子 100% 守恒设计：
 * - 4 个甲基共 12 个氢统一设置较小半径 radius: 0.22，避免遮挡中心碳骨架、空 2p 轨道与弯箭头
 * - C2 (左) 上待迁移甲基 C_mig 位于左上方 (+Y)，C3 (右) 上离去羟基 -O2H 位于右下方 (-Y)，呈 180° 反式共平面
 * - 脱水生成的 H2O 经外围上方圆弧绕行至左侧 O1 附近夺取质子生成 H3O+，与迁移甲基路径完全错开
 */

type Vec3 = [number, number, number];

function smallMethylH(
  mPos: Vec3,
  parentPos: Vec3,
  refDir: Vec3,
  prefix: string
): Record<string, Vec3> {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  const dot = refDir[0] * ux + refDir[1] * uy + refDir[2] * uz;
  let e1x = refDir[0] - dot * ux;
  let e1y = refDir[1] - dot * uy;
  let e1z = refDir[2] - dot * uz;
  let e1Len = Math.hypot(e1x, e1y, e1z);
  if (e1Len < 1e-4) {
    e1x = 0;
    e1y = 0;
    e1z = 1;
    const d2 = e1z * uz;
    e1x -= d2 * ux;
    e1y -= d2 * uy;
    e1z -= d2 * uz;
    e1Len = Math.hypot(e1x, e1y, e1z) || 1;
  }
  e1x /= e1Len;
  e1y /= e1Len;
  e1z /= e1z ? e1Len : 1;
  const normE1 = Math.hypot(e1x, e1y, e1z) || 1;
  e1x /= normE1;
  e1y /= normE1;
  e1z /= normE1;

  const e2x = uy * e1z - uz * e1y;
  const e2y = uz * e1x - ux * e1z;
  const e2z = ux * e1y - uy * e1x;

  const dAxial = 0.36;
  const rPerp = 1.01;
  const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  const pt = (a: number): Vec3 => [
    mPos[0] + ux * dAxial + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rPerp,
    mPos[1] + uy * dAxial + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rPerp,
    mPos[2] + uz * dAxial + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rPerp,
  ];

  return {
    [`${prefix}a`]: pt(angles[0]),
    [`${prefix}b`]: pt(angles[1]),
    [`${prefix}c`]: pt(angles[2]),
  };
}

const METHYL_CH_BONDS = [
  { from: 'C2', to: 'Cm1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'Cm3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'Cm3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_mig', to: 'Hga', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_mig', to: 'Hgb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_mig', to: 'Hgc', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm1', to: 'H1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm1', to: 'H1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm1', to: 'H1c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3a', to: 'H3aa', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3a', to: 'H3ab', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3a', to: 'H3ac', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3b', to: 'H3ba', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3b', to: 'H3bb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Cm3b', to: 'H3bc', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  { id: 'C2', element: 'C', label: 'C2' },
  { id: 'C3', element: 'C', label: 'C3' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'H1', element: 'H' },
  { id: 'O2', element: 'O', label: 'O₂' },
  { id: 'H2', element: 'H' },
  { id: 'H_cat', element: 'H', label: 'H⁺' },

  // 4 个甲基碳
  { id: 'C_mig', element: 'C', label: 'CH₃(迁移)' },
  { id: 'Cm1', element: 'C' },
  { id: 'Cm3a', element: 'C' },
  { id: 'Cm3b', element: 'C' },

  // 12 个小半径甲基氢 (radius: 0.22)
  { id: 'Hga', element: 'H', radius: 0.22 },
  { id: 'Hgb', element: 'H', radius: 0.22 },
  { id: 'Hgc', element: 'H', radius: 0.22 },
  { id: 'H1a', element: 'H', radius: 0.22 },
  { id: 'H1b', element: 'H', radius: 0.22 },
  { id: 'H1c', element: 'H', radius: 0.22 },
  { id: 'H3aa', element: 'H', radius: 0.22 },
  { id: 'H3ab', element: 'H', radius: 0.22 },
  { id: 'H3ac', element: 'H', radius: 0.22 },
  { id: 'H3ba', element: 'H', radius: 0.22 },
  { id: 'H3bb', element: 'H', radius: 0.22 },
  { id: 'H3bc', element: 'H', radius: 0.22 },
];

export const ch9PinacolRearrangement: ReactionData = {
  id: 'ch9-pinacol-rearrangement',
  chapter: 9,
  textbookSection: '第9章 9.4节',
  title: '频哪醇重排反应（Pinacol Rearrangement）',
  equation: '(CH₃)₂C(OH)-C(OH)(CH₃)₂ --(H⁺)--> CH₃-CO-C(CH₃)₃ + H₂O',
  equationNote: '频哪醇（邻二醇） ──▶ 频哪酮（3,3-二甲基-2-丁酮，1,2-重排酮产物） + 水',
  mechanismType: '重排反应',
  cameraDistance: 10.6,
  cameraTargetY: 0.25,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '寻找迁移甲基', cue: '在相邻的两个羟基碳上，分别找出将离去的羟基和对侧待迁移甲基。' },
      stageName: '反应物靠近：频哪醇反式共平面构象 + H⁺',
      description:
        '频哪醇（2,3-二甲基-2,3-丁二醇）在酸催化下发生重排。中心 C2–C3 键沿水平轴排布：右侧待离去的 -O₂H 位于右下方（-Y），左侧待迁移甲基 C_mig 位于左上方（+Y），二者呈完美的反式共平面排布；催化质子 H⁺ 靠近右侧羟基氧 O₂。',
      energy: 40,
      positions: {
        C2: [-0.78, 0, 0],
        C3: [0.78, 0, 0],
        O1: [-1.32, -0.72, -1.12],
        H1: [-2.26, -0.58, -1.25],

        O2: [1.32, -1.32, 0],
        H2: [2.28, -1.24, 0],
        H_cat: [2.15, -2.55, 0],

        C_mig: [-1.29, 1.45, 0],
        ...smallMethylH([-1.29, 1.45, 0], [-0.78, 0, 0], [1, 0, 0], 'Hg'),
        Cm1: [-1.32, -0.68, 1.26],
        ...smallMethylH([-1.32, -0.68, 1.26], [-0.78, 0, 0], [1, 0, 0], 'H1'),
        Cm3a: [1.32, 0.72, 1.25],
        ...smallMethylH([1.32, 0.72, 1.25], [0.78, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.32, 0.72, -1.25],
        ...smallMethylH([1.32, 0.72, -1.25], [0.78, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: 'O2', to: 'H_cat', type: 'double', activeRange: [0.02, 0.17] },
      ],
      orbitals: [
        { atomId: 'O2', type: 'sp3', axis: [0.5, -0.86, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C3', 'O2'], label: 'C3-OH 键长' },
        { type: 'angle', atomIds: ['C_mig', 'C2', 'C3'], label: '∠CH₃-C2-C3' },
      ],
    },
    {
      t: 0.18,
      teaching: { title: '羟基获得质子', cue: '找出有两个氢的氧，并继续追踪它将从哪一根 C–O 键离开。', kind: 'intermediate' },
      stageName: '质子化：形成钅羊盐中间体 (-OH₂⁺)',
      description:
        '不良离去基团 -OH 接受质子转化为极佳的中性离去基团 -O₂H₂⁺（钅羊盐），C3-O₂ 共价键受强吸电子诱导而显著极化削弱。',
      energy: 50,
      positions: {
        C2: [-0.78, 0, 0],
        C3: [0.78, 0, 0],
        O1: [-1.32, -0.72, -1.12],
        H1: [-2.26, -0.58, -1.25],

        O2: [1.38, -1.42, 0],
        H2: [2.32, -1.22, 0.42],
        H_cat: [1.62, -2.28, -0.38],

        C_mig: [-1.29, 1.45, 0],
        ...smallMethylH([-1.29, 1.45, 0], [-0.78, 0, 0], [1, 0, 0], 'Hg'),
        Cm1: [-1.32, -0.68, 1.26],
        ...smallMethylH([-1.32, -0.68, 1.26], [-0.78, 0, 0], [1, 0, 0], 'H1'),
        Cm3a: [1.35, 0.68, 1.26],
        ...smallMethylH([1.35, 0.68, 1.26], [0.78, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.35, 0.68, -1.26],
        ...smallMethylH([1.35, 0.68, -1.26], [0.78, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 1, style: 'solid', opacity: 0.88 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.2, 0.44] },
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C3', 'O2'], label: 'C3-OH₂⁺ 键长' },
      ],
    },
    {
      t: 0.34,
      teaching: { title: '水离去 ‡', cue: '观察质子化羟基与碳之间拉长的键，同时确认另一侧羟基仍相连。', kind: 'transition' },
      stageName: '异裂脱水过渡态 TS1（决速步最高能垒）',
      description:
        'C3-O₂ 键发生异裂拉长（双电子弯箭头 [C3, O₂] → O₂），水分子开始向右下方脱离，C3 上的两个甲基逐渐向水平面展开，对应全过程最高能垒（E = 82）。',
      energy: 82,
      positions: {
        C2: [-0.78, 0, 0],
        C3: [0.76, 0, 0],
        O1: [-1.35, -0.62, -1.12],
        H1: [-2.28, -0.45, -1.25],

        O2: [2.15, -1.95, 0],
        H2: [3.08, -1.72, 0.45],
        H_cat: [2.32, -2.85, -0.35],

        C_mig: [-1.24, 1.46, 0],
        ...smallMethylH([-1.24, 1.46, 0], [-0.78, 0, 0], [1, 0, 0], 'Hg'),
        Cm1: [-1.35, -0.68, 1.24],
        ...smallMethylH([-1.35, -0.68, 1.24], [-0.78, 0, 0], [1, 0, 0], 'H1'),
        Cm3a: [1.46, 0.32, 1.3],
        ...smallMethylH([1.46, 0.32, 1.3], [0.76, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.46, 0.32, -1.3],
        ...smallMethylH([1.46, 0.32, -1.3], [0.76, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.2, 0.44] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C3', 'O2'], label: 'C3···OH₂ 断键' },
        { type: 'angle', atomIds: ['C2', 'C3', 'Cm3a'], label: 'C3 展平键角' },
      ],
    },
    {
      t: 0.48,
      teaching: { title: '正离子构型', cue: '定位失去水的碳，再打开轨道查看空 p 轨道与待迁移键的相对方向。', kind: 'intermediate' },
      stageName: '叔碳正离子中间体 (sp² 平面 120.0°)',
      description:
        '中性 H₂O 向右下方完全离去，形成叔碳正离子中间体！此时 C3 呈标准 sp² 平面三角形构型（键角 120.0°），竖直空 2p 轨道与左侧邻位 C2–CH₃ σ 键平行共面，立即触发重排。',
      energy: 60,
      positions: {
        C2: [-0.78, 0, 0],
        C3: [0.76, 0, 0],
        O1: [-1.42, -0.35, -1.16],
        H1: [-2.35, -0.15, -1.25],

        // H2O 在右下方完全脱离
        O2: [3.15, -2.15, 0.55],
        H2: [4.05, -1.88, 0.82],
        H_cat: [3.28, -3.08, 0.35],

        C_mig: [-1.18, 1.48, 0],
        ...smallMethylH([-1.18, 1.48, 0], [-0.78, 0, 0], [1, 0, 0], 'Hg'),
        Cm1: [-1.38, -0.68, 1.2],
        ...smallMethylH([-1.38, -0.68, 1.2], [-0.78, 0, 0], [1, 0, 0], 'H1'),
        // C3 标准 120.0° sp2 平面三角形 (C2 [-1.54,0,0], Cm3a/b [+0.77, 0, ±1.334])
        Cm3a: [1.53, 0, 1.334],
        ...smallMethylH([1.53, 0, 1.334], [0.76, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.53, 0, -1.334],
        ...smallMethylH([1.53, 0, -1.334], [0.76, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: ['C2', 'C_mig'], to: 'C3', type: 'double', activeRange: [0.5, 0.78] },
        { from: 'O1', to: ['C2', 'O1'], type: 'double', activeRange: [0.52, 0.78] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.24, opacity: 0.8 },
        { atomId: 'O1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['C2', 'C3', 'Cm3a'], label: 'C3⁺(sp²) 键角' },
        { type: 'distance', atomIds: ['C3', 'C_mig'], label: 'C3⁺···CH₃ 距离' },
      ],
    },
    {
      t: 0.66,
      teaching: { title: '甲基迁移 ‡', cue: '追踪桥接的同一个甲基，同时观察保留的氧开始与碳形成双键。', kind: 'transition' },
      stageName: '1,2-甲基迁移桥式过渡态 TS2（氧孤对推电子协同驱动）',
      description:
        '频哪醇重排的核心驱动力：不仅甲基带电子对沿 C2–C3 正上方（+Y）向 C3 空 p 轨道迁移（弯箭头 [C2, C_mig] → C3），更重要的是左侧羟基氧 O₁ 的孤对电子同步推向 C2=O₁ 成双键（弯箭头 O₁ → [C2, O₁]），使正电荷转移到能够满足八隅体结构的氧原子上！同时水分子沿前外侧圆弧绕向左侧。',
      energy: 74,
      positions: {
        C2: [-0.75, 0, 0],
        C3: [0.76, 0, 0],
        O1: [-1.42, 0.65, -0.92],
        H1: [-2.36, 0.88, -0.95],

        // H2O 沿前上方外围大圆弧 (z = +2.85) 安全绕行，与中心分子零交叉
        O2: [0.65, 2.55, 2.85],
        H2: [1.55, 2.85, 3.05],
        H_cat: [0.45, 1.72, 3.32],

        // 桥接在 C2-C3 正上方
        C_mig: [0.0, 1.52, 0],
        ...smallMethylH([0.0, 1.52, 0], [0, 0, 0], [0, 1, 0], 'Hg'),
        Cm1: [-1.46, -1.05, 0.78],
        ...smallMethylH([-1.46, -1.05, 0.78], [-0.75, 0, 0], [1, 0, 0], 'H1'),
        Cm3a: [1.42, -0.38, 1.28],
        ...smallMethylH([1.42, -0.38, 1.28], [0.76, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.42, -0.38, -1.28],
        ...smallMethylH([1.42, -0.38, -1.28], [0.76, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_mig', order: 1, style: 'dashed', opacity: 0.58 },
        { from: 'C3', to: 'C_mig', order: 1, style: 'dashed', opacity: 0.62 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: ['C2', 'C_mig'], to: 'C3', type: 'double', activeRange: [0.5, 0.78] },
        { from: 'O1', to: ['C2', 'O1'], type: 'double', activeRange: [0.52, 0.78] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C_mig'], label: 'C2···CH₃ 断键' },
        { type: 'distance', atomIds: ['C3', 'C_mig'], label: 'C3···CH₃ 成键' },
      ],
    },
    {
      t: 0.82,
      teaching: { title: '质子化羰基', cue: '确认迁移甲基的新位置，并找出仍连在羰基氧上的氢。', kind: 'intermediate' },
      stageName: '质子化频哪酮中间体 (八隅体稳态碳氧双键)',
      description:
        '甲基迁移到位！形成所有重原子均满足八隅体结构的质子化羰基中间体 CH₃-C(=O⁺H)-C(CH₃)₃（能量显著低于叔碳正离子）：C2 变为 sp² 平面构型，C3 恢复 109.5° sp³ 叔丁基四面体；绕行至左上方外围的水分子准备夺回催化质子。',
      energy: 42,
      positions: {
        C2: [-0.76, 0, 0],
        C3: [0.78, 0, 0],
        O1: [-1.42, 1.08, 0],
        H1: [-2.35, 1.28, 0],

        // H2O 到达左上方对准 H1
        O2: [-2.55, 2.35, 0.15],
        H2: [-3.35, 1.98, 0.52],
        H_cat: [-2.78, 3.25, -0.15],

        C_mig: [1.29, 1.45, 0],
        ...smallMethylH([1.29, 1.45, 0], [0.78, 0, 0], [-1, 0, 0], 'Hg'),
        Cm1: [-1.52, -1.32, 0],
        ...smallMethylH([-1.52, -1.32, 0], [-0.76, 0, 0], [1, 0, 0], 'H1'),
        Cm3a: [1.29, -0.72, 1.26],
        ...smallMethylH([1.29, -0.72, 1.26], [0.78, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.29, -0.72, -1.26],
        ...smallMethylH([1.29, -0.72, -1.26], [0.78, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      arrows: [
        { from: 'O2', to: 'H1', type: 'double', activeRange: [0.83, 0.97] },
        { from: ['O1', 'H1'], to: 'O1', type: 'double', activeRange: [0.85, 0.97] },
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'O1'], label: 'C=O⁺H 双键' },
        { type: 'angle', atomIds: ['O1', 'C2', 'C3'], label: '∠O=C2-C3' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '频哪酮产物', cue: '核对最终 C=O 所在碳与迁移后碳骨架，并辨认再生的酸。' },
      stageName: '最终产物：频哪酮 (3,3-二甲基-2-丁酮) + H₃O⁺',
      description:
        '水分子夺去质子再生酸催化剂 H₃O⁺，得到热力学极为稳定的酮产物——频哪酮！强碳氧双键（C=O 键能 ~750 kJ/mol）的形成提供了整条碳正离子骨架重排的根本热力学驱动力。',
      energy: 14,
      positions: {
        C2: [-0.76, 0, 0],
        C3: [0.78, 0, 0],
        // 标准 120.0° sp2 羰基 C2=O1 (键长 1.22 Å)
        O1: [-1.37, 1.056, 0],
        Cm1: [-1.52, -1.316, 0],
        ...smallMethylH([-1.52, -1.316, 0], [-0.76, 0, 0], [1, 0, 0], 'H1'),

        // 左上方离去的 H3O+ (紧凑同框，原子总数 100% 守恒)
        O2: [-2.35, 2.45, 0],
        H1: [-1.72, 1.72, 0],
        H2: [-3.18, 2.02, 0.42],
        H_cat: [-2.48, 3.32, -0.38],

        // 右侧标准 109.5° sp3 叔丁基
        C_mig: [1.29, 1.45, 0],
        ...smallMethylH([1.29, 1.45, 0], [0.78, 0, 0], [-1, 0, 0], 'Hg'),
        Cm3a: [1.29, -0.72, 1.26],
        ...smallMethylH([1.29, -0.72, 1.26], [0.78, 0, 0], [-1, 0, 0], 'H3a'),
        Cm3b: [1.29, -0.72, -1.26],
        ...smallMethylH([1.29, -0.72, -1.26], [0.78, 0, 0], [-1, 0, 0], 'H3b'),
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_mig', order: 1, style: 'solid', opacity: 1 },
        ...METHYL_CH_BONDS,
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'O1'], label: 'C=O 羰基键长' },
        { type: 'angle', atomIds: ['O1', 'C2', 'C3'], label: '∠O=C2-C3' },
        { type: 'angle', atomIds: ['C2', 'C3', 'C_mig'], label: '叔丁基键角' },
      ],
    },
  ],
};
