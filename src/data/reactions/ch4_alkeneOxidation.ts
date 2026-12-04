import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第4章 4.4 / 4.6节：烯烃的氧化 — 双条件对照 variants（王积涛教材第 102-104 页）
 * 两条路径分别配置独立的 atoms 列表：
 * - 路径 A：冷稀 KMnO4 氧化 -> 五元环状高锰酸酯中间体 -> 顺-1,2-环己二醇 + MnO2
 * - 路径 B：过氧酸 (CH3CO3H) 环氧化 -> Bartlett 蝴蝶型三元环协同过渡态 -> 顺式环氧环己烷 + CH3COOH
 */

const BASE_CYCLOHEXENE_ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'C1' },
  { id: 'C2', element: 'C', label: 'C2' },
  { id: 'C3', element: 'C' },
  { id: 'C4', element: 'C' },
  { id: 'C5', element: 'C' },
  { id: 'C6', element: 'C' },
  { id: 'H1', element: 'H' },
  { id: 'H2', element: 'H' },
  { id: 'H3a', element: 'H' },
  { id: 'H3b', element: 'H' },
  { id: 'H4a', element: 'H' },
  { id: 'H4b', element: 'H' },
  { id: 'H5a', element: 'H' },
  { id: 'H5b', element: 'H' },
  { id: 'H6a', element: 'H' },
  { id: 'H6b', element: 'H' },
];

const BACK_RING_POS: Record<string, [number, number, number]> = {
  C3: [1.48, -0.58, -0.15],
  C4: [0.76, -0.18, -1.36],
  C5: [-0.76, -0.84, -1.36],
  C6: [-1.48, -0.42, -0.15],
  H3a: [2.15, -1.42, -0.02],
  H3b: [2.12, 0.28, -0.32],
  H4a: [0.82, 0.92, -1.48],
  H4b: [1.22, -0.62, -2.25],
  H5a: [-0.82, -1.92, -1.48],
  H5b: [-1.22, -0.38, -2.25],
  H6a: [-2.15, 0.42, -0.02],
  H6b: [-2.12, -1.28, -0.32],
};

const RING_SKELETON_BONDS = [
  { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'C5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'C6', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'C1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'H6a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'H6b', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

// 路径 A 独立原子列表：环己烯 + MnO4- + 水解质子
const KMNO4_ATOMS: AtomDef[] = [
  ...BASE_CYCLOHEXENE_ATOMS,
  { id: 'Mn1', element: 'Mn', label: 'Mn(VII)' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'O2', element: 'O', label: 'O₂' },
  { id: 'O3', element: 'O' },
  { id: 'O4', element: 'O' },
  { id: 'Ho1', element: 'H' },
  { id: 'Ho2', element: 'H' },
];

// 路径 B 独立原子列表：环己烯 + 过氧乙酸 CH3CO3H
const PERACID_ATOMS: AtomDef[] = [
  ...BASE_CYCLOHEXENE_ATOMS,
  { id: 'O_epox', element: 'O', label: 'O (亲电氧)' },
  { id: 'O_inner', element: 'O' },
  { id: 'O_carb', element: 'O' },
  { id: 'C_ac', element: 'C', label: 'C=O' },
  { id: 'H_ac', element: 'H' },
  { id: 'C_me', element: 'C' },
  { id: 'Hm1', element: 'H' },
  { id: 'Hm2', element: 'H' },
  { id: 'Hm3', element: 'H' },
];

export const ch4AlkeneOxidation: ReactionData = {
  id: 'ch4-alkene-oxidation',
  chapter: 4,
  textbookSection: '第4章 4.4 / 4.6节',
  title: '烯烃的氧化（冷稀 KMnO₄ 顺式邻二醇 / 过氧酸环氧化）',
  equation: '环己烯 + [O] → 顺-1,2-环己二醇 (KMnO₄) / 环氧环己烷 (RCO₃H)',
  equationNote: '环己烯 + 氧化剂 ──▶ 顺-1,2-环己二醇（冷稀高锰酸钾） 或 环氧环己烷（过氧酸）',
  mechanismType: '周环/协同反应',
  atoms: KMNO4_ATOMS,
  variants: [
    {
      id: 'kmno4-syn-diol',
      conditionLabel: '冷稀 KMnO₄ 氧化（顺式邻二醇）',
      equation: '环己烯 + KMnO₄ --(OH⁻, H₂O / 冷、稀)--> 顺-1,2-环己二醇 + MnO₂↓',
      equationNote: '环己烯 + 高锰酸钾 ──▶ 五元环锰酸酯 ──▶ 顺-1,2-环己二醇（同侧顺式邻二醇）',
      atoms: KMNO4_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '高锰酸根对准', cue: '观察高锰酸根的氧从双键的同一面靠近两个碳。' },
          stageName: '反应物靠近：MnO₄⁻ 同侧对准环己烯双键',
          description:
            '在碱性冷稀高锰酸钾水溶液中（Baeyer 试验），正四面体构型的紫红色 MnO₄⁻ 离子从环己烯双键同一侧（+Y 上方）靠近，两个氧原子 O₁ 与 O₂ 分别对准双键碳 C1 与 C2。',
          energy: 24,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.67, -0.5, 1.12],
            C2: [0.67, -0.5, 1.12],
            H1: [-1.24, -0.5, 2.04],
            H2: [1.24, -0.5, 2.04],

            Mn1: [0, 2.55, 1.05],
            O1: [-0.95, 1.62, 1.12],
            O2: [0.95, 1.62, 1.12],
            O3: [0, 3.45, 2.15],
            O4: [0, 3.45, -0.05],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'Mn1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O3', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O4', order: 2, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'O1', type: 'double', activeRange: [0.04, 0.45] },
            { from: ['Mn1', 'O2'], to: 'C2', type: 'double', activeRange: [0.04, 0.45] },
          ],
          orbitals: [
            { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
            { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1···O₁ 距离' },
            { type: 'distance', atomIds: ['C2', 'O2'], label: 'C2···O₂ 距离' },
          ],
        },
        {
          t: 0.25,
          teaching: { title: '同侧环加成 ‡', cue: '找出同时出现接触的两组 C···O，并比较它们朝向环的哪一面。', kind: 'transition' },
          stageName: '[3+2] 协同环加成过渡态 TS1',
          description:
            'C1=C2 π 电子与 MnO₄⁻ 的两个氧原子经一步协同 [3+2] 偶极环加成过渡态同步成键（两条双电子弯箭头同向环流），锰从 +7 价还原为 +5 价。',
          energy: 78,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.72, -0.5, 1.12],
            C2: [0.72, -0.5, 1.12],
            H1: [-1.3, -0.68, 2.0],
            H2: [1.3, -0.68, 2.0],

            Mn1: [0, 2.02, 1.05],
            O1: [-0.88, 1.02, 1.12],
            O2: [0.88, 1.02, 1.12],
            O3: [0, 2.95, 2.15],
            O4: [0, 2.95, -0.05],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'C2', to: 'O2', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'Mn1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O3', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O4', order: 2, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'O1', type: 'double', activeRange: [0.04, 0.45] },
            { from: ['Mn1', 'O2'], to: 'C2', type: 'double', activeRange: [0.04, 0.45] },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1···O₁ 半键' },
            { type: 'distance', atomIds: ['C2', 'O2'], label: 'C2···O₂ 半键' },
          ],
        },
        {
          t: 0.5,
          teaching: { title: '五元锰酸酯', cue: '沿 Mn–O–C–C–O 数一圈，确认两个氧都已接到环己烷骨架。', kind: 'intermediate' },
          stageName: '五元环状高锰酸酯中间体 (Cyclic Manganate Ester)',
          description:
            '生成五元环状锰酸酯中间体（C1-O₁-Mn-O₂-C2）！两个 C-O 键严格锁定在环己烷平面的同一侧（+Y 上方），这直接决定了最终邻二醇的顺式立体化学。',
          energy: 42,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.76, -0.5, 1.12],
            C2: [0.76, -0.5, 1.12],
            H1: [-1.36, -0.82, 1.96],
            H2: [1.36, -0.82, 1.96],

            Mn1: [0, 1.78, 1.05],
            O1: [-0.84, 0.86, 1.15],
            O2: [0.84, 0.86, 1.15],
            O3: [0, 2.72, 2.15],
            O4: [0, 2.72, -0.05],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O3', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O4', order: 2, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1-O₁ 键长' },
            { type: 'distance', atomIds: ['C2', 'O2'], label: 'C2-O₂ 键长' },
            { type: 'angle', atomIds: ['O1', 'Mn1', 'O2'], label: '∠O₁-Mn-O₂' },
          ],
        },
        {
          t: 0.76,
          teaching: { title: '锰氧键解离 ‡', cue: '观察正在拉开的 Mn–O 接触，以及仍保留在碳上的两个氧。', kind: 'transition' },
          stageName: '碱性水解释放过渡态 TS2（Mn-O 键断裂）',
          description:
            '在冷稀碱性水溶液中，环状锰酸酯的 Mn-O 键发生水解断裂（注意 C-O 键完好保留，因此碳原子构型不变！），同时氧原子质子化。',
          energy: 56,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.76, -0.5, 1.12],
            C2: [0.76, -0.5, 1.12],
            H1: [-1.36, -0.82, 1.96],
            H2: [1.36, -0.82, 1.96],

            O1: [-0.88, 0.88, 1.2],
            O2: [0.88, 0.88, 1.2],
            Ho1: [-1.78, 1.15, 1.48],
            Ho2: [1.78, 1.15, 1.48],

            Mn1: [0, 2.65, 0.95],
            O3: [-1.15, 3.15, 1.25],
            O4: [1.15, 3.15, 0.65],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O1', order: 1, style: 'dashed', opacity: 0.35 },
            { from: 'Mn1', to: 'O2', order: 1, style: 'dashed', opacity: 0.35 },
            { from: 'O1', to: 'Ho1', order: 1, style: 'dashed', opacity: 0.7 },
            { from: 'O2', to: 'Ho2', order: 1, style: 'dashed', opacity: 0.7 },
            { from: 'Mn1', to: 'O3', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O4', order: 2, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1-OH (同侧)' },
            { type: 'distance', atomIds: ['C2', 'O2'], label: 'C2-OH (同侧)' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '顺式邻二醇', cue: '从环侧面查看两个羟基，确认它们朝向同一面。' },
          stageName: '产物态：顺-1,2-环己二醇 + MnO₂↓',
          description:
            '紫红色 KMnO₄ 褪色并析出棕黑色 MnO₂ 沉淀（定性检验烯烃双键的特征现象），有机主产物为内消旋的顺-1,2-环己二醇——两个羟基 -OH 均位于碳环同一侧（+Y）！请务必控制冷、稀条件，否则热浓 KMnO₄ 会导致双键彻底氧化断裂为己二酸。',
          energy: 8,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.77, -0.5, 1.12],
            C2: [0.77, -0.5, 1.12],
            H1: [-1.36, -0.84, 1.96],
            H2: [1.36, -0.84, 1.96],

            O1: [-0.88, 0.92, 1.22],
            O2: [0.88, 0.92, 1.22],
            Ho1: [-1.76, 1.18, 1.52],
            Ho2: [1.76, 1.18, 1.52],

            Mn1: [0, 3.35, 0.85],
            O3: [-1.52, 3.45, 0.85],
            O4: [1.52, 3.45, 0.85],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O2', order: 1, style: 'solid', opacity: 1 },
            { from: 'O1', to: 'Ho1', order: 1, style: 'solid', opacity: 1 },
            { from: 'O2', to: 'Ho2', order: 1, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O3', order: 2, style: 'solid', opacity: 1 },
            { from: 'Mn1', to: 'O4', order: 2, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1-OH 键长' },
            { type: 'distance', atomIds: ['C2', 'O2'], label: 'C2-OH 键长' },
            { type: 'angle', atomIds: ['O1', 'C1', 'C2'], label: '∠HO-C1-C2' },
          ],
        },
      ],
    },
    {
      id: 'peracid-epoxidation',
      conditionLabel: '过氧酸环氧化（RCO₃H，顺式环氧化）',
      equation: '环己烯 + CH₃CO₃H → 顺式环氧环己烷 + CH₃COOH',
      equationNote: '环己烯 + 过氧乙酸 ──▶ 环氧环己烷（一步顺式环氧化） + 乙酸',
      atoms: PERACID_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '过氧酸靠近', cue: '沿过氧酸找到 O–O 键，定位朝向烯烃的末端过氧氧。' },
          stageName: '反应物靠近：过氧乙酸分子内氢键构象对准 π 键',
          description:
            '过氧酸（如过氧乙酸 CH₃CO₃H 或 mCPBA）在非极性溶剂中呈分子内五元环氢键构象。过氧键（O-O）键能很弱且受酰基吸电子极化，末端亲电氧原子从环己烯双键正上方（+Y）接近。',
          energy: 22,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.67, -0.5, 1.12],
            C2: [0.67, -0.5, 1.12],
            H1: [-1.24, -0.5, 2.04],
            H2: [1.24, -0.5, 2.04],

            O_epox: [0, 1.52, 1.12],
            O_inner: [-0.95, 2.65, 1.12],
            C_ac: [0.05, 3.55, 1.12],
            O_carb: [1.22, 3.18, 1.12],
            H_ac: [0.92, 1.98, 1.12],

            C_me: [-0.32, 4.98, 1.12],
            Hm1: [-1.38, 5.12, 1.12],
            Hm2: [0.12, 5.45, 1.98],
            Hm3: [0.12, 5.45, 0.26],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'O_epox', to: 'O_inner', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_inner', to: 'C_ac', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_ac', to: 'O_carb', order: 2, style: 'solid', opacity: 1 },
            { from: 'O_epox', to: 'H_ac', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_carb', to: 'H_ac', order: 1, style: 'dashed', opacity: 0.35 },
            { from: 'C_ac', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm3', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'O_epox', type: 'double', activeRange: [0.06, 0.84] },
            { from: ['O_epox', 'H_ac'], to: 'C2', type: 'double', activeRange: [0.06, 0.84] },
            { from: ['O_epox', 'O_inner'], to: ['O_inner', 'C_ac'], type: 'double', activeRange: [0.08, 0.84] },
          ],
          orbitals: [
            { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
            { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
            { atomId: 'O_epox', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O_epox'], label: 'C1···O 距离' },
            { type: 'distance', atomIds: ['O_epox', 'O_inner'], label: 'O-O 过氧键' },
          ],
        },
        {
          t: 0.5,
          teaching: { title: '蝴蝶型过渡态 ‡', cue: '沿箭头跟踪过氧氧转移，同时观察正在断开的 O–O 键。', kind: 'transition' },
          stageName: '蝴蝶型一步协同过渡态 (Bartlett Butterfly TS‡)',
          description:
            '一步协同机理，无碳正离子中间体！C1=C2 π 电子进攻亲电端氧 σ*(O-O) 轨道，端氧孤对/成键电子同步反馈给双键另一碳形成三元环半键，同时脆弱的过氧键断裂、质子转移至羰基氧并将羧酸分子推离。',
          energy: 84,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.72, -0.5, 1.12],
            C2: [0.72, -0.5, 1.12],
            H1: [-1.3, -0.72, 1.98],
            H2: [1.3, -0.72, 1.98],

            O_epox: [0, 0.95, 1.12],
            O_inner: [-0.98, 2.75, 1.12],
            C_ac: [0.08, 3.62, 1.12],
            O_carb: [1.26, 3.22, 1.12],
            H_ac: [1.12, 2.22, 1.12],

            C_me: [-0.3, 5.05, 1.12],
            Hm1: [-1.36, 5.18, 1.12],
            Hm2: [0.14, 5.52, 1.98],
            Hm3: [0.14, 5.52, 0.26],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O_epox', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'C2', to: 'O_epox', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'O_epox', to: 'O_inner', order: 1, style: 'dashed', opacity: 0.45 },
            { from: 'O_inner', to: 'C_ac', order: 2, style: 'dashed', opacity: 0.85 },
            { from: 'C_ac', to: 'O_carb', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_epox', to: 'H_ac', order: 1, style: 'dashed', opacity: 0.45 },
            { from: 'O_carb', to: 'H_ac', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'C_ac', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm3', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'O_epox', type: 'double', activeRange: [0.06, 0.84] },
            { from: ['O_epox', 'H_ac'], to: 'C2', type: 'double', activeRange: [0.06, 0.84] },
            { from: ['O_epox', 'O_inner'], to: ['O_inner', 'C_ac'], type: 'double', activeRange: [0.08, 0.84] },
          ],
          orbitals: [
            { atomId: 'O_epox', type: 'sp3', axis: [0, -1, 0], invertPhase: false, scale: 1.0, opacity: 0.62 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O_epox'], label: 'C1···O 半键' },
            { type: 'distance', atomIds: ['C2', 'O_epox'], label: 'C2···O 半键' },
            { type: 'angle', atomIds: ['C1', 'O_epox', 'C2'], label: '环氧顶角' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '环氧化产物', cue: '找出跨接原双键两端的同一个氧，并数出新形成的三元环。' },
          stageName: '产物态：顺式环氧环己烷 + 乙酸 (CH₃COOH)',
          description:
            '一步完成顺式环氧化！亲电氧原子在环己烯同一侧（+Y）与 C1、C2 闭合成三元氧杂环丙烷环（环氧环己烷，环内角约 60°），原烯烃双键上的顺反立体构型 100% 保持，副产物乙酸在上方离去。',
          energy: 8,
          positions: {
            ...BACK_RING_POS,
            C1: [-0.74, -0.5, 1.12],
            C2: [0.74, -0.5, 1.12],
            H1: [-1.32, -0.88, 1.94],
            H2: [1.32, -0.88, 1.94],

            // 紧凑三元环氧环：C1-C2 = 1.48 Å, C-O = 1.44 Å => dy = sqrt(1.44^2 - 0.74^2) = 1.235 Å -> y = 0.735
            O_epox: [0, 0.74, 1.18],

            // 副产物乙酸在上方平稳离去
            O_inner: [-1.05, 3.25, 0.95],
            C_ac: [0.08, 3.72, 0.95],
            O_carb: [1.22, 3.02, 0.95],
            H_ac: [1.96, 3.62, 0.95],

            C_me: [0.22, 5.2, 0.95],
            Hm1: [-0.76, 5.65, 0.95],
            Hm2: [0.76, 5.52, 1.82],
            Hm3: [0.76, 5.52, 0.08],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            ...RING_SKELETON_BONDS,
            { from: 'C1', to: 'O_epox', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O_epox', order: 1, style: 'solid', opacity: 1 },

            { from: 'O_inner', to: 'C_ac', order: 2, style: 'solid', opacity: 1 },
            { from: 'C_ac', to: 'O_carb', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_carb', to: 'H_ac', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_ac', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hm3', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'O_epox', 'C2'], label: '环氧三元环角' },
            { type: 'distance', atomIds: ['C1', 'O_epox'], label: 'C1-O 键长' },
            { type: 'distance', atomIds: ['C2', 'O_epox'], label: 'C2-O 键长' },
          ],
        },
      ],
    },
  ],
};
