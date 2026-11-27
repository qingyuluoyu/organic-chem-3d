import { ReactionData } from '../../types/reaction';

/**
 * 第3章 3.9节：Simmons-Smith 反应合成环丙烷
 * 反-2-丁烯 + CH2I2 --(Zn-Cu, 乙醚)--> 反-1,2-二甲基环丙烷 + ZnI2
 * 展示类卡宾试剂 I-CH2-ZnI 一步协同三元环蝴蝶过渡态顺式加成，原烯烃反式立体构型完全保持！
 */
export const ch3SimmonsSmith: ReactionData = {
  id: 'ch3-simmons-smith',
  chapter: 3,
  textbookSection: '第3章 3.9节',
  title: 'Simmons-Smith 反应合成环丙烷',
  equation: '反-2-丁烯 + CH2I2 --(Zn-Cu, 乙醚)--> 反-1,2-二甲基环丙烷 + ZnI2',
  equationNote: '反-2-丁烯 + 二碘甲烷（类卡宾） ──▶ 反-1,2-二甲基环丙烷（顺式成环保持反式构型） + 碘化锌',
  mechanismType: '周环/协同反应',
  atoms: [
    // 反-2-丁烯骨架
    { id: 'C2', element: 'C', label: 'C2' },
    { id: 'C3', element: 'C', label: 'C3' },
    { id: 'C1', element: 'C', label: 'CH₃ (前)' },
    { id: 'C4', element: 'C', label: 'CH₃ (后)' },
    { id: 'H2', element: 'H' },
    { id: 'H3', element: 'H' },
    { id: 'H1a', element: 'H' },
    { id: 'H1b', element: 'H' },
    { id: 'H1c', element: 'H' },
    { id: 'H4a', element: 'H' },
    { id: 'H4b', element: 'H' },
    { id: 'H4c', element: 'H' },
    // Simmons-Smith 类卡宾试剂 I-CH2-ZnI
    { id: 'C_carbene', element: 'C', label: 'CH₂ (类卡宾)' },
    { id: 'Hc1', element: 'H' },
    { id: 'Hc2', element: 'H' },
    { id: 'I1', element: 'I', label: 'I' },
    { id: 'Zn1', element: 'Zn', label: 'Zn' },
    { id: 'I2', element: 'I', label: 'I' },
  ],
  keyframes: [
    {
      t: 0,
      stageName: '反应物靠近：类卡宾 I-CH₂-ZnI 接近反-2-丁烯平面',
      description:
        'CH₂I₂ 与 Zn-Cu 偶在乙醚中生成有机锌类卡宾试剂（I-CH₂-ZnI，并非游离卡宾）。该试剂携带亲电性与亲核性双重特征的亚甲基碳从反-2-丁烯双键正上方接近；底物两个甲基分别位于双键平面前侧（+Z）和后侧（-Z），呈标准反式（trans）构型。',
      energy: 22,
      positions: {
        C2: [-0.67, -0.65, 0],
        C3: [0.67, -0.65, 0],
        C1: [-1.46, -0.65, 1.26],
        H2: [-1.24, -0.65, -0.92],
        C4: [1.46, -0.65, -1.26],
        H3: [1.24, -0.65, 0.92],

        H1a: [-2.52, -0.65, 1.02],
        H1b: [-1.24, 0.22, 1.86],
        H1c: [-1.24, -1.52, 1.86],
        H4a: [2.52, -0.65, -1.02],
        H4b: [1.24, 0.22, -1.86],
        H4c: [1.24, -1.52, -1.86],

        C_carbene: [0, 1.85, 0],
        Hc1: [0, 1.98, 1.06],
        Hc2: [0, 1.98, -1.06],
        I1: [-1.72, 2.88, 0],
        Zn1: [1.45, 2.95, 0],
        I2: [3.15, 3.68, 0],
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1c', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4c', order: 1, style: 'solid', opacity: 1 },

        { from: 'C_carbene', to: 'Hc1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'Hc2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'I1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'Zn1', order: 1, style: 'solid', opacity: 1 },
        { from: 'Zn1', to: 'I2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_carbene', order: 1, style: 'dashed', opacity: 0 },
        { from: 'C3', to: 'C_carbene', order: 1, style: 'dashed', opacity: 0 },
        { from: 'Zn1', to: 'I1', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: ['C2', 'C3'], to: 'C_carbene', type: 'double', activeRange: [0.06, 0.8] },
        { from: ['C_carbene', 'I1'], to: 'C2', type: 'double', activeRange: [0.06, 0.8] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
        { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
        { atomId: 'C_carbene', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.98, opacity: 0.62 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
        { type: 'distance', atomIds: ['C2', 'C_carbene'], label: 'C2···CH₂ 距离' },
      ],
    },
    {
      t: 0.5,
      stageName: '一步协同蝴蝶型三元环过渡态 (Butterfly TS‡)',
      description:
        '不经历碳正离子或双自由基中间体！C2=C3 π 电子进攻类卡宾碳空轨道，同时 C-Zn / C-I 成键电子反馈回烯烃碳原子（两条双电子弯箭头同步环流），I 原子向 Zn 迁移结合为 ZnI₂。一步协同机理决定了亚甲基严格从双键同一侧完成顺式立体专一性加成！',
      energy: 85,
      positions: {
        C2: [-0.73, -0.68, 0],
        C3: [0.73, -0.68, 0],
        C1: [-1.52, -0.95, 1.24],
        H2: [-1.28, -0.92, -0.92],
        C4: [1.52, -0.95, -1.24],
        H3: [1.28, -0.92, 0.92],

        H1a: [-2.58, -0.95, 1.0],
        H1b: [-1.3, -0.12, 1.88],
        H1c: [-1.3, -1.82, 1.84],
        H4a: [2.58, -0.95, -1.0],
        H4b: [1.3, -0.12, -1.88],
        H4c: [1.3, -1.82, -1.84],

        C_carbene: [0, 0.98, 0],
        Hc1: [0, 1.32, 1.02],
        Hc2: [0, 1.32, -1.02],
        I1: [-1.35, 2.68, 0],
        Zn1: [0.85, 2.82, 0],
        I2: [2.85, 3.35, 0],
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1c', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4c', order: 1, style: 'solid', opacity: 1 },

        { from: 'C_carbene', to: 'Hc1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'Hc2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'I1', order: 1, style: 'dashed', opacity: 0.52 },
        { from: 'C_carbene', to: 'Zn1', order: 1, style: 'dashed', opacity: 0.48 },
        { from: 'Zn1', to: 'I2', order: 1, style: 'solid', opacity: 1 },
        { from: 'Zn1', to: 'I1', order: 1, style: 'dashed', opacity: 0.62 },
        { from: 'C2', to: 'C_carbene', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'C3', to: 'C_carbene', order: 1, style: 'dashed', opacity: 0.68 },
      ],
      arrows: [
        { from: ['C2', 'C3'], to: 'C_carbene', type: 'double', activeRange: [0.06, 0.8] },
        { from: ['C_carbene', 'I1'], to: 'C2', type: 'double', activeRange: [0.06, 0.8] },
      ],
      orbitals: [
        { atomId: 'C_carbene', type: 'sp2', axis: [0, -1, 0], invertPhase: false, scale: 1.08, opacity: 0.68 },
        { atomId: 'C2', type: 'sp3', axis: [0.4, 0.9, 0], invertPhase: false, scale: 0.92, opacity: 0.58 },
        { atomId: 'C3', type: 'sp3', axis: [-0.4, 0.9, 0], invertPhase: false, scale: 0.92, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C_carbene'], label: 'C2···CH₂ 半键' },
        { type: 'distance', atomIds: ['C3', 'C_carbene'], label: 'C3···CH₂ 半键' },
        { type: 'angle', atomIds: ['C2', 'C_carbene', 'C3'], label: '∠C2-CH₂-C3' },
      ],
    },
    {
      t: 1,
      stageName: '产物态：反-1,2-二甲基环丙烷 + ZnI₂',
      description:
        '两个新 C-C σ 键同步闭合形成三元环丙烷骨架（环内角 60.0°，香蕉键弯曲重叠），无机副产物 ZnI₂ 离去。由于顺式立体专一性加成且无重排，原反-2-丁烯的两个甲基依然严格处于环丙烷平面的异侧（一前一后），100% 得到反-1,2-二甲基环丙烷！',
      energy: 10,
      positions: {
        // 等边三角形环丙烷：边长 1.51 Å，内角 60.0°
        C2: [-0.755, -0.75, 0],
        C3: [0.755, -0.75, 0],
        C_carbene: [0, 0.558, 0],

        // 两个甲基保持严格反式（C1 在 +Z 前侧，C4 在 -Z 后侧）
        C1: [-1.58, -1.22, 1.18],
        H2: [-1.32, -1.18, -0.84],
        C4: [1.58, -1.22, -1.18],
        H3: [1.32, -1.18, 0.84],

        H1a: [-2.64, -1.18, 0.94],
        H1b: [-1.36, -0.52, 1.98],
        H1c: [-1.34, -2.22, 1.52],
        H4a: [2.64, -1.18, -0.94],
        H4b: [1.36, -0.52, -1.98],
        H4c: [1.34, -2.22, -1.52],

        Hc1: [0, 1.18, 0.9],
        Hc2: [0, 1.18, -0.9],

        // 线性 ZnI2 分子在上方离去
        I1: [-2.35, 3.25, 0],
        Zn1: [0, 3.25, 0],
        I2: [2.35, 3.25, 0],
      },
      bonds: [
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_carbene', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_carbene', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1c', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4c', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'Hc1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_carbene', to: 'Hc2', order: 1, style: 'solid', opacity: 1 },
        { from: 'Zn1', to: 'I1', order: 1, style: 'solid', opacity: 1 },
        { from: 'Zn1', to: 'I2', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [],
      measurements: [
        { type: 'angle', atomIds: ['C2', 'C_carbene', 'C3'], label: '环丙烷内角' },
        { type: 'distance', atomIds: ['C2', 'C_carbene'], label: 'C2-CH₂ 键长' },
        { type: 'distance', atomIds: ['C3', 'C_carbene'], label: 'C3-CH₂ 键长' },
      ],
    },
  ],
};
