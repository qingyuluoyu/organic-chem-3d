import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第11章 11.4节：羰基的亲核加成与 Bürgi–Dunitz 进攻轨迹 — 乙醛与 HCN 加成（王积涛教材第 336-339 页）
 * CH3CHO + HCN --(CN⁻ 催化)--> CH3CH(OH)CN
 *
 * 严格几何与原子守恒：
 * - 全程精确包含 12 个原子：乙醛 (7) + 亲核 CN⁻ (2) + 质子源 HCN (3)
 * - 亲核试剂 C_cn≡N_cn⁻ 严格沿 107.0° Bürgi–Dunitz 钝角轨迹进攻 C1 π* 反键轨道
 * - 产物羟基 O1–H_acid 键长精确为 0.96 Å，∠C1–O1–H_acid = 108.0° 标准 sp3 折线构型（向左下方折出）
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
  { from: 'C1', to: 'C2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_cn', to: 'N_cn', order: 3 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_cn2', to: 'N_cn2', order: 3 as const, style: 'solid' as const, opacity: 1 },
];

// 精简清爽的原子标签，彻底消除中心区域文字遮挡
const ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'C1' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'H1', element: 'H' },
  { id: 'C2', element: 'C', label: 'CH₃' },
  { id: 'H2a', element: 'H', radius: 0.22 },
  { id: 'H2b', element: 'H', radius: 0.22 },
  { id: 'H2c', element: 'H', radius: 0.22 },

  // 亲核氰负离子 CN⁻
  { id: 'C_cn', element: 'C', label: 'CN' },
  { id: 'N_cn', element: 'N' },

  // 质子源 HCN 分子
  { id: 'H_acid', element: 'H' },
  { id: 'C_cn2', element: 'C', label: 'CN⁻' },
  { id: 'N_cn2', element: 'N' },
];

export const ch11CarbonylAddition: ReactionData = {
  id: 'ch11-carbonyl-addition',
  chapter: 11,
  textbookSection: '第11章 11.4节',
  title: '羰基亲核加成（Bürgi–Dunitz 107° 进攻轨迹）',
  equation: 'CH₃CHO + HCN --(CN⁻ 催化)--> CH₃CH(OH)CN',
  equationNote: '乙醛 + 氰化氢 ──▶ 2-羟基丙腈（α-羟基腈，羟腈加成产物）',
  mechanismType: '羰基亲核加成',
  cameraDistance: 10.6,
  cameraTargetY: 0.45,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '观察进攻路线', cue: '在模型读数中找出进攻角，确认它以羰基碳为顶点。' },
      stageName: '反应物靠近：CN⁻ 沿 107° Bürgi–Dunitz 角对准 π* 轨道',
      description:
        '乙醛羰基碳 C1 为 sp² 平面三角形构型（位于水平 X-Z 平面），由于氧电负性大，C=O 键强极化为 C(δ⁺)=O(δ⁻)。为什么亲核试剂 CN⁻ 不沿 90° 垂直进攻，而是沿与 C=O 键轴呈约 107° 钝角的 Bürgi–Dunitz 轨迹靠近？因为这样既能最大化与 C1 上倾斜伸展的 π* 反键空轨道同相重叠，又能避开氧原子周围高密度 π 电子云的库仑排斥！',
      energy: 42,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.22, 0, 0],
        H1: [0.55, 0, 0.95],
        C2: [0.76, 0, -1.32],
        ...methylH([0.76, 0, -1.32], [0, 0, 0], 'H2'),

        // 严格 107.0° Bürgi-Dunitz 角：cos(107°) = -0.29237, sin(107°) = 0.95630 (d = 2.45 Å)
        C_cn: [0.716, 2.343, 0],
        N_cn: [1.055, 3.452, 0],

        // 质子源 HCN 停放在左上方外围候场
        H_acid: [-2.85, 2.05, 0],
        C_cn2: [-3.85, 2.42, 0],
        N_cn2: [-4.93, 2.82, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'H_acid', to: 'C_cn2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'C_cn', to: 'C1', type: 'double', activeRange: [0.04, 0.54] },
        { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.06, 0.54] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0.29, 0.96, 0], invertPhase: false, scale: 1.15, opacity: 0.72 },
        { atomId: 'O1', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 0.85, opacity: 0.52 },
        { atomId: 'C_cn', type: 'sp3', axis: [-0.29, -0.96, 0], invertPhase: false, scale: 0.92, opacity: 0.58 },
      ],
      measurements: [
        {
          type: 'angle',
          atomIds: ['C_cn', 'C1', 'O1'],
          label: 'Bürgi-Dunitz 角',
          labelOffset: [-0.95, 0.55, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'C_cn'],
          label: 'C1···CN⁻',
          labelOffset: [1.05, 0.15, 0],
        },
      ],
    },
    {
      t: 0.32,
      teaching: { title: '氰基成键 ‡', cue: '沿电子箭头追踪 CN⁻ 的碳靠向羰基碳，同时观察羰基氧的变化。', kind: 'transition' },
      stageName: '亲核进攻过渡态 TS1（决速步 · sp² → sp³ 金字塔化）',
      description:
        '纯 HCN 为弱酸，通常加入微量碱催化产生高亲核性的 CN⁻！CN⁻ 孤对电子填入羰基 π* 轨道（弯箭头 CN → C1），同时 π 电子对转移至氧原子上（弯箭头 [C1, O₁] → O₁），C1 逐渐向下方金字塔化弯折。',
      energy: 82,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.28, 0.22, 0],
        H1: [0.52, -0.28, 0.92],
        C2: [0.74, -0.35, -1.28],
        ...methylH([0.74, -0.35, -1.28], [0, 0, 0], 'H2'),

        C_cn: [0.52, 1.76, 0],
        N_cn: [0.86, 2.87, 0],

        H_acid: [-2.75, 1.45, 0],
        C_cn2: [-3.78, 1.58, 0],
        N_cn2: [-4.9, 1.72, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C1', to: 'C_cn', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'H_acid', to: 'C_cn2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'C_cn', to: 'C1', type: 'double', activeRange: [0.04, 0.54] },
        { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.06, 0.54] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [0.29, 0.96, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
        { atomId: 'O1', type: 'sp3', axis: [-0.7, 0.7, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'angle',
          atomIds: ['C_cn', 'C1', 'O1'],
          label: '∠O₁-C1-CN',
          labelOffset: [-0.95, 0.65, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'C_cn'],
          label: 'C1···CN',
          labelOffset: [1.05, 0.12, 0],
        },
      ],
    },
    {
      t: 0.6,
      teaching: { title: '四面体中间体', cue: '旋转原羰基碳周围的结构，辨认新 C–C 键和带负电的氧。', kind: 'intermediate' },
      stageName: '四面体烷氧负离子中间体 (Tetrahedral Alkoxide)',
      description:
        '新 C1–CN σ 共价键形成！羰基碳 C1 重杂化为标准 109.5° sp³ 四面体构型，负电荷集中在氧原子 O₁⁻ 上；左侧弱酸分子 HCN 靠近 O₁⁻ 左下方准备提供质子。',
      energy: 48,
      positions: {
        C1: [0, 0, 0],
        // C1 标准 109.5° 四面体：O1 左上，C_cn 右上，H1 右前下，C2 右后下
        O1: [-1.18, 0.78, 0],
        C_cn: [0.78, 1.26, 0],
        N_cn: [1.38, 2.25, 0],
        H1: [0.22, -0.62, 0.88],
        C2: [0.28, -0.88, -1.24],
        ...methylH([0.28, -0.88, -1.24], [0, 0, 0], 'H2'),

        // HCN 移至 O1 左下方对准 sp3 孤对方向
        H_acid: [-2.48, -0.05, 0],
        C_cn2: [-3.54, -0.25, 0],
        N_cn2: [-4.68, -0.45, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C_cn', order: 1, style: 'solid', opacity: 1 },
        { from: 'H_acid', to: 'C_cn2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        {
          from: 'O1',
          to: 'H_acid',
          type: 'double',
          activeRange: [0.64, 0.95],
          arcNormal: [0, 1, 0],
          curveHeight: 1.05,
        },
        {
          from: ['H_acid', 'C_cn2'],
          to: 'C_cn2',
          type: 'double',
          activeRange: [0.66, 0.95],
          arcNormal: [0, 1, 0],
          curveHeight: 0.95,
        },
      ],
      orbitals: [
        { atomId: 'O1', type: 'sp3', axis: [-0.78, -0.62, 0], invertPhase: false, scale: 0.95, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'angle',
          atomIds: ['C_cn', 'C1', 'O1'],
          label: '∠O₁-C1-CN',
          labelOffset: [-0.35, 0.88, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'C_cn'],
          label: 'C1-CN',
          labelOffset: [1.02, -0.1, 0],
        },
      ],
    },
    {
      t: 0.8,
      teaching: { title: '氧质子化 ‡', cue: '追踪移向烷氧负离子氧的氢，并观察原羰基位置形成 O–H。', kind: 'transition' },
      stageName: '快速质子转移过渡态 TS2（再生 CN⁻ 催化剂）',
      description:
        '强碱性的烷氧负离子 O₁⁻（共轭酸 pKa ~ 16）沿 sp³ 折线方向迅速夺取 HCN（pKa = 9.2）上的质子 H⁺（两条双电子弯箭头在键轴正上方清晰拱起），同时释放出新的 CN⁻ 催化剂！',
      energy: 56,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.18, 0.78, 0],
        C_cn: [0.78, 1.26, 0],
        N_cn: [1.38, 2.25, 0],
        H1: [0.22, -0.62, 0.88],
        C2: [0.28, -0.88, -1.24],
        ...methylH([0.28, -0.88, -1.24], [0, 0, 0], 'H2'),

        // H_acid 沿 108° 折线方向向 O1 靠拢（距离 ~1.28 Å），CN⁻ 向左侧退开
        H_acid: [-2.18, -0.02, 0],
        C_cn2: [-3.52, -0.25, 0],
        N_cn2: [-4.66, -0.45, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C_cn', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_acid', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'H_acid', to: 'C_cn2', order: 1, style: 'dashed', opacity: 0.45 },
      ],
      arrows: [
        {
          from: 'O1',
          to: 'H_acid',
          type: 'double',
          activeRange: [0.64, 0.95],
          arcNormal: [0, 1, 0],
          curveHeight: 1.05,
        },
        {
          from: ['H_acid', 'C_cn2'],
          to: 'C_cn2',
          type: 'double',
          activeRange: [0.66, 0.95],
          arcNormal: [0, 1, 0],
          curveHeight: 0.95,
        },
      ],
      orbitals: [],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O1', 'H_acid'],
          label: 'O₁···H',
          labelOffset: [-0.2, -0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'C_cn'],
          label: 'C1-CN',
          labelOffset: [1.02, -0.08, 0],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '羟腈产物', cue: '找出同一碳上的羟基与腈基，区分产品中的腈基和游离 CN⁻。' },
      stageName: '产物态：2-羟基丙腈（α-羟基腈） + 再生 CN⁻',
      description:
        '生成碳链增长一碳的 2-羟基丙腈！羟基呈标准 sp³ 折线构型（O₁–H 键长 0.96 Å，∠C1–O₁–H = 108.0°），左侧外围再生的 CN⁻ 催化剂进入下一轮循环。',
      energy: 14,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.18, 0.78, 0],
        // 精确 0.96 Å 键长 + 108.0° sp3 折线角（从 O1 向左下方 -X, -Y 折出）
        H_acid: [-1.931, 0.182, 0],
        C_cn: [0.78, 1.26, 0],
        N_cn: [1.38, 2.25, 0],
        H1: [0.22, -0.62, 0.88],
        C2: [0.28, -0.88, -1.24],
        ...methylH([0.28, -0.88, -1.24], [0, 0, 0], 'H2'),

        // 再生的催化 CN⁻ 退至左侧外围 (x = -3.8) 保持充裕安全间距
        C_cn2: [-3.8, -0.15, 0],
        N_cn2: [-4.94, -0.35, 0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_acid', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C_cn', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [],
      measurements: [
        {
          type: 'angle',
          atomIds: ['C1', 'O1', 'H_acid'],
          label: '∠C1-O₁-H',
          labelOffset: [-0.95, -0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['O1', 'H_acid'],
          label: 'O₁-H',
          labelOffset: [-0.88, 0.35, 0],
        },
        {
          type: 'angle',
          atomIds: ['C_cn', 'C1', 'O1'],
          label: '∠O₁-C1-CN',
          labelOffset: [0.15, 0.95, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'C_cn'],
          label: 'C1-CN',
          labelOffset: [1.05, -0.12, 0],
        },
      ],
    },
  ],
};
