import { ReactionData } from '../../types/reaction';

/**
 * 第5章 5.8节：Diels-Alder [4+2] 环加成反应（1,3-丁二烯 + 乙烯 -> 环己烯）
 * 展示前线分子轨道（HOMO of diene + LUMO of dienophile）同相重叠加成，以及三条同步环状双电子弯箭头
 */
export const dielsAlderReaction: ReactionData = {
  id: 'ch5-diels-alder',
  chapter: 5,
  textbookSection: '第5章 5.8节',
  title: 'Diels-Alder [4+2] 环加成反应',
  equation: 'CH₂=CH-CH=CH₂ + CH₂=CH₂ --(Δ)--> 环己烯 (Cyclohexene)',
  equationNote: '1,3-丁二烯（共轭双烯体） + 乙烯（亲二烯体） ──▶ 环己烯（六元环协同环加成）',
  mechanismType: '周环/协同反应',
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2' },
    { id: 'C3', element: 'C', label: 'C3' },
    { id: 'C4', element: 'C', label: 'C4' },
    { id: 'C5', element: 'C', label: 'C5' },
    { id: 'C6', element: 'C', label: 'C6' },
    // 丁二烯上的 6 个氢
    { id: 'H1i', element: 'H' },
    { id: 'H1o', element: 'H' },
    { id: 'H2', element: 'H' },
    { id: 'H3', element: 'H' },
    { id: 'H4i', element: 'H' },
    { id: 'H4o', element: 'H' },
    // 亲二烯体（乙烯）上的 4 个氢
    { id: 'H5a', element: 'H' },
    { id: 'H5b', element: 'H' },
    { id: 'H6a', element: 'H' },
    { id: 'H6b', element: 'H' },
  ],
  keyframes: [
    {
      t: 0,
      stageName: '反应物态：s-cis 1,3-丁二烯与乙烯平行接近',
      description:
        '1,3-丁二烯必须采取 s-cis（顺式单键）构象才能参与环加成。乙烯（亲二烯体）从丁二烯平面下方沿同面-同面（Suprafacial）方向平行接近。开启「显示轨道相位」可观察丁二烯 HOMO (ψ₂) 与乙烯 LUMO (π*) 端基碳同相匹配！',
      energy: 25,
      positions: {
        C1: [-0.7, 0.85, 1.25],
        C2: [-1.42, 0.85, 0.08],
        C3: [-0.72, 0.85, -1.12],
        C4: [0.65, 0.85, -1.15],
        C5: [1.35, -1.35, -0.68],
        C6: [0.68, -1.35, 0.65],

        H1i: [0.35, 0.88, 1.28],
        H1o: [-1.22, 0.88, 2.18],
        H2: [-2.48, 0.88, 0.1],
        H3: [-1.25, 0.88, -2.04],
        H4i: [1.22, 0.88, -0.25],
        H4o: [1.18, 0.88, -2.08],

        H5a: [0.85, -1.42, -1.62],
        H5b: [2.42, -1.42, -0.68],
        H6a: [-0.38, -1.42, 0.72],
        H6b: [1.25, -1.42, 1.55],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 2, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 2, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'dashed', opacity: 0 },
        { from: 'C6', to: 'C1', order: 1, style: 'dashed', opacity: 0 },

        { from: 'C1', to: 'H1i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6b', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.05, 0.85] },
        { from: ['C3', 'C4'], to: ['C4', 'C5'], type: 'double', activeRange: [0.05, 0.85] },
        { from: ['C5', 'C6'], to: ['C6', 'C1'], type: 'double', activeRange: [0.05, 0.85] },
      ],
      orbitals: [
        // 1,3-丁二烯 HOMO (ψ2): C1(+), C2(+), C3(-), C4(-)
        { atomId: 'C1', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.95, opacity: 0.62 },
        { atomId: 'C2', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.72, opacity: 0.45 },
        { atomId: 'C3', type: 'p', axis: [0, -1, 0], invertPhase: true, scale: 0.72, opacity: 0.45 },
        { atomId: 'C4', type: 'p', axis: [0, -1, 0], invertPhase: true, scale: 0.95, opacity: 0.62 },
        // 乙烯 LUMO (π*): C6(+) 对齐 C1(+), C5(-) 对齐 C4(-)
        { atomId: 'C6', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.62 },
        { atomId: 'C5', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 0.95, opacity: 0.62 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C6'], label: 'C1···C6 距离' },
        { type: 'distance', atomIds: ['C4', 'C5'], label: 'C4···C5 距离' },
      ],
    },
    {
      t: 0.5,
      stageName: '六元芳香性协同过渡态 (Boat-like TS‡)',
      description:
        '一步协同周环机理，无离子或自由基中间体！6 个 π 电子在船式六元环过渡态中离域流动（Hückel 4n+2 芳香性过渡态）：两个旧 π 键消逝，C2=C3 新 π 键与 C1-C6、C4-C5 两个新 σ 键同步形成。端基碳从 sp² 向 sp³ 旋转重杂化。',
      energy: 86,
      positions: {
        C1: [-0.45, 0.42, 1.24],
        C2: [-1.36, 0.58, 0.02],
        C3: [-0.72, 0.58, -1.16],
        C4: [0.68, 0.42, -1.02],
        C5: [1.26, -0.62, -0.52],
        C6: [0.62, -0.62, 0.72],

        H1i: [0.32, 1.15, 1.48],
        H1o: [-1.05, 0.25, 2.12],
        H2: [-2.42, 0.68, 0.04],
        H3: [-1.25, 0.68, -2.08],
        H4i: [1.18, 1.15, -0.38],
        H4o: [1.15, 0.25, -1.98],

        H5a: [0.85, -1.48, -1.05],
        H5b: [2.34, -0.65, -0.58],
        H6a: [-0.15, -1.48, 0.95],
        H6b: [1.28, -0.65, 1.58],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'C6', to: 'C1', order: 1, style: 'dashed', opacity: 0.68 },

        { from: 'C1', to: 'H1i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6b', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.05, 0.85] },
        { from: ['C3', 'C4'], to: ['C4', 'C5'], type: 'double', activeRange: [0.05, 0.85] },
        { from: ['C5', 'C6'], to: ['C6', 'C1'], type: 'double', activeRange: [0.05, 0.85] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [0.4, -0.9, -0.2], invertPhase: false, scale: 1.05, opacity: 0.7 },
        { atomId: 'C6', type: 'sp3', axis: [-0.4, 0.9, 0.2], invertPhase: false, scale: 1.05, opacity: 0.7 },
        { atomId: 'C4', type: 'sp3', axis: [0.3, -0.9, 0.2], invertPhase: true, scale: 1.05, opacity: 0.7 },
        { atomId: 'C5', type: 'sp3', axis: [-0.3, 0.9, -0.2], invertPhase: true, scale: 1.05, opacity: 0.7 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C6'], label: 'C1···C6 半键' },
        { type: 'distance', atomIds: ['C4', 'C5'], label: 'C4···C5 半键' },
      ],
    },
    {
      t: 1,
      stageName: '产物态：环己烯（半椅式稳定构象）',
      description:
        '生成两个能量更低的 C-C σ 键与一个 C2=C3 新双键，反应显著放热！由于协同同面加成，亲二烯体与二烯体原有的顺反立体化学构型 100% 保持（顺式加成原则）。',
      energy: 6,
      positions: {
        C1: [-0.18, 0.12, 1.32],
        C2: [-1.28, 0.28, 0.32],
        C3: [-0.95, 0.28, -0.98],
        C4: [0.48, 0.12, -1.36],
        C5: [1.38, -0.28, -0.2],
        C6: [1.05, 0.22, 1.12],

        H1i: [-0.45, 0.75, 2.16],
        H1o: [-0.28, -0.92, 1.64],
        H2: [-2.3, 0.42, 0.65],
        H3: [-1.72, 0.42, -1.72],
        H4i: [0.65, 0.85, -2.15],
        H4o: [0.68, -0.86, -1.78],

        H5a: [1.28, -1.35, -0.02],
        H5b: [2.42, -0.08, -0.45],
        H6a: [1.22, 1.28, 1.28],
        H6b: [1.68, -0.28, 1.86],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'C6', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },

        { from: 'C1', to: 'H1i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'H3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4i', order: 1, style: 'solid', opacity: 1 },
        { from: 'C4', to: 'H4o', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C5', to: 'H5b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C6', to: 'H6b', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
        { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C6'], label: 'C1-C6 σ键' },
        { type: 'distance', atomIds: ['C4', 'C5'], label: 'C4-C5 σ键' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
      ],
    },
  ],
};
