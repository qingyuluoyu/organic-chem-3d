import { ReactionData } from '../../types/reaction';

/**
 * 第8章 8.4.1节：SN2 双分子亲核取代反应（CH3Br + OH- -> CH3OH + Br-）
 * 严格遵循三维几何：
 * - 碳中心位于原点附近，C-Br 沿 +X 轴，OH- 沿 -X 轴背面 180° 进攻
 * - 三个氢原子在反应物呈伞形朝向 -X，过渡态 (t=0.5) 展平于 YZ 平面，产物向 +X 完成伞状运动。
 */
export const sn2Reaction: ReactionData = {
  id: 'ch8-sn2',
  chapter: 8,
  textbookSection: '第8章 8.4.1节',
  title: 'SN2 双分子亲核取代',
  equation: 'HO⁻ + CH₃Br → HOCH₃ + Br⁻',
  equationNote: '氢氧根 + 溴甲烷 → 甲醇 + 溴离子。溴甲烷的中心碳连有三个等同的氢，本例用它们的伞状运动展示背面取代的几何过程。',
  mechanismType: '亲核取代与消除',
  atoms: [
    { id: 'C1', element: 'C', label: 'C' },
    { id: 'Br1', element: 'Br', label: 'Br' },
    { id: 'O1', element: 'O', label: 'O' },
    { id: 'Ho', element: 'H', label: 'H' },
    { id: 'H1', element: 'H', label: 'Hₐ' },
    { id: 'H2', element: 'H', label: 'H_b' },
    { id: 'H3', element: 'H', label: 'H_c' },
  ],
  keyframes: [
    {
      t: 0,
      stageName: '反应物态（底物与亲核试剂远离）',
      teaching: { title: '反应物就位', cue: '找出溴原子和氢氧根，确认它们位于中心碳的哪两侧。' },
      description:
        '溴甲烷（CH₃Br）中 C-Br 键由于溴的电负性而极化（Cᵈ⁺-Brᵈ⁻）。亲核试剂 OH⁻ 携带孤对电子从 C-Br 键背面（180° 共线方向）接近底物碳原子的 σ* 反键轨道，此时三个 C-H 键呈正四面体构型朝向左侧。',
      energy: 18,
      positions: {
        C1: [0, 0, 0],
        Br1: [1.94, 0, 0],
        O1: [-3.6, 0, 0],
        Ho: [-4.15, 0.78, 0],
        H1: [-0.38, 1.02, 0],
        H2: [-0.38, -0.51, 0.88],
        H3: [-0.38, -0.51, -0.88],
      },
      bonds: [
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'Ho', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'C1', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: 'O1', to: 'C1', type: 'double', activeRange: [0.05, 0.65] },
        { from: ['C1', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.15, 0.75] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [-1, 0, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
        { atomId: 'O1', type: 'sp3', axis: [1, 0, 0], invertPhase: false, scale: 0.85, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O1', 'C1'], label: 'O···C 距离' },
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C-Br 键长' },
        { type: 'angle', atomIds: ['O1', 'C1', 'H1'], label: '∠O-C-Hₐ' },
      ],
    },
    {
      t: 0.28,
      stageName: '背面进攻（σ* 反键轨道重叠）',
      teaching: { title: '背面进攻', cue: '跟随电子箭头，观察氧从 C–Br 键的背面靠近中心碳。' },
      description:
        'OH⁻ 的最高占有轨道（HOMO）与 C-Br 键的最低未占反键轨道（σ* LUMO）背面同相重叠。电子云开始向中心碳转移，C-Br 键被削弱拉长，三个氢原子受到空间与电子排斥逐渐向中心平面折叠。',
      energy: 54,
      positions: {
        C1: [0, 0, 0],
        Br1: [2.15, 0, 0],
        O1: [-2.45, 0, 0],
        Ho: [-3.02, 0.78, 0],
        H1: [-0.18, 1.06, 0],
        H2: [-0.18, -0.53, 0.92],
        H3: [-0.18, -0.53, -0.92],
      },
      bonds: [
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 0.82 },
        { from: 'O1', to: 'Ho', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'C1', order: 1, style: 'dashed', opacity: 0.45 },
      ],
      arrows: [
        { from: 'O1', to: 'C1', type: 'double', activeRange: [0.05, 0.65] },
        { from: ['C1', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.15, 0.75] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [1, 0, 0], invertPhase: true, scale: 1.05, opacity: 0.65 },
        { atomId: 'O1', type: 'sp3', axis: [1, 0, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O1', 'C1'], label: 'O···C 距离' },
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C-Br 键长' },
        { type: 'angle', atomIds: ['O1', 'C1', 'H1'], label: '∠O-C-Hₐ' },
      ],
    },
    {
      t: 0.5,
      stageName: '五配位过渡态 [HO···CH₃···Br]⁻‡ (TS)',
      teaching: { title: '过渡态 ‡', cue: '观察氧、中心碳和溴近似共线，两条虚线分别表示新键形成和旧键断裂。', kind: 'transition' },
      description:
        '到达势能面最高点！中心碳原子采取 sp² 杂化：三个 C-H 键完全共平面（夹角 120°，与轴向呈 90°），轴向的 2p 轨道同时与进攻的 O 和离去的 Br 形成半键（三角双锥五配位过渡态），负电荷平均分散在 O 和 Br 上。',
      energy: 92,
      positions: {
        C1: [0, 0, 0],
        Br1: [2.42, 0, 0],
        O1: [-1.92, 0, 0],
        Ho: [-2.48, 0.79, 0],
        H1: [0, 1.08, 0],
        H2: [0, -0.54, 0.935],
        H3: [0, -0.54, -0.935],
      },
      bonds: [
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'O1', to: 'Ho', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'C1', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: 'O1', to: 'C1', type: 'double', activeRange: [0.05, 0.65] },
        { from: ['C1', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.15, 0.75] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [1, 0, 0], invertPhase: true, scale: 1.25, opacity: 0.78 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O1', 'C1'], label: 'O···C 半键' },
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C···Br 半键' },
        { type: 'angle', atomIds: ['O1', 'C1', 'H1'], label: '∠O-C-Hₐ' },
      ],
    },
    {
      t: 0.75,
      stageName: '旧键断裂与伞状翻转进行中',
      teaching: { title: '旧键断裂', cue: '观察 C–O 键成形以及三个 C–H 方向的伞状翻转。' },
      description:
        '越过过渡态能垒后体系能量迅速下降：C-O σ 共价键逐渐形成，Br⁻ 携带原来 C-Br 键的一对成键电子离去。三个氢原子犹如在大风中翻转的雨伞一样向右侧弹出。',
      energy: 42,
      positions: {
        C1: [0, 0, 0],
        Br1: [3.15, 0, 0],
        O1: [-1.56, 0, 0],
        Ho: [-2.12, 0.78, 0],
        H1: [0.24, 1.05, 0],
        H2: [0.24, -0.52, 0.90],
        H3: [0.24, -0.52, -0.90],
      },
      bonds: [
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0.25 },
        { from: 'O1', to: 'Ho', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'C1', order: 1, style: 'solid', opacity: 0.88 },
      ],
      arrows: [
        { from: 'O1', to: 'C1', type: 'double', activeRange: [0.05, 0.65] },
        { from: ['C1', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.15, 0.75] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [1, 0, 0], invertPhase: true, scale: 1.0, opacity: 0.6 },
        { atomId: 'Br1', type: 'sp3', axis: [-1, 0, 0], invertPhase: false, scale: 0.9, opacity: 0.45 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O1', 'C1'], label: 'C-O 键长' },
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C···Br 距离' },
        { type: 'angle', atomIds: ['O1', 'C1', 'H1'], label: '∠O-C-Hₐ' },
      ],
    },
    {
      t: 1,
      stageName: '产物态（伞状运动完成）',
      teaching: { title: '产物分离', cue: '辨认甲醇和 Br⁻，再对比反应前后的三个 C–H 方向。' },
      description:
        '生成甲醇（CH₃OH）与溴离子（Br⁻），中心碳恢复四面体几何。若取代发生在手性中心，背面进攻会使该中心的空间构型翻转。',
      energy: 8,
      positions: {
        C1: [0, 0, 0],
        Br1: [3.85, 0, 0],
        O1: [-1.43, 0, 0],
        Ho: [-1.98, 0.78, 0],
        H1: [0.36, 1.03, 0],
        H2: [0.36, -0.515, 0.89],
        H3: [0.36, -0.515, -0.89],
      },
      bonds: [
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0 },
        { from: 'O1', to: 'Ho', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'O1', to: 'C1', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O1', to: 'C1', type: 'double', activeRange: [0.05, 0.65] },
        { from: ['C1', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.15, 0.75] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [1, 0, 0], invertPhase: true, scale: 0.95, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O1', 'C1'], label: 'C-O 键长' },
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C···Br 距离' },
        { type: 'angle', atomIds: ['O1', 'C1', 'H1'], label: '∠O-C-Hₐ' },
      ],
    },
  ],
};
