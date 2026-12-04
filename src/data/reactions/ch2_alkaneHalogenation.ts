import { Keyframe, ReactionData } from '../../types/reaction';

/**
 * 第2章 2.6节：丙烷的自由基卤代与选择性（氯代 vs 溴代 · Hammond 假说对照）
 * 中心仲碳 C2 置于原点 [0,0,0]：
 * - 初始 sp3 四面体 (∠H-C-H = 109.5°, ∠C-C2-H = 109.5°)
 * - 夺氢生成仲丙基自由基 CH3C·HCH3，展平为 sp2 平面三角形 (120.0°) 并呈现垂直 2p 单电子轨道
 * - 随后与卤素成键恢复 sp3 四面体构型
 */
function buildHalogenationKeyframes(mode: 'Cl' | 'Br'): Keyframe[] {
  const isBr = mode === 'Br';
  const X1 = isBr ? 'Br1' : 'Cl1';
  const X2 = isBr ? 'Br2' : 'Cl2';
  const xBondHalf = isBr ? 1.14 : 0.99; // Br-Br ~2.28Å, Cl-Cl ~1.99Å
  const hxBond = isBr ? 1.41 : 1.28;
  const cxBond = isBr ? 1.94 : 1.78;

  // 丙烷甲基氢辅助生成函数
  const methylHydrogens = (
    cx: number,
    cy: number,
    cz: number,
    side: -1 | 1
  ): Record<string, [number, number, number]> => {
    const prefix = side === -1 ? 'H1' : 'H3';
    return {
      [`${prefix}a`]: [cx + side * 0.65, cy - 0.85, cz],
      [`${prefix}b`]: [cx + side * 0.72, cy + 0.35, cz - 0.74],
      [`${prefix}c`]: [cx - side * 0.22, cy + 0.25, cz + 0.95],
    };
  };

  // sp3 基底坐标（伞面向下折 19.47°，使与上方 [0, 1.09, 0] 的夹角精确为 109.5°）
  const sp3Base = {
    C2: [0, 0, 0] as [number, number, number],
    H2b: [0, -0.363, 1.028] as [number, number, number],
    C1: [-1.25, -0.51, -0.72] as [number, number, number],
    C3: [1.25, -0.51, -0.72] as [number, number, number],
    ...methylHydrogens(-1.25, -0.51, -0.72, -1),
    ...methylHydrogens(1.25, -0.51, -0.72, 1),
  };

  // sp2 平面三角形自由基基底坐标（C1, C3, H2b 完全共处于 y=0 的 XZ 平面，两两夹角精确 120.0°）
  const sp2Planar = {
    C2: [0, 0, 0] as [number, number, number],
    H2b: [0, 0, 1.09] as [number, number, number],
    C1: [-1.325, 0, -0.765] as [number, number, number],
    C3: [1.325, 0, -0.765] as [number, number, number],
    ...methylHydrogens(-1.325, 0, -0.765, -1),
    ...methylHydrogens(1.325, 0, -0.765, 1),
  };

  // TS1 几何：遵循 Hammond 假说！
  // 氯代（放热步）为早过渡态（接近 sp3 反应物）；溴代（吸热步）为晚过渡态（高度接近 sp2 自由基）
  const ts1Factor = isBr ? 0.82 : 0.26;
  const lerp3 = (
    a: [number, number, number],
    b: [number, number, number],
    k: number
  ): [number, number, number] => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];

  const ts1C1 = lerp3(sp3Base.C1, sp2Planar.C1, ts1Factor);
  const ts1C3 = lerp3(sp3Base.C3, sp2Planar.C3, ts1Factor);
  const ts1H2b = lerp3(sp3Base.H2b, sp2Planar.H2b, ts1Factor);
  const ts1H2aY = isBr ? 1.62 : 1.22;
  const ts1X1Y = isBr ? 3.12 : 2.92;

  const basePropaneBonds = [
    { from: 'C2', to: 'C1', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C2', to: 'H2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C1', to: 'H1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C1', to: 'H1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C1', to: 'H1c', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C3', to: 'H3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C3', to: 'H3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
    { from: 'C3', to: 'H3c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  ];

  const allArrows = [
    // 链引发：[X1, X2] 键中点发出两条反向鱼钩箭头指向 X1 和 X2
    { from: [X1, X2] as [string, string], to: X1, type: 'fishhook' as const, activeRange: [0.02, 0.22] as [number, number] },
    { from: [X1, X2] as [string, string], to: X2, type: 'fishhook' as const, activeRange: [0.02, 0.22] as [number, number] },
    // 链传递（夺氢）：X1 指向 [C2, H2a] 键中点，[C2, H2a] 键中点发出两条鱼钩箭头指向 H2a 和 C2
    { from: X1, to: ['C2', 'H2a'] as [string, string], type: 'fishhook' as const, activeRange: [0.24, 0.56] as [number, number] },
    { from: ['C2', 'H2a'] as [string, string], to: 'H2a', type: 'fishhook' as const, activeRange: [0.24, 0.56] as [number, number] },
    { from: ['C2', 'H2a'] as [string, string], to: 'C2', type: 'fishhook' as const, activeRange: [0.24, 0.56] as [number, number] },
    // 自由基捕获成键恢复 sp3
    { from: 'C2', to: ['C2', X2] as [string, string], type: 'fishhook' as const, activeRange: [0.7, 0.95] as [number, number] },
    { from: X2, to: ['C2', X2] as [string, string], type: 'fishhook' as const, activeRange: [0.7, 0.95] as [number, number] },
  ];

  return [
    {
      t: 0,
      teaching: { title: '卤素均裂', cue: '打开电子箭头，找出由卤素键指向两端的两条鱼钩箭头。' },
      stageName: `链引发起始：${isBr ? 'Br₂' : 'Cl₂'} 光化学均裂 (hν)`,
      description: isBr
        ? '在光照或加热（146℃）下，Br-Br 共价键发生均裂（两条反向单电子鱼钩箭头从键中点分别指向两个 Br 原子），产生溴自由基 Br·。此时丙烷 C2 为标准 sp³ 正四面体构型（H-C-H 键角 109.5°）。'
        : '在紫外光照（hν, 25℃）下，Cl-Cl 共价键吸收光能发生均裂（两条反向鱼钩半箭头分别指向两个 Cl 原子），生成高活性的氯自由基 Cl·。丙烷 C2 处于 sp³ 正四面体构型（H-C-H 键角 109.5°）。',
      energy: 18,
      positions: {
        ...sp3Base,
        H2a: [0, 1.09, 0],
        [X1]: [-xBondHalf, 3.35, 0],
        [X2]: [xBondHalf, 3.35, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: 'C2', to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: X1, to: X2, order: 1, style: 'solid', opacity: 1 },
        { from: X1, to: 'H2a', order: 1, style: 'dashed', opacity: 0 },
        { from: 'C2', to: X2, order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: allArrows,
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.5 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['H2a', 'C2', 'H2b'], label: 'H-C-H 键角' },
        { type: 'distance', atomIds: [X1, X2], label: `${isBr ? 'Br-Br' : 'Cl-Cl'} 键长` },
      ],
    },
    {
      t: 0.2,
      teaching: { title: '自由基接近', cue: '找出向丙烷中央碳移动的卤素自由基，以及它将夺取的仲氢。' },
      stageName: `自由基生成：${isBr ? 'Br·' : 'Cl·'} 接近仲氢 C2-H`,
      description: isBr
        ? '均裂完成产生游离卤素自由基 Br·。由于 Br· 反应活性较低，夺取氢原子是一个显著吸热的过程，因此对 C-H 键解离能差异极为敏感（仲 C-H 键能 410 kJ/mol 低于伯 C-H 键能 423 kJ/mol）。'
        : '均裂完成产生高活性氯自由基 Cl·，迅速接近丙烷 2 号碳上的仲氢原子准备发生链传递夺氢反应。由于 H-Cl 键能高达 431 kJ/mol，Cl· 夺氢为放热过程。',
      energy: isBr ? 32 : 38,
      positions: {
        ...sp3Base,
        H2a: [0, 1.09, 0],
        [X1]: [-0.15, 2.85, 0],
        [X2]: [2.35, 3.45, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: 'C2', to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: X1, to: X2, order: 1, style: 'dashed', opacity: 0 },
        { from: X1, to: 'H2a', order: 1, style: 'dashed', opacity: 0.15 },
        { from: 'C2', to: X2, order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: allArrows,
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.52 },
        { atomId: X1, type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.88, opacity: 0.58 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['H2a', 'C2', 'H2b'], label: 'H-C-H 键角' },
        { type: 'distance', atomIds: ['C2', 'H2a'], label: 'C2-H 键长' },
      ],
    },
    {
      t: isBr ? 0.44 : 0.36,
      teaching: { title: '夺氢过渡态 ‡', cue: '记录当前 C–H 和 H···X 的模型读数，切换氯代和溴代后对照。', kind: 'transition' },
      stageName: isBr
        ? '决速步晚过渡态 TS1（Hammond 假说 · 高选择性）'
        : '决速步早过渡态 TS1（低活化能 · 低选择性）',
      description: isBr
        ? '遵循 Hammond 假说：Br· 夺氢强吸热，活化能很高（Ea ≈ 75 kJ/mol），属于「晚过渡态」！此时 C2-H 键已大幅拉长断裂（1.62 Å），C2 高度接近 sp² 平面自由基构型，伯/仲自由基的稳定性差距在过渡态中充分体现，故 1°:2° 氢相对活性高达 1 : 82！'
        : '遵循 Hammond 假说：Cl· 夺氢放热，活化能极低（Ea ≈ 4 kJ/mol），属于「早过渡态」！此时 C2-H 键仅轻微伸长（1.22 Å），结构仍接近 sp³ 反应物，自由基稳定性差异尚未充分展现，故选择性很低（1°:2° = 1 : 3.7）。',
      energy: isBr ? 92 : 50,
      positions: {
        C2: [0, 0, 0],
        C1: ts1C1,
        C3: ts1C3,
        H2b: ts1H2b,
        ...methylHydrogens(ts1C1[0], ts1C1[1], ts1C1[2], -1),
        ...methylHydrogens(ts1C3[0], ts1C3[1], ts1C3[2], 1),
        H2a: [0, ts1H2aY, 0],
        [X1]: [-0.05, ts1X1Y, 0],
        [X2]: [2.45, 3.2, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: 'C2', to: 'H2a', order: 1, style: 'dashed', opacity: isBr ? 0.38 : 0.72 },
        { from: X1, to: 'H2a', order: 1, style: 'dashed', opacity: isBr ? 0.75 : 0.42 },
        { from: 'C2', to: X2, order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: allArrows,
      orbitals: [
        {
          atomId: 'C2',
          type: isBr ? 'p' : 'sp3',
          axis: [0, 1, 0],
          invertPhase: false,
          scale: isBr ? 1.12 : 0.96,
          opacity: 0.68,
        },
      ],
      measurements: [
        { type: 'angle', atomIds: ['H2a', 'C2', 'H2b'], label: 'H-C-H 键角' },
        { type: 'angle', atomIds: ['C1', 'C2', 'H2b'], label: 'C1-C2-H 键角' },
        { type: 'distance', atomIds: ['C2', 'H2a'], label: 'C2···H 半键' },
      ],
    },
    {
      t: 0.64,
      teaching: { title: '仲丙基自由基', cue: '找出失去氢的中心碳，旋转模型观察它附近的三个键。', kind: 'intermediate' },
      stageName: '仲丙基自由基中间体 (CH₃C·HCH₃, sp² 平面 120°)',
      description:
        'H-X 分子离去，中心碳 C2 重杂化为标准 sp² 平面三角形构型（键角 120.0°）！未成对单电子占据垂直于分子平面的 2p 轨道（上下对称双瓣），受两侧甲基共 6 个 C-H 键超共轭稳定。',
      energy: isBr ? 74 : 26,
      positions: {
        ...sp2Planar,
        H2a: [-2.15, 2.55, 0],
        [X1]: [-2.15 - hxBond, 2.55, 0],
        [X2]: [0.35, 2.85, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: 'C2', to: 'H2a', order: 1, style: 'dashed', opacity: 0 },
        { from: X1, to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: X2, order: 1, style: 'dashed', opacity: 0.18 },
      ],
      arrows: allArrows,
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.25, opacity: 0.82 },
        { atomId: X2, type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 0.9, opacity: 0.58 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['C1', 'C2', 'H2b'], label: 'sp² 平面键角' },
        { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '∠C1-C2-C3' },
        { type: 'distance', atomIds: ['C2', X2], label: `C2· ··· ${isBr ? 'Br' : 'Cl'}` },
      ],
    },
    {
      t: 0.82,
      teaching: { title: '转移卤素 ‡', cue: '跟随鱼钩箭头比较正在形成的 C–X 键和 X–X 键。', kind: 'transition' },
      stageName: '第二过渡态 TS2（自由基卤化 · 构型金字塔化）',
      description:
        '仲丙基自由基的 2p 单电子与卤素单电子配对成键，此步强放热、能垒极低。中心碳 C2 开始从 sp² 平面向下折叠，重新向 sp³ 四面体构型转变。',
      energy: isBr ? 80 : 34,
      positions: {
        C2: [0, 0, 0],
        C1: lerp3(sp2Planar.C1, sp3Base.C1, 0.65),
        C3: lerp3(sp2Planar.C3, sp3Base.C3, 0.65),
        H2b: lerp3(sp2Planar.H2b, sp3Base.H2b, 0.65),
        ...methylHydrogens(-1.27, -0.33, -0.74, -1),
        ...methylHydrogens(1.27, -0.33, -0.74, 1),
        H2a: [-2.55, 2.75, 0],
        [X1]: [-2.55 - hxBond, 2.75, 0],
        [X2]: [0.08, 2.22, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: X1, to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: X2, order: 1, style: 'dashed', opacity: 0.72 },
      ],
      arrows: allArrows,
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 1.02, opacity: 0.62 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['C1', 'C2', 'H2b'], label: 'C1-C2-H 键角' },
        { type: 'angle', atomIds: [X2, 'C2', 'H2b'], label: `${isBr ? 'Br' : 'Cl'}-C2-H 键角` },
        { type: 'distance', atomIds: ['C2', X2], label: `C2···${isBr ? 'Br' : 'Cl'} 成键` },
      ],
    },
    {
      t: 1,
      teaching: { title: '卤代产物', cue: '确认卤素连在丙烷中央碳，并在另一侧找出再生的卤素自由基。' },
      stageName: isBr
        ? '主产物：2-溴丙烷（产率 97%，高区域选择性）'
        : '产物：2-氯丙烷（55%）与 1-氯丙烷（45%）混合物',
      description: isBr
        ? 'C2 完全恢复 sp³ 正四面体构型（键角 109.5°）。由于溴代决速步晚过渡态的高选择性（2°:1° = 82:1，统计因子 2:6 后比例 164:6 ≈ 97% : 3%），几乎专一性地得到 2-溴丙烷，合成价值极高！'
        : 'C2 恢复 sp³ 正四面体构型（键角 109.5°）。尽管 2° 氢比 1° 氢活泼 3.7 倍，但丙烷有 6 个伯氢和 2 个仲氢（6×1 : 2×3.7 = 6.0 : 7.4 ≈ 45% : 55%），产物为接近等量的氯代异构体混合物。',
      energy: isBr ? 14 : 8,
      positions: {
        ...sp3Base,
        H2a: [-2.8, 2.85, 0],
        [X1]: [-2.8 - hxBond, 2.85, 0],
        [X2]: [0, cxBond, 0],
      },
      bonds: [
        ...basePropaneBonds,
        { from: X1, to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: X2, order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: allArrows,
      orbitals: [
        { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.48 },
      ],
      measurements: [
        { type: 'angle', atomIds: [X2, 'C2', 'H2b'], label: `${isBr ? 'Br' : 'Cl'}-C2-H 键角` },
        { type: 'angle', atomIds: ['C1', 'C2', 'H2b'], label: 'C1-C2-H 键角' },
        { type: 'distance', atomIds: ['C2', X2], label: `C2-${isBr ? 'Br' : 'Cl'} 键长` },
      ],
    },
  ];
}

export const ch2AlkaneHalogenation: ReactionData = {
  id: 'ch2-radical-halogenation',
  chapter: 2,
  textbookSection: '第2章 2.6节',
  title: '丙烷的自由基卤代与选择性',
  equation: 'CH3CH2CH3 + X2 --(hv)--> CH3CHXCH3 + CH3CH2CH2X + HX',
  equationNote: '丙烷 + 卤素单质 ──▶ 2-卤代丙烷（仲卤代烷） + 1-卤代丙烷（伯卤代烷） + 卤化氢',
  mechanismType: '自由基反应',
  basicTeaching: {
    title: '烷烃的光照自由基取代（卤素一换一）',
    ruleSummary:
      '核心规律：「光照卤代一换一，有进有出是取代」—— 光照能量先把卤素分子（Cl₂/Br₂）均裂成活泼卤原子，从烷烃碳上夺走 1 个 H 组成 HX，另一个卤原子补位连到碳上生成卤代烷。',
    bondHints:
      '断键：断裂烷烃 C—H 单键与卤素 X—X 单键 ｜ 成键：形成新的 C—X 碳卤单键与无机副产物 H—X 键',
    simplifiedSteps: [
      '第 1 步（光照拆开卤素）：紫外光照（hν）提供能量，将卤素单质 X—X 共价键从中间均等断开，产生高活性的卤原子。',
      '第 2 步（卤原子靠近夺氢）：活泼的卤原子靠近烷烃分子，准备抓走碳原子上的一个氢原子。',
      '第 3 步（C—H 断键过渡）：烷烃的 C—H 键被拉长断开，氢原子向卤原子转移结合。',
      '第 4 步（生成 HX 与碳自由基）：先脱离出 1 分子卤化氢（HCl 或 HBr），烷烃碳原子暂时空出一个成键位点。',
      '第 5 步（新卤原子补位）：另一分子卤素提供第二个卤原子靠近空位碳原子配对连接。',
      '第 6 步（取代产物完成）：新的 C—X 单键形成，碳原子恢复正四面体结构，完成“一上一下”的取代反应！',
    ],
  },
  atoms: [
    { id: 'C1', element: 'C', label: 'C1 (1°)' },
    { id: 'C2', element: 'C', label: 'C2 (2°)' },
    { id: 'C3', element: 'C', label: 'C3 (1°)' },
    { id: 'H2a', element: 'H', label: 'H (2°)' },
    { id: 'H2b', element: 'H' },
    { id: 'H1a', element: 'H' },
    { id: 'H1b', element: 'H' },
    { id: 'H1c', element: 'H' },
    { id: 'H3a', element: 'H' },
    { id: 'H3b', element: 'H' },
    { id: 'H3c', element: 'H' },
    { id: 'Cl1', element: 'Cl', label: 'Cl·' },
    { id: 'Cl2', element: 'Cl', label: 'Cl' },
    { id: 'Br1', element: 'Br', label: 'Br·' },
    { id: 'Br2', element: 'Br', label: 'Br' },
  ],
  variants: [
    {
      id: 'chlorination',
      conditionLabel: '氯代（Cl₂, 25℃）— 活性高、早过渡态、选择性低（1°:2° = 1:3.7）',
      equation: 'CH₃CH₂CH₃ + Cl₂ --(hv, 25℃)--> CH₃CHClCH₃ (55%) + CH₃CH₂CH₂Cl (45%) + HCl',
      equationNote: '丙烷 + 氯气 ──▶ 2-氯丙烷（55%） + 1-氯丙烷（45%，低选择性混合物）',
      keyframes: buildHalogenationKeyframes('Cl'),
    },
    {
      id: 'bromination',
      conditionLabel: '溴代（Br₂, 146℃）— 活性低、晚过渡态、高选择性（1°:2° = 1:82）',
      equation: 'CH₃CH₂CH₃ + Br₂ --(hv, 146℃)--> CH₃CHBrCH₃ (97%) + CH₃CH₂CH₂Br (3%) + HBr',
      equationNote: '丙烷 + 溴单质 ──▶ 2-溴丙烷（97% 高选择性主产物） + 1-溴丙烷（3%）',
      keyframes: buildHalogenationKeyframes('Br'),
    },
  ],
};
