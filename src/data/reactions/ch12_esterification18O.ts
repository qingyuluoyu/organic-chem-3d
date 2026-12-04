import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 跨册经典基础精选：乙酸与乙醇的酯化反应（¹⁸O 同位素示踪法）
 * CH3COOH + CH3CH2¹⁸OH ⇌ CH3CO¹⁸OCH2CH3 + H2O (浓 H2SO4, △)
 *
 * 严格遵循「酸脱羟基、醇脱氢」加成-消除（AAC2）机理与原子守恒（共 17 个原子）：
 * - 乙酸 (8 原子)：C_ac, O_carb(=O), O_oh(普通红 -OH), H_oh, C_me, H_m1~3
 * - ¹⁸O-乙醇 (9 原子)：O18(琥珀金发光圆环 ¹⁸O), H_et(醇羟基氢), C_e1, H_e1a~b, C_e2, H_e2a~c
 * - 最终琥珀金 ¹⁸O 100% 保留在乙酸乙酯中，乙酸脱下的普通红 -OH 与乙醇脱下的 H 结合为不含 ¹⁸O 的普通水 H₂O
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

function methyleneH(cPos: Vec3, prevPos: Vec3, nextPos: Vec3, prefix: string): Record<string, Vec3> {
  const v1 = [prevPos[0] - cPos[0], prevPos[1] - cPos[1], prevPos[2] - cPos[2]];
  const v2 = [nextPos[0] - cPos[0], nextPos[1] - cPos[1], nextPos[2] - cPos[2]];
  const l1 = Math.hypot(v1[0], v1[1], v1[2]) || 1;
  const l2 = Math.hypot(v2[0], v2[1], v2[2]) || 1;
  const u1 = [v1[0] / l1, v1[1] / l1, v1[2] / l1];
  const u2 = [v2[0] / l2, v2[1] / l2, v2[2] / l2];

  // 指向远离 C-C-O 夹角的外侧角平分线反方向
  let bx = -(u1[0] + u2[0]);
  let by = -(u1[1] + u2[1]);
  let bz = -(u1[2] + u2[2]);
  const bl = Math.hypot(bx, by, bz) || 1;
  bx /= bl;
  by /= bl;
  bz /= bl;

  // 垂直于 O-C-C 平面的法向量
  let nx = u1[1] * u2[2] - u1[2] * u2[1];
  let ny = u1[2] * u2[0] - u1[0] * u2[2];
  let nz = u1[0] * u2[1] - u1[1] * u2[0];
  const nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl;
  ny /= nl;
  nz /= nl;

  const cosHalf = 0.62;
  const sinHalf = 0.88;
  return {
    [`${prefix}a`]: [
      cPos[0] + bx * cosHalf + nx * sinHalf,
      cPos[1] + by * cosHalf + ny * sinHalf,
      cPos[2] + bz * cosHalf + nz * sinHalf,
    ],
    [`${prefix}b`]: [
      cPos[0] + bx * cosHalf - nx * sinHalf,
      cPos[1] + by * cosHalf - ny * sinHalf,
      cPos[2] + bz * cosHalf - nz * sinHalf,
    ],
  };
}

const STATIC_BONDS = [
  { from: 'C_ac', to: 'C_me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_ma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mc', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_oh', to: 'H_oh', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O18', to: 'C_e1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'H_e1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'H_e1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e1', to: 'C_e2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e2', to: 'H_e2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e2', to: 'H_e2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_e2', to: 'H_e2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  // 乙酸 CH3COOH
  { id: 'C_ac', element: 'C', label: '羧基C' },
  { id: 'O_carb', element: 'O', label: '=O' },
  { id: 'O_oh', element: 'O', label: '酸-OH' },
  { id: 'H_oh', element: 'H' },
  { id: 'C_me', element: 'C' },
  { id: 'H_ma', element: 'H', radius: 0.22 },
  { id: 'H_mb', element: 'H', radius: 0.22 },
  { id: 'H_mc', element: 'H', radius: 0.22 },

  // ¹⁸O 同位素示踪乙醇 CH3CH2¹⁸OH
  {
    id: 'O18',
    element: 'O',
    isotopeTag: '¹⁸O',
    label: '醇氧',
    highlightColor: '#f59e0b',
    showHalo: true,
  },
  { id: 'H_et', element: 'H', label: '醇-H' },
  { id: 'C_e1', element: 'C' },
  { id: 'H_e1a', element: 'H', radius: 0.22 },
  { id: 'H_e1b', element: 'H', radius: 0.22 },
  { id: 'C_e2', element: 'C' },
  { id: 'H_e2a', element: 'H', radius: 0.22 },
  { id: 'H_e2b', element: 'H', radius: 0.22 },
  { id: 'H_e2c', element: 'H', radius: 0.22 },
];

export const ch12Esterification18O: ReactionData = {
  id: 'ext-esterification-18o',
  chapter: 14,
  textbookSection: '第14章 14.3节',
  title: '乙酸与乙醇酯化反应（¹⁸O 同位素示踪）',
  equation: 'CH₃COOH + CH₃CH₂¹⁸OH --(浓H₂SO₄, △)--> CH₃CO¹⁸OCH₂CH₃ + H₂O',
  equationNote: '乙酸 + ¹⁸O-标记乙醇 ──▶ ¹⁸O-乙酸乙酯（酸脱羟基、醇脱氢） + 普通水 H₂O',
  mechanismType: '亲核酰基取代',
  cameraDistance: 9.4,
  cameraTargetY: -0.2,
  atoms: ATOMS,
  basicTeaching: {
    title: '乙酸与乙醇的酯化反应（¹⁸O 同位素示踪法）',
    ruleSummary:
      '核心规律：「酸脱羟基、醇脱氢」—— 乙酸脱去整个普通红色 -OH，乙醇仅脱去羟基上的 -H，二者结合成不含 ¹⁸O 的普通水 H₂O；琥珀金高亮的 ¹⁸O 全部进入乙酸乙酯中！',
    bondHints:
      '断键：乙酸断裂 C—OH 碳氧单键，乙醇断裂 ¹⁸O—H 氧氢键 ｜ 成键：羧基碳与乙醇 ¹⁸O 形成新酯键 C—¹⁸O，脱下的 -OH 与 -H 结合为 H₂O',
    simplifiedSteps: [
      '第 1 步（反应物靠近）：左侧是乙酸（含普通红色 -OH），右前方靠近的是用琥珀金光环标记了 ¹⁸O 的乙醇（CH₃CH₂¹⁸OH）。',
      '第 2 步（进攻羧基碳）：在浓硫酸活化下，乙醇中带琥珀金光环的 ¹⁸O 主动靠近并连接乙酸的中心碳原子，C=O 双键打开一条键。',
      '第 3 步（四面体过渡连接）：中心碳原子暂时同时连着乙酸原本的红色 -OH 和乙醇带进来的琥珀金 -¹⁸OCH₂CH₃。',
      '第 4 步（酸脱羟基、醇脱氢）：关键断键时刻！乙酸的红色 -OH 整团断开，抓走乙醇 ¹⁸O 上脱下的 H 原子；而琥珀金 ¹⁸O 牢牢留在碳链上！',
      '第 5 步（产物生成）：琥珀金 ¹⁸O 100% 留在新生成的乙酸乙酯（CH₃CO¹⁸OCH₂CH₃）中，下方脱离的水分子（H₂O）只含普通红色氧原子！',
    ],
  },
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '找同位素氧', cue: '在乙醇一侧找出标有 ¹⁸O 的高亮氧，和乙酸中的氧区分开。' },
      stageName: '反应物态：乙酸 (-OH) 与示踪乙醇 (-¹⁸OH) 靠近',
      description:
        '同位素示踪实验起点：乙酸分子中含有普通 ¹⁶O 羟基（红色球体），乙醇分子中的羟基氧使用重氧同位素 ¹⁸O 标记（琥珀金球体 + 3D 发光环）。乙醇的 ¹⁸O 孤对电子对准缺电子的乙酸羰基碳准备发起亲核进攻。',
      energy: 22,
      positions: {
        C_ac: [-0.6, 0.0, 0.0],
        O_carb: [-0.6, 1.22, 0.0],
        C_me: [-1.92, -0.74, 0.0],
        ...methylH([-1.92, -0.74, 0.0], [-0.6, 0.0, 0.0], 'H_m'),
        O_oh: [0.56, -0.68, 0.0],
        H_oh: [0.52, -1.64, 0.0],

        O18: [0.65, 0.35, 2.35],
        H_et: [0.88, -0.46, 1.88],
        C_e1: [1.82, 0.95, 2.92],
        ...methyleneH([1.82, 0.95, 2.92], [0.65, 0.35, 2.35], [2.82, 1.26, 1.82], 'H_e1'),
        C_e2: [2.82, 1.26, 1.82],
        ...methylH([2.82, 1.26, 1.82], [1.82, 0.95, 2.92], 'H_e2'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O18', to: 'H_et', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O18', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: 'O18', to: 'C_ac', type: 'double', activeRange: [0.03, 0.45], curveHeight: 0.75 },
        { from: ['C_ac', 'O_carb'], to: 'O_carb', type: 'double', activeRange: [0.06, 0.45] },
      ],
      orbitals: [
        { atomId: 'C_ac', type: 'p', axis: [0.35, 0.15, 0.92], invertPhase: false, scale: 1.05, opacity: 0.65 },
        { atomId: 'O18', type: 'sp3', axis: [-0.42, -0.15, -0.89], invertPhase: false, scale: 0.92, opacity: 0.58 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_ac', 'O18'],
          label: 'C···¹⁸O 进攻距离',
          labelOffset: [-0.35, 0.55, 0.2],
        },
        {
          type: 'distance',
          atomIds: ['C_ac', 'O_oh'],
          label: '乙酸 C-OH',
          labelOffset: [-0.25, -0.52, -0.35],
        },
      ],
    },
    {
      t: 0.25,
      teaching: { title: '标记氧进攻 ‡', cue: '保持注视 ¹⁸O，跟踪它与乙酸羰基碳之间开始形成的键。', kind: 'transition' },
      stageName: '亲核进攻过渡态 TS1：¹⁸O 孤对电子进攻羰基碳',
      description:
        '遵循羧酸亲核酰基取代的「加成-消除（AAC2）」机理第一步：乙醇的 ¹⁸O 携带孤对电子进攻乙酸羧基碳 C_ac，C=O π 键电子云向羰基氧偏移，中心碳开始由 sp² 平面向 sp³ 四面体构型转变。',
      energy: 82,
      positions: {
        C_ac: [-0.55, 0.0, 0.18],
        O_carb: [-0.66, 1.26, -0.08],
        C_me: [-1.88, -0.72, -0.18],
        ...methylH([-1.88, -0.72, -0.18], [-0.55, 0.0, 0.18], 'H_m'),
        O_oh: [0.58, -0.68, -0.22],
        H_oh: [0.54, -1.64, -0.22],

        O18: [0.38, 0.25, 1.72],
        H_et: [0.72, -0.54, 1.22],
        C_e1: [1.58, 0.82, 2.28],
        ...methyleneH([1.58, 0.82, 2.28], [0.38, 0.25, 1.72], [2.62, 1.15, 1.22], 'H_e1'),
        C_e2: [2.62, 1.15, 1.22],
        ...methylH([2.62, 1.15, 1.22], [1.58, 0.82, 2.28], 'H_e2'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C_ac', to: 'O_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O18', to: 'H_et', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O18', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: 'O18', to: 'C_ac', type: 'double', activeRange: [0.03, 0.45], curveHeight: 0.75 },
        { from: ['C_ac', 'O_carb'], to: 'O_carb', type: 'double', activeRange: [0.06, 0.45] },
      ],
      orbitals: [
        { atomId: 'C_ac', type: 'sp3', axis: [0.45, 0.15, 0.88], invertPhase: false, scale: 0.98, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_ac', 'O18'],
          label: 'C···¹⁸O 成键中',
          labelOffset: [-0.35, 0.55, 0.2],
        },
        {
          type: 'angle',
          atomIds: ['O_carb', 'C_ac', 'O18'],
          label: '∠O-C-¹⁸O',
          labelOffset: [0.35, 0.65, 0.2],
        },
      ],
    },
    {
      t: 0.5,
      teaching: { title: '四面体中间体', cue: '检查同位素氧是否仍连着乙基，且已经连接到酰基碳。', kind: 'intermediate' },
      stageName: '四面体中间体：中心碳同时连接 -OH 与 -¹⁸OCH₂CH₃',
      description:
        '形成 sp³ 杂化的四面体中间体！此时中心碳原子同时连接着乙酸原有的普通红色羟基（-OH）和乙醇引入的琥珀金标记烷氧基（-¹⁸OCH₂CH₃）。紧接着在酸催化质子重排下，乙醇带入的 H 转向邻近的普通 -OH。',
      energy: 48,
      positions: {
        C_ac: [-0.5, 0.0, 0.25],
        O_carb: [-0.72, 1.32, -0.12],
        C_me: [-1.78, -0.68, -0.28],
        ...methylH([-1.78, -0.68, -0.28], [-0.5, 0.0, 0.25], 'H_m'),
        O_oh: [0.62, -0.68, -0.35],
        H_oh: [0.58, -1.64, -0.38],

        O18: [0.22, 0.18, 1.48],
        H_et: [0.68, -0.58, 1.08],
        C_e1: [1.42, 0.72, 2.04],
        ...methyleneH([1.42, 0.72, 2.04], [0.22, 0.18, 1.48], [2.52, 1.02, 1.04], 'H_e1'),
        C_e2: [2.52, 1.02, 1.04],
        ...methylH([2.52, 1.02, 1.04], [1.42, 0.72, 2.04], 'H_e2'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O18', order: 1, style: 'solid', opacity: 1 },
        { from: 'O18', to: 'H_et', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_carb', to: ['C_ac', 'O_carb'], type: 'double', activeRange: [0.54, 0.94] },
        { from: ['C_ac', 'O_oh'], to: 'O_oh', type: 'double', activeRange: [0.56, 0.94], curveHeight: 0.65 },
        { from: 'O_oh', to: 'H_et', type: 'double', activeRange: [0.56, 0.94], curveHeight: 0.65 },
        { from: ['O18', 'H_et'], to: 'O18', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
      ],
      orbitals: [
        { atomId: 'O_carb', type: 'sp3', axis: [-0.3, 0.95, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_ac', 'O18'],
          label: 'C-¹⁸O 单键',
          labelOffset: [-0.55, 0.35, 0.45],
        },
        {
          type: 'distance',
          atomIds: ['C_ac', 'O_oh'],
          label: 'C-OH 单键',
          labelOffset: [0.55, -0.25, -0.45],
        },
      ],
    },
    {
      t: 0.76,
      teaching: { title: '脱水过渡态 ‡', cue: '分别追踪离去水的氧与 ¹⁸O，看哪一个远离酰基中心。', kind: 'transition' },
      stageName: '消除脱水过渡态 TS2：酸脱羟基 (-OH)、醇脱氢 (-H)',
      description:
        '同位素示踪揭晓断键真相：羰基双键重建的同时，断裂的是乙酸原有的 C—OH 键（酸脱羟基），以及乙醇 ¹⁸O—H 键（醇脱氢）！普通红色氧原子带着羟基与醇脱下的 H⁺ 结合成水离去，而 C—¹⁸O 键完好保留！',
      energy: 78,
      positions: {
        C_ac: [-0.58, 0.08, 0.28],
        O_carb: [-0.68, 1.32, 0.12],
        C_me: [-1.88, -0.62, -0.05],
        ...methylH([-1.88, -0.62, -0.05], [-0.58, 0.08, 0.28], 'H_m'),

        O18: [0.42, -0.22, 1.22],
        C_e1: [1.68, 0.32, 1.66],
        ...methyleneH([1.68, 0.32, 1.66], [0.42, -0.22, 1.22], [2.75, 0.35, 0.58], 'H_e1'),
        C_e2: [2.75, 0.35, 0.58],
        ...methylH([2.75, 0.35, 0.58], [1.68, 0.32, 1.66], 'H_e2'),

        // 脱离结合中的普通水分子 (O_oh + H_oh + H_et)
        O_oh: [0.92, -1.42, -0.45],
        H_oh: [0.75, -2.36, -0.35],
        H_et: [0.78, -0.98, 0.58],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'dashed', opacity: 0.88 },
        { from: 'C_ac', to: 'O18', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O_oh', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'O18', to: 'H_et', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'O_oh', to: 'H_et', order: 1, style: 'dashed', opacity: 0.72 },
      ],
      arrows: [
        { from: 'O_carb', to: ['C_ac', 'O_carb'], type: 'double', activeRange: [0.54, 0.94] },
        { from: ['C_ac', 'O_oh'], to: 'O_oh', type: 'double', activeRange: [0.56, 0.94], curveHeight: 0.65 },
        { from: 'O_oh', to: 'H_et', type: 'double', activeRange: [0.56, 0.94], curveHeight: 0.65 },
        { from: ['O18', 'H_et'], to: 'O18', type: 'double', activeRange: [0.58, 0.94], curveHeight: 0.6 },
      ],
      orbitals: [
        { atomId: 'C_ac', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_ac', 'O_oh'],
          label: 'C···OH 断键',
          labelOffset: [-0.65, -0.35, -0.25],
        },
        {
          type: 'distance',
          atomIds: ['O_oh', 'H_et'],
          label: 'HO···H 成水',
          labelOffset: [0.95, -0.15, 0.1],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '示踪产物', cue: '在乙酸乙酯中找到 ¹⁸O，确认模型里离开的水没有该示踪标记。' },
      stageName: '产物分离态：含 ¹⁸O 的乙酸乙酯 + 不含 ¹⁸O 的普通水 H₂O',
      description:
        '反应完成！上方生成平面酯基构型的乙酸乙酯（CH₃CO¹⁸OCH₂CH₃），带琥珀金发光圆环的 ¹⁸O 100% 嵌入酯键桥氧位置；下方分离出的水分子（H₂O）仅包含来自乙酸的普通红色氧原子，无可辩驳地证实了「酸脱羟基、醇脱氢」规律！',
      energy: 14,
      positions: {
        // 平面酯基构型 CH3-C(=O)-¹⁸O-CH2-CH3
        C_ac: [-0.68, 0.35, 0.15],
        O_carb: [-0.68, 1.57, 0.15],
        C_me: [-1.98, -0.4, 0.15],
        ...methylH([-1.98, -0.4, 0.15], [-0.68, 0.35, 0.15], 'H_m'),

        O18: [0.48, -0.32, 0.15],
        C_e1: [1.76, 0.32, 0.15],
        ...methyleneH([1.76, 0.32, 0.15], [0.48, -0.32, 0.15], [2.88, -0.7, 0.15], 'H_e1'),
        C_e2: [2.88, -0.7, 0.15],
        ...methylH([2.88, -0.7, 0.15], [1.76, 0.32, 0.15], 'H_e2'),

        // 下方独立分离的不含 ¹⁸O 的普通 H2O (104.5°, O-H = 0.96 Å)
        O_oh: [0.55, -2.45, -0.25],
        H_oh: [-0.15, -3.1, -0.32],
        H_et: [1.38, -2.93, -0.18],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C_ac', to: 'O_carb', order: 2, style: 'solid', opacity: 1 },
        { from: 'C_ac', to: 'O18', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_oh', to: 'H_et', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C_ac', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'O_carb', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C_ac', 'O18'],
          label: '酯键 C-¹⁸O',
          labelOffset: [-0.25, -0.58, 0.25],
        },
        {
          type: 'angle',
          atomIds: ['C_ac', 'O18', 'C_e1'],
          label: '∠C-¹⁸O-C',
          labelOffset: [0.1, 0.65, 0.2],
        },
        {
          type: 'angle',
          atomIds: ['H_oh', 'O_oh', 'H_et'],
          label: '普通 H₂O 键角',
          labelOffset: [0.05, -0.68, 0],
        },
      ],
    },
  ],
};
