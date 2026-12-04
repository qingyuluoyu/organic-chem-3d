import { ReactionData } from '../../types/reaction';

/**
 * 第6章 6.6节：苯的亲电取代反应 — 溴代与 σ-络合物机理（王积涛教材第 171-173 页）
 * C6H6 + Br2 --(FeBr3)--> C6H5Br + HBr
 *
 * 严格空间防穿环与电子结构细节：
 * - 平面苯环位于水平 XZ 平面（半径 R = 1.40 Å，反应碳 C1 位于最右侧 [+1.40, 0, 0]）
 * - [FeBr4]⁻ 从上方 (+Y) 经右侧宽阔环外走廊 (x > +3.45 Å) 绕行至右下方 (-Y) 夺取质子 H1，绝不穿过苯环
 * - σ-络合物 (Wheland 中间体) 中 C1 呈 109.5° sp3 四面体，其余五碳 C2~C6 渲染平行离域 2p 轨道
 */

const OTHER_RING_CH_BONDS = [
  { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C4', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'C5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'C6', order: 2 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'C1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C6', to: 'H6', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Fe1', to: 'Br3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Fe1', to: 'Br4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'Fe1', to: 'Br5', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const RING_C2_C6_POS: Record<string, [number, number, number]> = {
  C2: [0.7, 0, 1.212],
  C3: [-0.7, 0, 1.212],
  C4: [-1.4, 0, 0],
  C5: [-0.7, 0, -1.212],
  C6: [0.7, 0, -1.212],
  H2: [1.24, 0, 2.15],
  H3: [-1.24, 0, 2.15],
  H4: [-2.48, 0, 0],
  H5: [-1.24, 0, -2.15],
  H6: [1.24, 0, -2.15],
};

function feBr3Cluster(
  fePos: [number, number, number],
  dirAwayX: number,
  dirAwayY: number
): Record<string, [number, number, number]> {
  const len = Math.hypot(dirAwayX, dirAwayY) || 1;
  const ux = dirAwayX / len;
  const uy = dirAwayY / len;
  const px = -uy;
  const py = ux;
  const d = 1.15;
  const r = 1.85;
  return {
    Fe1: fePos,
    Br3: [fePos[0] + ux * 2.15, fePos[1] + uy * 2.15, fePos[2]],
    Br4: [fePos[0] + ux * d + px * 0.65, fePos[1] + uy * d + py * 0.65, fePos[2] + r],
    Br5: [fePos[0] + ux * d + px * 0.65, fePos[1] + uy * d + py * 0.65, fePos[2] - r],
  };
}

export const ch6BenzeneBromination: ReactionData = {
  id: 'ch6-eas-benzene',
  chapter: 6,
  textbookSection: '第6章 6.6节',
  title: '苯的亲电取代反应（溴代与 σ-络合物机理）',
  equation: 'C₆H₆ + Br₂ --(FeBr₃)--> C₆H₅Br + HBr',
  equationNote: '苯 + 溴单质 ──▶ σ-络合物中间体 ──▶ 溴苯（恢复芳香性） + 溴化氢',
  mechanismType: '芳香亲电取代',
  basicTeaching: {
    title: '苯的催化溴代反应（易取代、难加成、保苯环）',
    ruleSummary:
      '核心规律：「液溴铁粉作催化，苯环换氢保稳定」—— 苯环的大 π 共轭体系非常稳定（不是普通单双键交替），因此不与溴水加成，而是在 FeBr₃ 催化下与液溴发生取代：1 个 Br 换下苯环上的 1 个 H 生成溴苯和 HBr。',
    bondHints:
      '断键：断裂苯环上 1 根 C—H 键与液溴 Br—Br 键 ｜ 成键：形成苯环 C—Br 键与无机副产物 H—Br，完整保留苯环结构',
    simplifiedSteps: [
      '第 1 步（催化剂活化液溴）：加入催化剂 FeBr₃ 后，液溴 Br₂ 被极化活化，靠近稳定的平面正六边形苯环。',
      '第 2 步（溴原子连上苯环碳）：活化的 Br₁ 进攻苯环右侧碳原子 C1，暂时打破苯环平面。',
      '第 3 步（四面体过渡中间体）：右侧碳原子 C1 同时连着原有的 H₁ 和新上来的 Br₁，催化剂离子绕到下方准备接走 H₁。',
      '第 4 步（脱去氢离子恢复苯环）：苯环强烈倾向恢复稳定的平面共轭结构，C1—H₁ 键断裂脱去 H⁺ 并与 Br⁻ 结合。',
      '第 5 步（生成溴苯与 HBr）：苯环重新恢复完整平面结构，生成无色油状液体溴苯（C₆H₅Br）与白雾状气体 HBr！',
    ],
  },
  cameraDistance: 10.0,
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2' },
    { id: 'C3', element: 'C' },
    { id: 'C4', element: 'C', label: 'C4' },
    { id: 'C5', element: 'C' },
    { id: 'C6', element: 'C', label: 'C6' },
    { id: 'H1', element: 'H', label: 'H₁' },
    { id: 'H2', element: 'H' },
    { id: 'H3', element: 'H' },
    { id: 'H4', element: 'H' },
    { id: 'H5', element: 'H' },
    { id: 'H6', element: 'H' },

    { id: 'Br1', element: 'Br', label: 'Br₁ (δ⁺)' },
    { id: 'Br2', element: 'Br', label: 'Br₂ (δ⁻)' },
    { id: 'Fe1', element: 'Fe', label: 'Fe' },
    { id: 'Br3', element: 'Br' },
    { id: 'Br4', element: 'Br' },
    { id: 'Br5', element: 'Br' },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '活化溴分子', cue: '定位 FeBr₃ 接近 Br₂ 的一端，并辨认朝向苯环的另一端。' },
      stageName: '反应物靠近：Lewis 酸 FeBr₃ 极化活化 Br₂',
      description:
        '由于苯环具有 150 kJ/mol 的高芳香共振能，单靠 Br₂ 无法与苯直接加成或取代。加入缺电子催化剂 FeBr₃ 后，Fe 与 Br₂ 配位形成强极化络合物 Br₁(δ⁺)-Br₂(δ⁻)-FeBr₃，产生强亲电物种进攻苯环上方 π 电子云。',
      energy: 42,
      positions: {
        ...RING_C2_C6_POS,
        C1: [1.4, 0, 0],
        H1: [2.48, 0, 0],

        Br1: [1.15, 2.05, 0.35],
        Br2: [2.45, 3.35, 0.2],
        ...feBr3Cluster([3.95, 4.35, 0], 0.8, 0.6),
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'Br1', to: 'Br2', order: 1, style: 'solid', opacity: 1 },
        { from: 'Br2', to: 'Fe1', order: 1, style: 'dashed', opacity: 0.78 },
        ...OTHER_RING_CH_BONDS,
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Br1', type: 'double', activeRange: [0.04, 0.5] },
        { from: ['Br1', 'Br2'], to: 'Br2', type: 'double', activeRange: [0.06, 0.5] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.52 },
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.52 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C1···Br₁ 距离' },
        { type: 'distance', atomIds: ['Br1', 'Br2'], label: '极化 Br-Br' },
      ],
    },
    {
      t: 0.3,
      teaching: { title: '建立 C–Br 键 ‡', cue: '观察苯环上的一个碳开始与溴成键，比较其几何与相邻碳。', kind: 'transition' },
      stageName: '慢步亲电进攻过渡态 TS1（决速步 · 芳香性破坏）',
      description:
        '加成—消除机理的第一步（决速步）：苯环 [C1, C2] π 电子进攻亲电的 Br₁，同时 Br₁-Br₂ 键异裂生成 [FeBr₄]⁻ 并向苯环右侧外围移开。由于破坏了闭合 6π 芳香体系，此步活化能最高（E = 86）。',
      energy: 86,
      positions: {
        ...RING_C2_C6_POS,
        C1: [1.43, 0, 0],
        H1: [2.32, -0.45, 0],

        Br1: [1.75, 1.72, 0.12],
        Br2: [3.55, 2.15, 0],
        ...feBr3Cluster([5.15, 2.65, 0], 0.95, 0.3),
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Br1', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'Br1', to: 'Br2', order: 1, style: 'dashed', opacity: 0.42 },
        { from: 'Br2', to: 'Fe1', order: 1, style: 'solid', opacity: 0.9 },
        ...OTHER_RING_CH_BONDS,
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Br1', type: 'double', activeRange: [0.04, 0.5] },
        { from: ['Br1', 'Br2'], to: 'Br2', type: 'double', activeRange: [0.06, 0.5] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
        { atomId: 'C6', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C1···Br₁ 半键' },
        { type: 'angle', atomIds: ['Br1', 'C1', 'H1'], label: '∠Br₁-C1-H₁' },
      ],
    },
    {
      t: 0.55,
      teaching: { title: 'σ-络合物', cue: '确认被取代的环碳同时连着 H 和 Br，再观察它偏离环面的方向。', kind: 'intermediate' },
      stageName: 'σ-络合物中间体 (Wheland Intermediate · 正电荷离域)',
      description:
        '形成关键的环己二烯基正离子（σ-络合物 / Arenium Ion）！进攻点 C1 变为 sp³ 四面体（Br₁ 向上翘起 +Y、原 H₁ 向下弯折 -Y，张角 109.5°），打断环状共轭；其余五碳 C2~C6 的 2p 轨道组成 4π 五中心离域体系（正电荷集中于邻/对位 C2, C4, C6）。同时 [FeBr₄]⁻ 沿苯环右侧外部绕行至环下方准备夺质子！',
      energy: 54,
      positions: {
        ...RING_C2_C6_POS,
        C1: [1.46, 0, 0],
        // C1 标准 109.5° 四面体：H1 朝右下 [-Y]，Br1 朝右上 [+Y]
        H1: [2.09, -0.89, 0],
        Br1: [2.56, 1.48, 0],

        // [FeBr4]- 经环右侧外围 (x > +3.55 Å) 安全绕行至右下方，绝不穿过苯环
        Br2: [3.55, -1.45, 0],
        ...feBr3Cluster([5.25, -1.85, 0], 0.96, -0.25),
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'Br2', to: 'Fe1', order: 1, style: 'solid', opacity: 1 },
        ...OTHER_RING_CH_BONDS,
      ],
      arrows: [
        { from: 'Br2', to: 'H1', type: 'double', activeRange: [0.6, 0.94] },
        { from: ['C1', 'H1'], to: ['C1', 'C2'], type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.15, opacity: 0.75 },
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.15, opacity: 0.75 },
        { atomId: 'C5', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C6', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.15, opacity: 0.75 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['Br1', 'C1', 'H1'], label: 'C1(sp³) ∠Br-C-H' },
        { type: 'distance', atomIds: ['H1', 'Br2'], label: 'H₁···Br₂⁻ 距离' },
      ],
    },
    {
      t: 0.8,
      teaching: { title: '脱质子 ‡', cue: '沿电子箭头跟踪同一环碳上的 H 离开，以及电子回到环的位置。', kind: 'transition' },
      stageName: '快步脱质子过渡态 TS2（消除 H⁺ 恢复芳香性）',
      description:
        '为什么苯发生亲电取代而不是像烯烃那样加成 Br⁻？因为若加成 Br⁻ 将永久丧失芳香稳定能，而由 [FeBr₄]⁻ 从下方夺取质子 H₁（弯箭头 Br₂ → H₁）并使 C1-H₁ 电子对回流成大 π 键（弯箭头 [C1, H₁] → [C1, C2]），能瞬间恢复高稳定的 6π 芳香体系，活化能极低！',
      energy: 64,
      positions: {
        ...RING_C2_C6_POS,
        C1: [1.43, 0, 0],
        H1: [2.25, -1.35, 0],
        Br1: [2.98, 0.68, 0],

        Br2: [2.95, -2.28, 0],
        ...feBr3Cluster([4.85, -2.55, 0], 0.96, -0.25),
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C1', to: 'H1', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'H1', to: 'Br2', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'Br2', to: 'Fe1', order: 1, style: 'dashed', opacity: 0.48 },
        ...OTHER_RING_CH_BONDS,
      ],
      arrows: [
        { from: 'Br2', to: 'H1', type: 'double', activeRange: [0.6, 0.94] },
        { from: ['C1', 'H1'], to: ['C1', 'C2'], type: 'double', activeRange: [0.62, 0.94] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['H1', 'Br2'], label: 'H₁···Br₂ 成键' },
        { type: 'distance', atomIds: ['C1', 'H1'], label: 'C1···H₁ 断键' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '恢复芳香性', cue: '确认环面恢复近似平面，比较反应前后该位置的 H 和 Br。' },
      stageName: '芳香性恢复产物：平面溴苯 + HBr + FeBr₃',
      description:
        '脱质子完成！C1 重新恢复 sp² 平面构型（C1-Br₁ 共处于苯环水平面内），闭合 6π 芳香共轭体系完全重建，释放出气体副产物 HBr，Lewis 酸催化剂 FeBr₃ 再生进入下一轮催化循环。',
      energy: 14,
      positions: {
        ...RING_C2_C6_POS,
        C1: [1.4, 0, 0],
        Br1: [3.28, 0, 0],

        H1: [2.15, -2.55, 0],
        Br2: [3.48, -3.02, 0],
        ...feBr3Cluster([5.35, -2.85, 0], 0.98, -0.15),
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Br1', order: 1, style: 'solid', opacity: 1 },
        { from: 'H1', to: 'Br2', order: 1, style: 'solid', opacity: 1 },
        ...OTHER_RING_CH_BONDS,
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
        { type: 'distance', atomIds: ['C1', 'Br1'], label: 'C(sp²)-Br 键长' },
        { type: 'angle', atomIds: ['C2', 'C1', 'Br1'], label: '平面 ∠C2-C1-Br' },
        { type: 'distance', atomIds: ['H1', 'Br2'], label: 'H-Br 键长' },
      ],
    },
  ],
};
