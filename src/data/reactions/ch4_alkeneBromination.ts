import { ReactionData } from '../../types/reaction';

/**
 * 第4章 4.4节：烯烃与卤素加成 — 环己烯加溴的反式加成（王积涛教材第 80-81 页）
 * 严格遵循立体化学与防穿模绕行路径：
 * - Br1-Br2 从环己烯双键正上方 (+Y) 垂直靠近并诱导极化
 * - 形成 +Y 侧三元环状溴鎓离子中间体 (C1-Br1-C2)，离去的 Br2⁻ 沿碳环右侧外围圆弧绕行 (x = +3.6, y = 0)
 * - Br2⁻ 从下方 (-Y) 背面进攻 C2 使溴鎓环反式开环，得到反-1,2-二溴环己烷（双直立 a,a-反式加成初始构象）
 */

const CYCLOHEXENE_RING_BONDS = [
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

// 环己烯后半环 C3~C6 半椅式骨架基底坐标
const BACK_RING_POS: Record<string, [number, number, number]> = {
  C3: [1.48, -0.08, -0.15],
  C4: [0.76, 0.34, -1.36],
  C5: [-0.76, -0.34, -1.36],
  C6: [-1.48, 0.08, -0.15],
  H3a: [2.15, -0.92, -0.02],
  H3b: [2.12, 0.78, -0.32],
  H4a: [0.82, 1.42, -1.48],
  H4b: [1.22, -0.12, -2.25],
  H5a: [-0.82, -1.42, -1.48],
  H5b: [-1.22, 0.12, -2.25],
  H6a: [-2.15, 0.92, -0.02],
  H6b: [-2.12, -0.78, -0.32],
};

export const ch4AlkeneBromination: ReactionData = {
  id: 'ch4-alkene-halogenation',
  chapter: 4,
  textbookSection: '第4章 4.4节',
  title: '烯烃加溴（环己烯溴鎓离子反式加成）',
  equation: '环己烯 + Br₂ → 反-1,2-二溴环己烷',
  equationNote: '环己烯 + 溴单质 ──▶ 环状溴鎓正离子 ──▶ 反-1,2-二溴环己烷（反式加成）',
  mechanismType: '亲电加成',
  basicTeaching: {
    title: '烯烃与溴的亲电加成（双键变单键 · 溴水褪色）',
    ruleSummary:
      '核心规律：「双键拆开一根键，两端各挂一原子」—— 碳碳双键中较活泼的一根键断开，红棕色 Br₂ 拆成两个 Br 原子分别从上下相反方向连到两个双键碳上，生成无色二溴代物（使溴水/溴的四氯化碳溶液褪色）。',
    bondHints:
      '断键：断裂 C=C 双键中的 1 根键（π 键）与 Br—Br 单键 ｜ 成键：两个双键碳各自形成 1 根新的 C—Br 单键（只进不出是加成）',
    simplifiedSteps: [
      '第 1 步（溴分子靠近双键）：红棕色的 Br₂ 分子从上方靠近富电子的碳碳双键（C=C）。',
      '第 2 步（双键打开抓溴）：C=C 双键断开其中较弱的一根键，抓住上方的 Br₁ 原子，同时 Br₁—Br₂ 键断开。',
      '第 3 步（桥环过渡保护）：上方的 Br₁ 暂时同时拉住两个碳原子形成三元小环，挡住上表面。',
      '第 4 步（第二个溴绕到背面）：断开形成的 Br₂⁻ 离子沿分子外侧绕行到碳环下表面。',
      '第 5 步（背面成键开环）：Br₂⁻ 从下方连接右侧碳原子，上方小环顺势打开连稳左侧碳原子。',
      '第 6 步（反式加成完成）：两个溴原子一上一下连接在相邻碳原子上，C=C 双键彻底变为 C—C 单键！',
    ],
  },
  atoms: [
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
    { id: 'Br1', element: 'Br', label: 'Br₁ (δ⁺)' },
    { id: 'Br2', element: 'Br', label: 'Br₂ (δ⁻)' },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '溴分子靠近', cue: '定位环己烯双键，观察 Br₂ 从双键的一面接近。' },
      stageName: '反应物靠近（Br₂ 诱导极化）',
      description:
        '非极性的 Br₂ 分子从环己烯双键正上方（+Y）垂直接近富电子 π 云，在 π 电子排斥作用下发生诱导极化：靠近双键的 Br₁ 带部分正电荷（δ⁺），远离双键的 Br₂ 带部分负电荷（δ⁻）。',
      energy: 20,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.67, 0, 1.12],
        C2: [0.67, 0, 1.12],
        H1: [-1.24, 0, 2.04],
        H2: [1.24, 0, 2.04],
        Br1: [0, 2.15, 1.12],
        Br2: [0, 4.43, 1.12],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'Br1', to: 'Br2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0 },
        { from: 'C2', to: 'Br1', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Br1', type: 'double', activeRange: [0.03, 0.33] },
        { from: 'Br1', to: 'C1', type: 'double', activeRange: [0.06, 0.33] },
        { from: ['Br1', 'Br2'], to: 'Br2', type: 'double', activeRange: [0.06, 0.33] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.58 },
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C2'], label: 'C1=C2 双键' },
        { type: 'distance', atomIds: ['Br1', 'Br2'], label: 'Br₁-Br₂ 键长' },
      ],
    },
    {
      t: 0.18,
      teaching: { title: '溴键异裂 ‡', cue: '跟随电子箭头，比较正在拉长的 Br–Br 键与出现的 C···Br 接触。', kind: 'transition' },
      stageName: '第一过渡态 TS1（亲电进攻与 Br-Br 异裂）',
      description:
        'C1=C2 π 电子进攻亲电性的 Br₁，同时 Br₁ 的 4p 孤对电子反馈给双键碳形成桥式配位，Br₁-Br₂ 共价键发生异裂。',
      energy: 84,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.71, -0.02, 1.12],
        C2: [0.71, -0.02, 1.12],
        H1: [-1.28, -0.18, 2.02],
        H2: [1.28, -0.18, 2.02],
        Br1: [0, 1.82, 1.12],
        Br2: [0.95, 4.15, 1.15],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'Br1', to: 'Br2', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'C2', to: 'Br1', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Br1', type: 'double', activeRange: [0.03, 0.33] },
        { from: 'Br1', to: 'C1', type: 'double', activeRange: [0.06, 0.33] },
        { from: ['Br1', 'Br2'], to: 'Br2', type: 'double', activeRange: [0.06, 0.33] },
      ],
      orbitals: [
        { atomId: 'Br1', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 1.0, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C1···Br₁ 半键' },
        { type: 'distance', atomIds: ['Br1', 'Br2'], label: 'Br₁···Br₂ 断裂' },
      ],
    },
    {
      t: 0.35,
      teaching: { title: '溴鎓桥', cue: '确认同一个溴跨在两个碳上，并找出双键的另一面。', kind: 'intermediate' },
      stageName: '环状溴鎓离子中间体 (Bromonium Ion)',
      description:
        '生成位于环平面上方（+Y 侧）的三元环状溴鎓正离子中间体！由于大体积 Br₁⁺ 严密屏蔽了碳环上表面（正面），且所有重原子均满足八隅体结构（比开链碳正离子更稳定），亲核试剂绝无法从同侧进攻！',
      energy: 46,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.75, -0.04, 1.12],
        C2: [0.75, -0.04, 1.12],
        H1: [-1.32, -0.34, 1.98],
        H2: [1.32, -0.34, 1.98],
        Br1: [0, 1.66, 1.12],
        Br2: [2.45, 2.85, 1.18],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0.35, -0.93, 0], invertPhase: true, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C1-Br₁⁺ 键长' },
        { type: 'distance', atomIds: ['C2', 'Br1'], label: 'C2-Br₁⁺ 键长' },
        { type: 'angle', atomIds: ['C1', 'Br1', 'C2'], label: '溴鎓环顶角' },
      ],
    },
    {
      t: 0.55,
      teaching: { title: '溴离子绕行', cue: '跟踪游离 Br⁻ 的方向，比较它和溴鎓桥处在环的哪两侧。' },
      stageName: 'Br₂⁻ 外侧迁移绕行（转向环下方背面）',
      description:
        '游离的溴负离子 Br₂⁻ 沿碳环外侧宽阔空间（x = +3.6 Å）绕向环平面下方（-Y），准备对三元溴鎓环发起类似 SN2 的背面亲核开环进攻。',
      energy: 50,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.75, -0.04, 1.12],
        C2: [0.75, -0.04, 1.12],
        H1: [-1.32, -0.34, 1.98],
        H2: [1.32, -0.34, 1.98],
        Br1: [0, 1.66, 1.12],
        Br2: [3.6, 0.0, 1.25],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'Br2', order: 1, style: 'dashed', opacity: 0.05 },
      ],
      arrows: [
        { from: 'Br2', to: 'C2', type: 'double', activeRange: [0.58, 0.92] },
        { from: ['C2', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.62, 0.92] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0.35, -0.93, 0], invertPhase: true, scale: 0.95, opacity: 0.55 },
        { atomId: 'Br2', type: 'sp3', axis: [-0.85, 0.2, 0], invertPhase: true, scale: 0.88, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'Br2'], label: 'C2···Br₂⁻ 距离' },
        { type: 'angle', atomIds: ['C1', 'Br1', 'C2'], label: '溴鎓环顶角' },
      ],
    },
    {
      t: 0.78,
      teaching: { title: '背面开环 ‡', cue: '观察 Br⁻ 进攻时，三元桥的哪根 C–Br 键正在打开。', kind: 'transition' },
      stageName: '背面开环过渡态 TS2（SN2 型反式进攻）',
      description:
        'Br₂⁻ 从 C2 下方背面进攻 C2-Br₁⁺ σ* 反键轨道（双电子弯箭头 Br₂⁻ → C2），同时 C2-Br₁ 键断裂并将成键电子对归还给上方的 Br₁（弯箭头 [C2, Br₁] → Br₁），C2 发生构型翻转。',
      energy: 78,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.76, 0.12, 1.12],
        C2: [0.76, -0.14, 1.12],
        H1: [-1.42, -0.32, 1.94],
        H2: [1.46, 0.12, 1.92],
        Br1: [-0.52, 1.88, 1.18],
        Br2: [1.28, -2.25, 1.24],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'Br1', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C2', to: 'Br2', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: 'Br2', to: 'C2', type: 'double', activeRange: [0.58, 0.92] },
        { from: ['C2', 'Br1'], to: 'Br1', type: 'double', activeRange: [0.62, 0.92] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0.22, -0.97, 0], invertPhase: true, scale: 1.1, opacity: 0.68 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'Br2'], label: 'C2···Br₂ 半键' },
        { type: 'distance', atomIds: ['C2', 'Br1'], label: 'C2···Br₁ 开环' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '反式二溴产物', cue: '从侧面看两个溴取代基，确认它们位于环平面的不同侧。' },
      stageName: '反式加成产物：反-1,2-二溴环己烷',
      description:
        '加成完成！Br₁ 位于 C1 上方（+Y），Br₂ 位于 C2 下方（-Y），C1 与 C2 均由 sp² 平面转变为 sp³ 四面体构型，100% 立体专一性地生成反-1,2-二溴环己烷（及其对映体，外消旋混合物）。',
      energy: 8,
      positions: {
        ...BACK_RING_POS,
        C1: [-0.77, 0.22, 1.12],
        C2: [0.77, -0.22, 1.12],
        H1: [-1.48, -0.22, 1.88],
        H2: [1.48, 0.22, 1.88],
        Br1: [-0.82, 2.15, 1.24],
        Br2: [0.82, -2.15, 1.24],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        ...CYCLOHEXENE_RING_BONDS,
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'Br2', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C1-Br₁ (上)' },
        { type: 'distance', atomIds: ['C2', 'Br2'], label: 'C2-Br₂ (下)' },
        { type: 'angle', atomIds: ['Br1', 'C1', 'C2'], label: '∠Br₁-C1-C2' },
      ],
    },
  ],
};
