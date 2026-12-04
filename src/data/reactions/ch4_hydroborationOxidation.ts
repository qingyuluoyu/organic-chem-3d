import { ReactionData } from '../../types/reaction';

/**
 * 第4章 4.4节：硼氢化—氧化反应（王积涛教材第 91-93 页）
 * CH3CH=CH2 --(1) BH3 / 2) H2O2, OH-)--> CH3CH2CH2OH
 * 核心立体与区域选择性要点：
 * - 第一步（硼氢化）：缺电子 B（含空 2p 轨道）优先加在位阻小的端碳 C1，H1 加在仲碳 C2，经四元环协同过渡态完成顺式加成
 * - 第二步（过氧化氢氧化迁移）：HOO⁻ 与 B 配位后，C1 携带成键电子对向亲电 O1 发生 1,2-迁移（构型 100% 保持），OH⁻ 离去
 * - 水解得到反马氏顺式水合产物 1-丙醇
 */

const PROPENE_BASE_BONDS = [
  { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3c', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

export const ch4HydroborationOxidation: ReactionData = {
  id: 'ch4-hydroboration',
  chapter: 4,
  textbookSection: '第4章 4.4节',
  title: '硼氢化-氧化（顺式反马氏水合）',
  equation: 'CH₃CH=CH₂ --(1) BH₃ / 2) H₂O₂, OH⁻)--> CH₃CH₂CH₂OH',
  equationNote: '丙烯 ──▶ 正丙基硼烷（同侧顺式加成） ──▶ 1-丙醇（反马氏伯醇产物）',
  mechanismType: '周环/协同反应',
  atoms: [
    // 丙烯骨架
    { id: 'C1', element: 'C', label: 'C1 (端碳)' },
    { id: 'C2', element: 'C', label: 'C2 (仲碳)' },
    { id: 'C3', element: 'C', label: 'CH₃' },
    { id: 'H1a', element: 'H' },
    { id: 'H1b', element: 'H' },
    { id: 'H2', element: 'H' },
    { id: 'H3a', element: 'H' },
    { id: 'H3b', element: 'H' },
    { id: 'H3c', element: 'H' },
    // BH3 硼烷试剂
    { id: 'B', element: 'B', label: 'B' },
    { id: 'H1', element: 'H', label: 'H (δ⁻)' },
    { id: 'Hb2', element: 'H' },
    { id: 'Hb3', element: 'H' },
    // 碱性过氧化氢 HOO-
    { id: 'O1', element: 'O', label: 'O₁' },
    { id: 'O2', element: 'O', label: 'O₂' },
    { id: 'Ho1', element: 'H' },
    { id: 'Ho2', element: 'H' },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '硼烷靠近', cue: '辨认丙烯双键的端碳，观察硼烷从哪一面靠近。' },
      stageName: '区域选择性靠近：BH₃ 对准丙烯双键同侧',
      description:
        'BH₃ 中硼原子为 sp² 杂化，拥有垂直于平面的空 2p 轨道（亲电中心）；由于电负性 H (2.2) > B (2.0)，B-H 键极化为 B(δ⁺)-H(δ⁻)。体积较大的硼原子优先对准空间位阻较小的端基碳 C1，而带部分负电的 H1 对准仲碳 C2。',
      energy: 24,
      positions: {
        C1: [-0.72, -0.68, 0],
        C2: [0.62, -0.68, 0],
        C3: [1.46, -0.68, 1.24],
        H1a: [-1.28, -0.68, 0.92],
        H1b: [-1.28, -0.68, -0.92],
        H2: [1.18, -0.68, -0.94],
        H3a: [2.52, -0.68, 1.0],
        H3b: [1.24, 0.18, 1.86],
        H3c: [1.24, -1.54, 1.86],

        // BH3 位于双键正上方 (+Y)
        B: [-0.72, 1.68, 0],
        H1: [0.48, 1.56, 0],
        Hb2: [-1.32, 1.78, 1.02],
        Hb3: [-1.32, 1.78, -1.02],

        // HOO- 暂驻左上方远处等候第二步氧化
        O1: [-3.45, 2.85, 0],
        O2: [-4.65, 3.55, 0],
        Ho2: [-5.35, 2.95, 0],
        Ho1: [-3.25, 3.82, 0.65],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        ...PROPENE_BASE_BONDS,
        { from: 'B', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'O2', order: 1, style: 'solid', opacity: 0.7 },
        { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 0.7 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'B', type: 'double', activeRange: [0.05, 0.52] },
        { from: ['B', 'H1'], to: 'C2', type: 'double', activeRange: [0.05, 0.52] },
      ],
      orbitals: [
        { atomId: 'B', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 1.12, opacity: 0.72 },
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'B'], label: 'C1···B 距离' },
        { type: 'distance', atomIds: ['C2', 'H1'], label: 'C2···H 距离' },
      ],
    },
    {
      t: 0.35,
      teaching: { title: '同侧加成 ‡', cue: '沿四元环标记比较 B 连端碳、H 连另一碳时的接近方向。', kind: 'transition' },
      stageName: '四元环协同过渡态 TS1（同侧顺式加成）',
      description:
        '一步协同四中心过渡态！C1=C2 π 电子云填入 B 的空 2p 轨道（弯箭头 [C1, C2] → B），同时 B-H 成键电子对同步转移至稍微带正电性的 C2（弯箭头 [B, H1] → C2）。因不生成游离碳正离子，绝不发生碳骨架重排，且 B 与 H1 严格从双键同一侧加成！',
      energy: 82,
      positions: {
        C1: [-0.75, -0.68, 0],
        C2: [0.68, -0.68, 0],
        C3: [1.5, -0.92, 1.22],
        H1a: [-1.34, -0.92, 0.9],
        H1b: [-1.34, -0.92, -0.9],
        H2: [1.22, -0.94, -0.92],
        H3a: [2.56, -0.92, 0.98],
        H3b: [1.28, -0.1, 1.88],
        H3c: [1.28, -1.82, 1.8],

        B: [-0.72, 0.98, 0],
        H1: [0.62, 0.78, 0],
        Hb2: [-1.38, 1.42, 0.96],
        Hb3: [-1.38, 1.42, -0.96],

        O1: [-3.15, 2.55, 0],
        O2: [-4.35, 3.25, 0],
        Ho2: [-5.05, 2.65, 0],
        Ho1: [-2.95, 3.65, 0.65],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...PROPENE_BASE_BONDS,
        { from: 'C1', to: 'B', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'B', to: 'H1', order: 1, style: 'dashed', opacity: 0.55 },
        { from: 'C2', to: 'H1', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'B', to: 'Hb2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'O2', order: 1, style: 'solid', opacity: 0.8 },
        { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 0.8 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'B', type: 'double', activeRange: [0.05, 0.52] },
        { from: ['B', 'H1'], to: 'C2', type: 'double', activeRange: [0.05, 0.52] },
      ],
      orbitals: [
        { atomId: 'B', type: 'sp3', axis: [0, -1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'B'], label: 'C1···B 半键' },
        { type: 'distance', atomIds: ['C2', 'H1'], label: 'C2···H 半键' },
        { type: 'angle', atomIds: ['B', 'C1', 'C2'], label: '四元环 ∠B-C1-C2' },
      ],
    },
    {
      t: 0.6,
      teaching: { title: '有机硼中间体', cue: '确认端碳已经连着硼，定位前来配位的过氧阴离子。', kind: 'intermediate' },
      stageName: '顺式加成中间体：正丙基硼烷（HOO⁻ 亲核配位）',
      description:
        '生成正丙基硼烷中间体：硼原子连接在端碳 C1 上方（+Y），氢原子 H1 连接在仲碳 C2 上方（+Y），实现了 100% 顺式加成。随后碱性过氧化氢中的 HOO⁻ 进攻硼原子的空 2p 轨道形成四面体硼酸盐负离子。',
      energy: 42,
      positions: {
        C1: [-0.77, -0.68, 0],
        C2: [0.75, -0.68, 0],
        C3: [1.32, -1.22, 1.28],
        H1a: [-1.18, -1.12, 0.9],
        H1b: [-1.18, -1.12, -0.9],
        H2: [1.14, -1.24, -0.86],
        H3a: [2.4, -1.2, 1.24],
        H3b: [0.98, -0.64, 2.14],
        H3c: [1.0, -2.25, 1.4],

        B: [-0.82, 0.88, 0],
        H1: [1.08, 0.36, 0],
        Hb2: [-0.28, 1.42, 0.98],
        Hb3: [-0.28, 1.42, -0.98],

        O1: [-2.18, 1.48, 0],
        O2: [-3.28, 2.38, 0],
        Ho2: [-4.05, 1.82, 0],
        Ho1: [-2.35, 3.35, 0.72],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...PROPENE_BASE_BONDS,
        { from: 'C1', to: 'B', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb3', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'O1', order: 1, style: 'dashed', opacity: 0.72 },
        { from: 'O1', to: 'O2', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C1', 'B'], to: 'O1', type: 'double', activeRange: [0.63, 0.92] },
        { from: ['O1', 'O2'], to: 'O2', type: 'double', activeRange: [0.65, 0.92] },
      ],
      orbitals: [
        { atomId: 'B', type: 'p', axis: [-0.85, 0.5, 0], invertPhase: false, scale: 1.0, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'B'], label: 'C1-B 键长' },
        { type: 'distance', atomIds: ['C2', 'H1'], label: 'C2-H 键长' },
      ],
    },
    {
      t: 0.8,
      teaching: { title: '烷基迁移 ‡', cue: '跟踪同一个丙基，观察端碳的连接从硼转向氧。', kind: 'transition' },
      stageName: '氧化重排过渡态 TS2（1,2-烃基携电子对向氧迁移）',
      description:
        '关键重排步！C1 带着原来 C1-B 键的一对成键电子向邻位氧原子 O1 发生分子内协同 1,2-迁移（双电子弯箭头 [C1, B] → O1），同时脆弱的 O1-O2 过氧键异裂脱去 OH⁻（弯箭头 [O1, O2] → O2）。由于是前端协同迁移，迁移碳 C1 的立体化学构型 100% 保持！',
      energy: 72,
      positions: {
        C1: [-0.77, -0.68, 0],
        C2: [0.75, -0.68, 0],
        C3: [1.32, -1.22, 1.28],
        H1a: [-1.18, -1.12, 0.9],
        H1b: [-1.18, -1.12, -0.9],
        H2: [1.14, -1.24, -0.86],
        H3a: [2.4, -1.2, 1.24],
        H3b: [0.98, -0.64, 2.14],
        H3c: [1.0, -2.25, 1.4],

        // O1 移入 C1 上方成键位，B 向右上方退开
        O1: [-1.25, 0.82, 0],
        B: [-0.22, 1.68, 0],
        H1: [1.08, 0.36, 0],
        Hb2: [0.35, 2.22, 0.95],
        Hb3: [0.35, 2.22, -0.95],

        O2: [-3.15, 2.15, 0],
        Ho2: [-3.95, 1.62, 0],
        Ho1: [-2.05, 1.92, 0.35],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...PROPENE_BASE_BONDS,
        { from: 'C1', to: 'B', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C1', to: 'O1', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'B', to: 'O1', order: 1, style: 'solid', opacity: 0.85 },
        { from: 'C2', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'O2', order: 1, style: 'dashed', opacity: 0.4 },
        { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C1', 'B'], to: 'O1', type: 'double', activeRange: [0.63, 0.92] },
        { from: ['O1', 'O2'], to: 'O2', type: 'double', activeRange: [0.65, 0.92] },
      ],
      orbitals: [
        { atomId: 'O1', type: 'sp3', axis: [0.4, -0.9, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1···O₁ 迁移成键' },
        { type: 'distance', atomIds: ['O1', 'O2'], label: 'O₁···O₂ 断键' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '反马氏水合产物', cue: '定位羟基所在的端碳，并与开头的硼进攻位置对照。' },
      stageName: '水解得反马氏产物：1-丙醇 (CH₃CH₂CH₂OH)',
      description:
        '硼酸酯经碱性水解释放，最终高产率得到反马氏水合产物 1-丙醇！观察立体结构：端碳 C1 上的 -OH 与仲碳 C2 上的 -H1 均位于原双键平面的同一侧（+Y），总结果等效于水对烯烃的「反马氏顺式加成」。',
      energy: 6,
      positions: {
        C1: [-0.77, -0.68, 0],
        C2: [0.75, -0.68, 0],
        C3: [1.32, -1.22, 1.28],
        H1a: [-1.18, -1.12, 0.9],
        H1b: [-1.18, -1.12, -0.9],
        H2: [1.14, -1.24, -0.86],
        H3a: [2.4, -1.2, 1.24],
        H3b: [0.98, -0.64, 2.14],
        H3c: [1.0, -2.25, 1.4],

        // 羟基 -O1-Ho1 精确占据原 B 的同侧 (+Y) 位置
        O1: [-1.18, 0.72, 0],
        Ho1: [-2.12, 0.82, 0],
        H1: [1.08, 0.36, 0],

        // 脱除的硼物种与 OH- 在远端上方离去
        B: [0.85, 3.15, 0],
        Hb2: [1.45, 3.55, 0.95],
        Hb3: [1.45, 3.55, -0.95],
        O2: [-0.45, 3.15, 0],
        Ho2: [-1.15, 3.78, 0],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...PROPENE_BASE_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'Ho1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B', to: 'Hb2', order: 1, style: 'solid', opacity: 0.75 },
        { from: 'B', to: 'Hb3', order: 1, style: 'solid', opacity: 0.75 },
        { from: 'B', to: 'O2', order: 1, style: 'solid', opacity: 0.75 },
        { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 0.75 },
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1-OH 键长' },
        { type: 'distance', atomIds: ['C2', 'H1'], label: 'C2-H 键长' },
        { type: 'angle', atomIds: ['O1', 'C1', 'C2'], label: '∠HO-C1-C2' },
      ],
    },
  ],
};
