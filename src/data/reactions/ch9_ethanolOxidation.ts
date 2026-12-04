import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第9章 9.4节：乙醇的催化氧化反应（Cu / Ag 催化受热脱氢生成乙醛）
 * 2 CH3CH2OH + O2 --(Cu, △)--> 2 CH3CHO + 2 H2O
 * 微观基元步：CH3CH2OH + Cu=O --(△)--> CH3CHO + H2O + Cu
 *
 * 严格展示核心断键成键规律（全程精确守恒 11 个原子）：
 * - 断裂乙醇羟基 O—H 键与连羟基碳上的 α-C—H 键（共脱去 2 个氢原子）
 * - C—O 单键升级为 C=O 碳氧双键（sp3 四面体 → sp2 平面三角形乙醛）
 * - 脱下的 2 个 H 与氧化铜活性氧结合生成 H2O，单质 Cu 还原再生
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
  { from: 'C1', to: 'H_a2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'α-C' },
  { id: 'O1', element: 'O', label: 'O' },
  { id: 'H_oh', element: 'H', label: '羟基H' },
  { id: 'H_a1', element: 'H', label: 'α-H' },
  { id: 'H_a2', element: 'H' },
  { id: 'C2', element: 'C', label: 'CH₃' },
  { id: 'H2a', element: 'H', radius: 0.22 },
  { id: 'H2b', element: 'H', radius: 0.22 },
  { id: 'H2c', element: 'H', radius: 0.22 },

  // 受热氧化铜催化活性物种 Cu=O
  { id: 'O_cat', element: 'O', label: '活性O' },
  { id: 'Cu1', element: 'Cu', label: 'Cu催化' },
];

export const ch9EthanolOxidation: ReactionData = {
  id: 'ch9-ethanol-oxidation',
  chapter: 9,
  textbookSection: '第9章 9.4节',
  title: '乙醇催化氧化生成乙醛（脱去羟基 H 与 α-H）',
  equation: '2 CH₃CH₂OH + O₂ --(Cu, △)--> 2 CH₃CHO + 2 H₂O',
  equationNote: '乙醇 + 氧气（经 CuO 催化表面传氧） ──▶ 乙醛（形成 C=O 双键） + 水',
  mechanismType: '氧化还原反应',
  cameraDistance: 9.2,
  cameraTargetY: 0.05,
  atoms: ATOMS,
  basicTeaching: {
    title: '乙醇的铜催化氧化生成乙醛',
    ruleSummary:
      '核心规律：「去氢氧化成双键，α-碳上必有氢」—— 乙醇同时断开羟基上的 O—H 键和连羟基碳（α-C）上的 1 根 C—H 键，脱下的 2 个 H 与氧结合成 H₂O，原本的 C—O 单键升级为 C=O 双键变成乙醛（若无 α-H 如叔醇则不能被催化氧化）。',
    bondHints:
      '断键：断裂乙醇 O—H 键 + 断裂 α-C—H 键（共脱去 2 个 H） ｜ 成键：碳氧单键变为 C=O 碳氧双键，2 个 H 与氧结合生成 H₂O',
    simplifiedSteps: [
      '第 1 步（反应物靠近）：乙醇分子靠近受热生成的黑色氧化铜（Cu=O）催化位点，注意观察乙醇上的「羟基H」与连羟基碳上的「α-H」。',
      '第 2 步（双氢定向对准）：乙醇的羟基 H 与 α-H 同时朝向催化剂上的活性氧原子靠近。',
      '第 3 步（同步断两根氢键）：关键断键时刻！O—H 键与 α-C—H 键同时拉长断裂，两个 H 原子一起转移给活性氧，同时 C—O 单键开始变成双键！',
      '第 4 步（乙醛双键成型）：中心碳原子展平，C=O 碳氧双键正式形成（乙醛），脱下的两个 H 与氧组合成水分子 H₂O，氧化铜还原回紫红色铜。',
      '第 5 步（产物分离）：得到含醛基（-CHO）的乙醛分子与水分子 H₂O，再生的单质 Cu 可继续与空气中 O₂ 反应进入下一轮循环。',
    ],
  },
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '定位两颗氢', cue: '在乙醇上分别找出 O–H 的氢和连在羟基碳上的 α-H。' },
      stageName: '反应物态：乙醇靠近受热活化的 Cu=O 催化表面',
      description:
        '铜丝在空气中加热先与 O₂ 生成黑色 CuO 表面活性位点。乙醇分子中连接羟基的碳称为 α-碳（C1，sp³ 四面体构型，连有两个 α-H）。为什么伯醇能氧化为醛而叔醇不能？关键就在于是否存在可脱去的 α-H！',
      energy: 20,
      positions: {
        C1: [-0.35, 0.0, 0.0],
        O1: [0.68, 0.98, 0.0],
        H_oh: [1.56, 0.58, 0.05],
        H_a1: [0.22, -0.92, 0.15],
        H_a2: [-0.62, -0.22, -1.03],
        C2: [-1.58, 0.35, 0.82],
        ...methylH([-1.58, 0.35, 0.82], [-0.35, 0.0, 0.0], 'H2'),

        O_cat: [3.15, -0.35, 0.1],
        Cu1: [4.88, -0.55, 0.1],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'Cu1', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'O1', type: 'sp3', axis: [0.4, 0.9, 0], invertPhase: false, scale: 0.85, opacity: 0.5 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'O1'],
          label: 'C-O 单键',
          labelOffset: [-0.55, 0.55, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'H_a1'],
          label: 'α-C-H 键',
          labelOffset: [-0.45, -0.55, 0.25],
        },
      ],
    },
    {
      t: 0.26,
      teaching: { title: '对准活性氧', cue: '观察两颗氢怎样同时朝向模型中的催化表面活性氧。' },
      stageName: '催化吸附配位：羟基 H 与 α-H 定向对准活性氧',
      description:
        '乙醇分子吸附到受热 Cu=O 活性中心附近，羟基上的 H_oh 与 α-碳上的 H_a1 构成六元环状过渡取向，共同指向碱性/亲核性的晶格活性氧 O_cat。',
      energy: 50,
      positions: {
        C1: [-0.32, 0.02, 0.0],
        O1: [0.65, 0.98, 0.0],
        H_oh: [1.58, 0.52, 0.06],
        H_a1: [0.32, -0.88, 0.14],
        H_a2: [-0.66, -0.26, -0.98],
        C2: [-1.56, 0.32, 0.8],
        ...methylH([-1.56, 0.32, 0.8], [-0.32, 0.02, 0.0], 'H2'),

        O_cat: [2.42, -0.28, 0.1],
        Cu1: [4.22, -0.48, 0.1],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'Cu1', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'O_cat', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.22 },
      ],
      arrows: [
        { from: 'O_cat', to: 'H_oh', type: 'double', activeRange: [0.22, 0.68], curveHeight: 0.6 },
        { from: ['O1', 'H_oh'], to: ['C1', 'O1'], type: 'double', activeRange: [0.24, 0.7], curveHeight: 0.65 },
        { from: ['C1', 'H_a1'], to: 'O_cat', type: 'double', activeRange: [0.26, 0.7], curveHeight: 0.65 },
      ],
      orbitals: [
        { atomId: 'O_cat', type: 'p', axis: [-0.85, 0.45, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['H_oh', 'O_cat'],
          label: '羟基H···O',
          labelOffset: [0.55, 0.48, 0],
        },
        {
          type: 'distance',
          atomIds: ['H_a1', 'O_cat'],
          label: 'α-H···O',
          labelOffset: [0.25, -0.58, 0],
        },
      ],
    },
    {
      t: 0.52,
      teaching: { title: '脱双氢 ‡', cue: '对照两根拉长的旧键，定位开始形成的乙醛 C=O 双键。', kind: 'transition' },
      stageName: '协同脱氢过渡态 TS：断裂 O—H 与 α-C—H 键、形成 C=O 双键',
      description:
        '决速步过渡态：乙醇的 O—H 键与 α-C—H 键同步拉长断裂！成键电子流向 C1—O1 之间形成 π 键（键长由 1.42 Å 向 1.22 Å 收缩），脱下的两个氢原子转移至活性氧 O_cat 上，同时将电子归还给铜原子使其由 +2 价还原为 0 价单质 Cu。',
      energy: 84,
      positions: {
        C1: [-0.4, 0.06, 0.0],
        O1: [0.48, 1.02, 0.0],
        H_oh: [1.68, 0.32, 0.08],
        H_a1: [0.98, -0.82, 0.12],
        H_a2: [-0.78, -0.52, -0.82],
        C2: [-1.62, 0.25, 0.72],
        ...methylH([-1.62, 0.25, 0.72], [-0.4, 0.06, 0.0], 'H2'),

        O_cat: [2.15, -0.35, 0.1],
        Cu1: [4.15, -0.55, 0.1],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'O1', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C1', to: 'H_a1', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'O_cat', to: 'H_oh', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'O_cat', to: 'H_a1', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'O_cat', to: 'Cu1', order: 1, style: 'dashed', opacity: 0.45 },
      ],
      arrows: [
        { from: 'O_cat', to: 'H_oh', type: 'double', activeRange: [0.22, 0.68], curveHeight: 0.6 },
        { from: ['O1', 'H_oh'], to: ['C1', 'O1'], type: 'double', activeRange: [0.24, 0.7], curveHeight: 0.65 },
        { from: ['C1', 'H_a1'], to: 'O_cat', type: 'double', activeRange: [0.26, 0.7], curveHeight: 0.65 },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.6 },
        { atomId: 'O1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.6 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['O1', 'H_oh'],
          label: 'O···H 断键',
          labelOffset: [0.25, 0.55, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'H_a1'],
          label: 'α-C···H 断键',
          labelOffset: [-0.35, -0.58, 0],
        },
      ],
    },
    {
      t: 0.78,
      teaching: { title: '乙醛与水解吸', cue: '从活性氧一侧追踪水的离开，再找出已变平的羰基碳。' },
      stageName: '乙醛 C=O 双键成型与 H₂O 解吸',
      description:
        '两个氢原子完全脱离乙醇骨架并与活性氧结合成 H₂O！α-碳 C1 重杂化为 120° sp² 平面三角形构型，与氧原子形成稳固的 C=O 羰基双键（乙醛 CH₃CHO），右侧黑色 CuO 还原为亮紫红色金属铜 Cu。',
      energy: 34,
      positions: {
        // C1 向 sp2 平面展开 (处于 X-Y 平面附近)
        C1: [-0.62, 0.12, 0.0],
        O1: [0.18, 1.06, 0.0],
        H_a2: [-0.32, -0.93, -0.18],
        C2: [-2.06, 0.45, 0.25],
        ...methylH([-2.06, 0.45, 0.25], [-0.62, 0.12, 0.0], 'H2'),

        // H2O 分子成型并从 Cu 表面解吸
        O_cat: [2.25, -0.65, 0.12],
        H_oh: [1.85, 0.22, 0.12],
        H_a1: [1.52, -1.28, 0.12],

        Cu1: [4.38, -0.65, 0.1],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'Cu1', order: 1, style: 'dashed', opacity: 0.18 },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.9, opacity: 0.52 },
        { atomId: 'O1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'O1'],
          label: 'C=O 双键',
          labelOffset: [-0.65, 0.48, 0],
        },
        {
          type: 'angle',
          atomIds: ['O1', 'C1', 'C2'],
          label: 'sp² ∠O=C-C',
          labelOffset: [-0.55, 0.78, 0],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '分离产物', cue: '分别辨认乙醛、水和再生的铜位点，并检查乙醛的 C=O 双键。' },
      stageName: '产物态：平面乙醛 (CH₃CHO) + 水 (H₂O) + 再生铜催化剂 (Cu)',
      description:
        '催化氧化完成！左侧生成具有刺激性气味的乙醛（CH₃CHO，醛基 -CHO 为标准 120° 平面构型，C=O 键长 1.22 Å），右下方释放副产物水分子（H₂O），右上方再生的紫红色单质 Cu 可被 O₂ 再次氧化为 CuO 循环催化。',
      energy: 12,
      positions: {
        // 标准平面乙醛 CH3-CH=O (共处 Z = 0 平面)
        C1: [-0.85, 0.18, 0.0],
        O1: [-0.15, 1.18, 0.0],
        H_a2: [-0.38, -0.82, 0.0],
        C2: [-2.35, 0.32, 0.0],
        ...methylH([-2.35, 0.32, 0.0], [-0.85, 0.18, 0.0], 'H2'),

        // 水分子 H2O (O-H = 0.96 Å, ∠H-O-H = 104.5°)
        O_cat: [2.15, -1.15, 0.0],
        H_oh: [1.72, -0.29, 0.0],
        H_a1: [1.42, -1.78, 0.0],

        // 再生的紫红色铜催化剂 Cu
        Cu1: [4.45, 0.35, 0.0],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'H_oh', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_cat', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'O1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'O1'],
          label: '醛基 C=O',
          labelOffset: [-0.65, 0.45, 0],
        },
        {
          type: 'angle',
          atomIds: ['O1', 'C1', 'H_a2'],
          label: '醛基 ∠O=C-H',
          labelOffset: [0.55, -0.15, 0],
        },
        {
          type: 'angle',
          atomIds: ['H_oh', 'O_cat', 'H_a1'],
          label: 'H₂O 键角',
          labelOffset: [-0.75, -0.1, 0],
        },
      ],
    },
  ],
};
