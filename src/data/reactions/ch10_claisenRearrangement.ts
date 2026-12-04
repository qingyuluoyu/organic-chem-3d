import { ReactionData } from '../../types/reaction';

/**
 * 第10章 10.4节：烯丙基芳基醚的 Claisen 重排（王积涛教材第 301-302 页）
 * 烯丙基苯基醚 --(200℃ 加热)--> 邻烯丙基苯酚
 *
 * 周环 [3,3]-σ 迁移立体细节与环外绕行互变异构：
 * - 苯环置于水平 X-Z 平面，C1 (左前) 连氧 O，邻位 C2 (右前) 朝向观众
 * - 烯丙基链 O - C_alpha - C_beta = C_gamma 折回 C2 正上方 (+Y) 构成椅式六元环过渡态，伴随烯丙基碳位反转 (C_gamma 成键!)
 * - 生成邻烯丙基环己二烯酮中间体后，H2 严格沿苯环前外侧圆弧 (z = +2.85 Å) 绕行转移至羰基氧 O，恢复 6π 芳香性
 */

const BACK_BENZENE_POS: Record<string, [number, number, number]> = {
  C3: [1.4, 0, 0],
  C4: [0.7, 0, -1.212],
  C5: [-0.7, 0, -1.212],
  C6: [-1.4, 0, 0],
  H3: [2.48, 0, 0],
  H4: [1.24, 0, -2.15],
  H5: [-1.24, 0, -2.15],
  H6: [-2.48, 0, 0],
};

const STATIC_BONDS = [
  { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C4', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'C5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'C6', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'C1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'H6', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_alpha', to: 'Ha1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_alpha', to: 'Ha2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_beta', to: 'Hb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_gamma', to: 'Hg1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_gamma', to: 'Hg2', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

export const ch10ClaisenRearrangement: ReactionData = {
  id: 'ch10-claisen-rearrangement',
  chapter: 10,
  textbookSection: '第10章 10.4节',
  title: '烯丙基芳基醚的 Claisen [3,3]-σ 迁移重排',
  equation: 'C₆H₅-O-CH₂CH=CH₂ --(200℃ Δ)--> 邻烯丙基苯酚',
  equationNote: '烯丙基苯基醚 ──▶ 邻烯丙基环己二烯酮 ──▶ 邻烯丙基苯酚（烯丙基倒置迁移）',
  mechanismType: '周环/协同反应',
  cameraDistance: 10.2,
  cameraTargetY: 0.45,
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2 (邻位)' },
    { id: 'C3', element: 'C' },
    { id: 'C4', element: 'C' },
    { id: 'C5', element: 'C' },
    { id: 'C6', element: 'C' },
    { id: 'H2', element: 'H', label: 'H₂' },
    { id: 'H3', element: 'H' },
    { id: 'H4', element: 'H' },
    { id: 'H5', element: 'H' },
    { id: 'H6', element: 'H' },

    { id: 'O', element: 'O', label: 'O' },
    { id: 'C_alpha', element: 'C', label: 'Cα' },
    { id: 'C_beta', element: 'C', label: 'Cβ' },
    { id: 'C_gamma', element: 'C', label: 'Cγ' },
    { id: 'Ha1', element: 'H', radius: 0.22 },
    { id: 'Ha2', element: 'H', radius: 0.22 },
    { id: 'Hb', element: 'H', radius: 0.22 },
    { id: 'Hg1', element: 'H', radius: 0.22 },
    { id: 'Hg2', element: 'H', radius: 0.22 },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '醚链预组织', cue: '沿苯基氧与烯丙基链寻找六元排列，标记将连到苯环的端碳。' },
      stageName: '反应物：烯丙基苯基醚（椅式预备构象）',
      description:
        '烯丙基苯基醚受热（~200℃）无需任何酸碱催化剂即可发生分子内重排。氧原子连在苯环 C1 上，烯丙基链（O-Cα-Cβ=Cγ）向上折回至邻位 C2 正上方（+Y），摆好六元环椅式周环反应预备构象。',
      energy: 38,
      positions: {
        ...BACK_BENZENE_POS,
        C1: [-0.7, 0, 1.212],
        C2: [0.7, 0, 1.212],
        H2: [1.24, 0, 2.15],

        O: [-1.32, 0.12, 2.38],
        C_alpha: [-1.18, 1.48, 2.86],
        C_beta: [0.22, 1.98, 2.68],
        C_gamma: [0.92, 1.88, 1.54],

        Ha1: [-1.42, 1.52, 3.92],
        Ha2: [-1.88, 2.12, 2.32],
        Hb: [0.68, 2.42, 3.55],
        Hg1: [1.98, 2.12, 1.52],
        Hg2: [0.46, 1.68, 0.58],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O', order: 1, style: 'solid', opacity: 1 },
        { from: 'O', to: 'C_alpha', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_alpha', to: 'C_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_beta', to: 'C_gamma', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C_beta', 'C_gamma'], to: 'C2', type: 'double', activeRange: [0.06, 0.62] },
        { from: ['C1', 'C2'], to: ['C1', 'O'], type: 'double', activeRange: [0.06, 0.62] },
        { from: ['O', 'C_alpha'], to: ['C_alpha', 'C_beta'], type: 'double', activeRange: [0.06, 0.62] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
        { atomId: 'C_gamma', type: 'pi', axis: [0, -1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C_gamma'], label: 'C2···Cγ 距离' },
        { type: 'distance', atomIds: ['O', 'C_alpha'], label: 'O-Cα 醚键' },
      ],
    },
    {
      t: 0.42,
      teaching: { title: '六元重排 ‡', cue: '沿电子箭头比较断开的 O–C 键和新形成的邻位 C–C 键。', kind: 'transition' },
      stageName: '[3,3]-σ 迁移六元环椅式协同过渡态 TS1',
      description:
        '周环协同 [3,3]-σ 迁移过渡态！6 个电子在椅式六元环（C1-O-Cα-Cβ-Cγ-C2）中同步环流（三条双电子弯箭头首尾闭合）：O-Cα 旧键断裂的同时 C2-Cγ 新键生成，同位素标记实验证实是末端 Cγ（而非 Cα）连接到了邻位 C2 上！',
      energy: 86,
      positions: {
        ...BACK_BENZENE_POS,
        C1: [-0.72, 0, 1.212],
        C2: [0.72, 0, 1.212],
        H2: [1.22, -0.35, 2.08],

        O: [-1.32, 0.08, 2.3],
        C_alpha: [-1.05, 1.82, 2.75],
        C_beta: [0.28, 2.08, 2.48],
        C_gamma: [0.85, 1.52, 1.38],

        Ha1: [-1.38, 2.05, 3.76],
        Ha2: [-1.78, 2.15, 2.02],
        Hb: [0.82, 2.65, 3.22],
        Hg1: [1.92, 1.72, 1.35],
        Hg2: [0.38, 1.82, 0.44],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'O', to: 'C_alpha', order: 1, style: 'dashed', opacity: 0.52 },
        { from: 'C_alpha', to: 'C_beta', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C_beta', to: 'C_gamma', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_gamma', order: 1, style: 'dashed', opacity: 0.62 },
      ],
      arrows: [
        { from: ['C_beta', 'C_gamma'], to: 'C2', type: 'double', activeRange: [0.06, 0.62] },
        { from: ['C1', 'C2'], to: ['C1', 'O'], type: 'double', activeRange: [0.06, 0.62] },
        { from: ['O', 'C_alpha'], to: ['C_alpha', 'C_beta'], type: 'double', activeRange: [0.06, 0.62] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
        { atomId: 'C_gamma', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C_gamma'], label: 'C2···Cγ 半键' },
        { type: 'distance', atomIds: ['O', 'C_alpha'], label: 'O···Cα 断键' },
      ],
    },
    {
      t: 0.7,
      teaching: { title: '环己二烯酮', cue: '定位临时形成的羰基，再确认烯丙基已接到苯环的邻位碳。', kind: 'intermediate' },
      stageName: '环己二烯酮中间体 (6-Allylcyclohexa-2,4-dienone)',
      description:
        '[3,3]-σ 迁移完成，生成非芳香性的邻烯丙基环己二烯酮中间体！C1=O 羰基双键形成，邻位 C2 转为 109.5° sp³ 四面体（新烯丙基位于上方 +Y，原邻位氢 H₂ 向下弯折 -Y）。若两个邻位均被取代基占据，该中间体还会继续发生第二次对位 Cope 重排！',
      energy: 52,
      positions: {
        ...BACK_BENZENE_POS,
        C1: [-0.74, 0, 1.22],
        C2: [0.74, 0, 1.22],
        // C2 呈 109.5° sp3 四面体：H2 向右前下方弯折 (-Y)，C_gamma 连在右上方 (+Y)
        H2: [1.18, -0.88, 1.72],

        O: [-1.32, 0, 2.3],
        C_gamma: [1.12, 1.32, 1.92],
        C_beta: [0.42, 2.52, 1.38],
        C_alpha: [-0.75, 2.98, 1.82],

        Hg1: [2.2, 1.45, 1.85],
        Hg2: [0.85, 1.22, 2.98],
        Hb: [0.92, 3.05, 0.56],
        Ha1: [-1.22, 3.85, 1.38],
        Ha2: [-1.26, 2.48, 2.64],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_gamma', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_gamma', to: 'C_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_beta', to: 'C_alpha', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C2', 'H2'], to: ['C1', 'C2'], type: 'double', activeRange: [0.73, 0.96] },
        { from: ['C1', 'O'], to: 'H2', type: 'double', activeRange: [0.73, 0.96] },
      ],
      orbitals: [],
      measurements: [
        { type: 'angle', atomIds: ['C_gamma', 'C2', 'H2'], label: 'C2(sp³) 键角' },
        { type: 'distance', atomIds: ['C1', 'O'], label: 'C1=O 酮羰基' },
      ],
    },
    {
      t: 0.85,
      teaching: { title: '质子转移 ‡', cue: '追踪转移到氧的氢，观察环中哪些键同步重新排列。', kind: 'transition' },
      stageName: '酮-烯醇互变异构过渡态 TS2（H₂ 环外绕行转移）',
      description:
        '由于恢复苯环 150 kJ/mol 芳香稳定能的巨大热力学驱动力，环己二烯酮迅速发生烯醇化互变异构：质子 H₂ 经苯环前外侧圆弧向羰基氧 O 转移（溶剂协助质子传递），C2-H₂ 成键电子对回流重建芳香大 π 键！',
      energy: 60,
      positions: {
        ...BACK_BENZENE_POS,
        C1: [-0.72, 0, 1.215],
        C2: [0.72, 0, 1.215],
        // H2 严格沿苯环前外侧圆弧 (z = +2.85 Å) 绕行，绝不穿过 C1-C2 键！
        H2: [-0.08, -0.42, 2.85],

        O: [-1.32, 0, 2.35],
        C_gamma: [1.28, 0.58, 2.28],
        C_beta: [0.85, 1.98, 2.62],
        C_alpha: [-0.28, 2.52, 3.08],

        Hg1: [2.35, 0.55, 2.12],
        Hg2: [1.08, -0.05, 3.16],
        Hb: [1.62, 2.62, 2.48],
        Ha1: [-0.52, 3.55, 3.3],
        Ha2: [-1.08, 1.92, 3.25],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'C2', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C2', to: 'H2', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'O', to: 'H2', order: 1, style: 'dashed', opacity: 0.62 },
        { from: 'C1', to: 'O', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_gamma', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_gamma', to: 'C_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_beta', to: 'C_alpha', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C2', 'H2'], to: ['C1', 'C2'], type: 'double', activeRange: [0.73, 0.96] },
        { from: ['C1', 'O'], to: 'H2', type: 'double', activeRange: [0.73, 0.96] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.5 },
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O', 'H2'], label: 'O···H₂ 转移' },
        { type: 'distance', atomIds: ['C2', 'C_gamma'], label: 'C2-Cγ 新键' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '邻烯丙基苯酚', cue: '确认 OH 和烯丙基位于相邻环位，并定位侧链上保留的双键。' },
      stageName: '最终产物：邻烯丙基苯酚（芳香性完全恢复）',
      description:
        '烯醇化完成，高产率得到邻烯丙基苯酚！C2 重新恢复 120.0° sp² 平面构型，闭合 6π 芳香共轭体系完全恢复，新生成的端烯双键位于 Cα=Cβ（烯丙基碳链完成倒置迁移）。',
      energy: 14,
      positions: {
        ...BACK_BENZENE_POS,
        C1: [-0.7, 0, 1.212],
        C2: [0.7, 0, 1.212],

        O: [-1.38, 0, 2.38],
        H2: [-0.82, 0, 3.18],

        C_gamma: [1.46, 0, 2.52],
        C_beta: [1.48, 1.36, 3.16],
        C_alpha: [0.58, 2.32, 2.92],

        Hg1: [2.5, -0.28, 2.34],
        Hg2: [1.02, -0.74, 3.2],
        Hb: [2.32, 1.56, 3.82],
        Ha1: [0.68, 3.3, 3.38],
        Ha2: [-0.26, 2.16, 2.26],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O', order: 1, style: 'solid', opacity: 1 },
        { from: 'O', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_gamma', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_gamma', to: 'C_beta', order: 1, style: 'solid', opacity: 1 },
        { from: 'C_beta', to: 'C_alpha', order: 2, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
        { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
        { atomId: 'C4', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
        { atomId: 'C5', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
        { atomId: 'C6', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.82, opacity: 0.42 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C_gamma'], label: 'C(芳)-Cγ 键长' },
        { type: 'distance', atomIds: ['C_alpha', 'C_beta'], label: 'Cα=Cβ 双键' },
        { type: 'angle', atomIds: ['C1', 'C2', 'C_gamma'], label: '平面 ∠C1-C2-Cγ' },
      ],
    },
  ],
};
