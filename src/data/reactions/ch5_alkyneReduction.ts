import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第5章 5.3节：炔烃的立体选择性还原 — 双条件 variants 对照（王积涛教材第 127-128 页）
 * CH3-C≡C-CH3 + [H] -> 顺-2-丁烯 (H2 / Lindlar) / 反-2-丁烯 (Na / 液 NH3)
 */

type Vec3 = [number, number, number];

function methylHydrogens(
  mPos: Vec3,
  parentPos: Vec3,
  phaseDeg: number,
  prefix: string
): Record<string, Vec3> {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const len = Math.hypot(ux, uy, uz) || 1;
  ux /= len;
  uy /= len;
  uz /= len;

  // 构造正交基 (u, e1, e2)，其中 e1 优先取 Z 轴方向以保持镜面对称
  const e1x = 0;
  const e1y = 0;
  const e1z = 1;
  const e2x = uy * e1z;
  const e2y = -ux * e1z;
  const e2z = 0;

  const dAxial = 0.363;
  const rPerp = 1.028;
  const baseRad = (phaseDeg * Math.PI) / 180;
  const angles = [baseRad, baseRad + (2 * Math.PI) / 3, baseRad + (4 * Math.PI) / 3];

  const pt = (a: number): Vec3 => [
    mPos[0] + ux * dAxial + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rPerp,
    mPos[1] + uy * dAxial + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rPerp,
    mPos[2] + uz * dAxial + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rPerp,
  ];

  return {
    [`${prefix}a`]: pt(angles[0]),
    [`${prefix}b`]: pt(angles[1]),
    [`${prefix}c`]: pt(angles[2]),
  };
}

const BUTYNE_CORE_ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'CH₃' },
  { id: 'C2', element: 'C', label: 'C2' },
  { id: 'C3', element: 'C', label: 'C3' },
  { id: 'C4', element: 'C', label: 'CH₃' },
  { id: 'Hm1a', element: 'H' },
  { id: 'Hm1b', element: 'H' },
  { id: 'Hm1c', element: 'H' },
  { id: 'Hm4a', element: 'H' },
  { id: 'Hm4b', element: 'H' },
  { id: 'Hm4c', element: 'H' },
];

const METHYL_CH_BONDS = [
  { from: 'C1', to: 'C2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'Hm1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'Hm1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'Hm1c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'Hm4a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'Hm4b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'Hm4c', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const LINDLAR_ATOMS: AtomDef[] = [
  ...BUTYNE_CORE_ATOMS,
  { id: 'H1', element: 'H', label: 'H₁' },
  { id: 'H2', element: 'H', label: 'H₂' },
];

const NA_NH3_ATOMS: AtomDef[] = [
  ...BUTYNE_CORE_ATOMS,
  { id: 'Na1', element: 'Na', label: 'Na₁' },
  { id: 'Na2', element: 'Na', label: 'Na₂' },
  { id: 'N1', element: 'N' },
  { id: 'Hn1', element: 'H' },
  { id: 'Hn1b', element: 'H' },
  { id: 'Hn1c', element: 'H' },
  { id: 'N2', element: 'N' },
  { id: 'Hn2', element: 'H' },
  { id: 'Hn2b', element: 'H' },
  { id: 'Hn2c', element: 'H' },
];

export const ch5AlkyneReduction: ReactionData = {
  id: 'ch5-alkyne-reduction',
  chapter: 5,
  textbookSection: '第5章 5.3节',
  title: '炔烃的立体选择性还原（顺式 vs 反式烯烃）',
  equation: 'CH₃-C≡C-CH₃ + [H] → 顺-2-丁烯 (Lindlar) / 反-2-丁烯 (Na / 液NH₃)',
  equationNote: '2-丁炔 ──▶ 顺-2-丁烯（催化顺式加氢） 或 反-2-丁烯（液氨钠反式还原）',
  mechanismType: '自由基反应',
  atoms: LINDLAR_ATOMS,
  trackingCorrespondence: { sharedAtomIds: ['C1', 'C2', 'C3', 'C4'], alignmentAtomIds: ['C2', 'C3', 'C1'] },
  variants: [
    {
      id: 'lindlar-syn',
      conditionLabel: '催化氢化（H₂ / Lindlar 催化剂）— 顺式加成',
      equation: 'CH₃-C≡C-CH₃ + H₂ --(Pd-CaCO₃ / 喹啉)--> 顺-2-丁烯 (Z-构型)',
      equationNote: '2-丁炔 + 氢气 ──▶ 顺-2-丁烯（表面同侧顺式加成，两甲基同侧）',
      atoms: LINDLAR_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '同侧吸附', cue: '沿 2-丁炔的三键辨认两个甲基，再看两个将加入的氢位于哪一面。' },
          stageName: '反应物靠近：直线型 2-丁炔与同侧吸附态 H₂',
          description:
            '2-丁炔中 C2、C3 为 sp 杂化，C1-C2≡C3-C4 四碳严格共线（键角 180.0°）。在经喹啉/醋酸铅毒化的 Pd-CaCO₃（Lindlar 催化剂）表面，被活化的 H₁-H₂ 分子从三键同一侧（+Y 上方）平行接近，催化剂毒化抑制了生成的烯烃继续氢化为烷烃。',
          energy: 46,
          positions: {
            C2: [-0.6, 0, 0],
            C3: [0.6, 0, 0],
            C1: [-2.06, 0, 0],
            C4: [2.06, 0, 0],
            ...methylHydrogens([-2.06, 0, 0], [-0.6, 0, 0], 30, 'Hm1'),
            ...methylHydrogens([2.06, 0, 0], [0.6, 0, 0], 30, 'Hm4'),
            H1: [-0.42, 2.15, 0],
            H2: [0.42, 2.15, 0],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 3, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'H1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C2', 'C3'], to: 'H1', type: 'double', activeRange: [0.08, 0.78] },
            { from: ['H1', 'H2'], to: 'C3', type: 'double', activeRange: [0.08, 0.78] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
            { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.55 },
          ],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '∠C1-C2≡C3' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C≡C 三键' },
          ],
        },
        {
          t: 0.45,
          teaching: { title: '催化加氢 ‡', cue: '追踪来自同一侧的两个氢，观察它们分别靠近哪一个三键碳。', kind: 'transition' },
          stageName: '催化剂表面四元环协同过渡态 TS‡',
          description:
            '在催化剂表面一步协同传递两个氢原子！三键其中一组 π 电子向 H₁ 成键，同时 H₁-H₂ σ 电子转移至 C3（两条双电子弯箭头同步流动），两个端基甲基受空间排斥同步向下方（-Y）弯折。',
          energy: 84,
          positions: {
            C2: [-0.64, 0, 0],
            C3: [0.64, 0, 0],
            C1: [-1.82, -0.82, 0],
            C4: [1.82, -0.82, 0],
            ...methylHydrogens([-1.82, -0.82, 0], [-0.64, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.82, -0.82, 0], [0.64, 0, 0], 60, 'Hm4'),
            H1: [-0.62, 1.34, 0],
            H2: [0.62, 1.34, 0],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'C2', to: 'H1', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'C3', to: 'H2', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'H1', to: 'H2', order: 1, style: 'dashed', opacity: 0.5 },
          ],
          arrows: [
            { from: ['C2', 'C3'], to: 'H1', type: 'double', activeRange: [0.08, 0.78] },
            { from: ['H1', 'H2'], to: 'C3', type: 'double', activeRange: [0.08, 0.78] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'sp2', axis: [-0.2, 0.98, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
            { atomId: 'C3', type: 'sp2', axis: [0.2, 0.98, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
          ],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '弯折 ∠C1-C2-C3' },
            { type: 'distance', atomIds: ['C2', 'H1'], label: 'C2···H₁ 半键' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '顺式烯烃', cue: '从双键侧面看两个甲基，确认它们在双键的同一侧。' },
          stageName: '顺式加成产物：顺-2-丁烯 (Z-2-Butene)',
          description:
            'Lindlar 催化加氢主要生成顺-2-丁烯。C2 与 C3 由 sp 直线型（180°）重杂化为 sp² 平面三角形（键角约 120°），两个新加成的氢原子位于双键同一侧，两个甲基也位于双键同一侧。',
          energy: 14,
          positions: {
            C2: [-0.67, 0, 0],
            C3: [0.67, 0, 0],
            // ∠C1-C2-C3 = 120.0°: dx = -1.52*0.5 = -0.76, dy = -1.52*0.866 = -1.316
            C1: [-1.43, -1.316, 0],
            C4: [1.43, -1.316, 0],
            ...methylHydrogens([-1.43, -1.316, 0], [-0.67, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.43, -1.316, 0], [0.67, 0, 0], 60, 'Hm4'),
            H1: [-1.215, 0.944, 0],
            H2: [1.215, 0.944, 0],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'C2', to: 'H1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'H2', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [
            { atomId: 'C2', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.88, opacity: 0.48 },
            { atomId: 'C3', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.88, opacity: 0.48 },
          ],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: 'sp² ∠C1-C2=C3' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C=C 双键' },
          ],
        },
      ],
    },
    {
      id: 'sodium-nh3-anti',
      conditionLabel: '金属钠液氨还原（Na / 液 NH₃）— 反式加成',
      equation: 'CH₃-C≡C-CH₃ + 2Na + 2NH₃ --(液 NH₃, -33℃)--> 反-2-丁烯 + 2NaNH₂',
      equationNote: '2-丁炔 + 金属钠 + 液氨 ──▶ 反-2-丁烯（经反式自由基负离子，两甲基异侧） + 氨基钠',
      atoms: NA_NH3_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '液氨中的炔烃', cue: '找出液氨还原模型中邻近三键的钠与质子供体。' },
          stageName: '反应物靠近：Na 原子与溶剂 NH₃ 分布于三键两侧',
          description:
            '在 -33℃ 液氨中，碱金属钠溶解产生溶剂化电子。Na₁ 与第一分子 NH₃ 位于三键左上方，Na₂ 与第二分子 NH₃ 位于三键右下方，准备发生分步电子转移—质子化还原。',
          energy: 48,
          positions: {
            C2: [-0.6, 0, 0],
            C3: [0.6, 0, 0],
            C1: [-2.06, 0, 0],
            C4: [2.06, 0, 0],
            ...methylHydrogens([-2.06, 0, 0], [-0.6, 0, 0], 30, 'Hm1'),
            ...methylHydrogens([2.06, 0, 0], [0.6, 0, 0], 30, 'Hm4'),

            Na1: [-2.15, 2.35, 0.85],
            N1: [-0.95, 2.65, -0.35],
            Hn1: [-0.88, 1.72, -0.15],
            Hn1b: [-1.78, 3.05, -0.02],
            Hn1c: [-0.82, 2.85, -1.32],

            Na2: [2.15, -2.35, -0.85],
            N2: [0.95, -2.65, 0.35],
            Hn2: [0.88, -1.72, 0.15],
            Hn2b: [1.78, -3.05, 0.02],
            Hn2c: [0.82, -2.85, 1.32],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 3, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'N1', to: 'Hn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'Na1', to: 'C2', type: 'fishhook', activeRange: [0.03, 0.27] },
            { from: ['C2', 'C3'], to: 'C3', type: 'fishhook', activeRange: [0.05, 0.27] },
          ],
          orbitals: [],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: 'sp 键角' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C≡C 三键' },
          ],
        },
        {
          t: 0.28,
          teaching: { title: '自由基负离子', cue: '跟随第一条鱼钩箭头，观察原三键碳开始弯折的方向。', kind: 'intermediate' },
          stageName: '第一步单电子转移：生成反式自由基负离子',
          description:
            'Na₁ 将一个价电子转移至三键 π* 反键轨道（单电子鱼钩半箭头 Na₁ → C2）！三键打开生成自由基负离子中间体：为使 C2 上的负电荷孤对轨道与 C3 上的单电子轨道以及两个甲基的空间/静电排斥最小，中间体迅速采取热力学绝对占优的「反式构型」（两甲基分居异侧）！',
          energy: 68,
          positions: {
            C2: [-0.66, 0, 0],
            C3: [0.66, 0, 0],
            // 反式构型：C1 折向左下 (-Y)，C4 折向右上 (+Y)！
            C1: [-1.42, -1.3, 0],
            C4: [1.42, 1.3, 0],
            ...methylHydrogens([-1.42, -1.3, 0], [-0.66, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.42, 1.3, 0], [0.66, 0, 0], 60, 'Hm4'),

            Na1: [-2.65, 2.75, 0.95],
            N1: [-1.18, 2.35, -0.15],
            Hn1: [-1.05, 1.42, -0.05],
            Hn1b: [-2.02, 2.75, 0.18],
            Hn1c: [-1.02, 2.62, -1.1],

            Na2: [2.15, -2.35, -0.85],
            N2: [0.95, -2.65, 0.35],
            Hn2: [0.88, -1.72, 0.15],
            Hn2b: [1.78, -3.05, 0.02],
            Hn2c: [0.82, -2.85, 1.32],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'N1', to: 'Hn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'C2', to: 'Hn1', type: 'double', activeRange: [0.3, 0.53] },
            { from: ['N1', 'Hn1'], to: 'N1', type: 'double', activeRange: [0.32, 0.53] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'sp2', axis: [-0.5, 0.86, 0], invertPhase: false, scale: 1.15, opacity: 0.72 },
            { atomId: 'C3', type: 'sp2', axis: [0.5, -0.86, 0], invertPhase: true, scale: 1.05, opacity: 0.65 },
          ],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '反式 ∠C1-C2=C3' },
            { type: 'angle', atomIds: ['C2', 'C3', 'C4'], label: '反式 ∠C2=C3-C4' },
          ],
        },
        {
          t: 0.55,
          teaching: { title: '第一次质子化', cue: '找出第一个加入的氢，比较两端甲基已经形成的朝向。', kind: 'intermediate' },
          stageName: '第一次质子化：生成反式烯基自由基中间体',
          description:
            '强碱性的碳负离子中心 C2 迅速从第一分子 NH₃ 夺取质子（双电子弯箭头 C2 → H⁺），锁住反式构型生成反式烯基自由基，脱除 NH₂⁻（与 Na₁⁺ 成盐）。',
          energy: 54,
          positions: {
            C2: [-0.67, 0, 0],
            C3: [0.67, 0, 0],
            C1: [-1.43, -1.316, 0],
            C4: [1.43, 1.316, 0],
            ...methylHydrogens([-1.43, -1.316, 0], [-0.67, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.43, 1.316, 0], [0.67, 0, 0], 60, 'Hm4'),

            Hn1: [-1.215, 0.944, 0],
            N1: [-2.35, 2.75, 0],
            Hn1b: [-3.18, 2.95, 0.55],
            Hn1c: [-3.18, 2.95, -0.55],
            Na1: [-1.35, 4.15, 0],

            Na2: [1.95, -2.05, -0.75],
            N2: [1.18, -2.45, 0.25],
            Hn2: [1.05, -1.52, 0.08],
            Hn2b: [2.02, -2.85, -0.05],
            Hn2c: [1.02, -2.72, 1.2],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'C2', to: 'Hn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'Na2', to: 'C3', type: 'fishhook', activeRange: [0.57, 0.76] },
          ],
          orbitals: [
            { atomId: 'C3', type: 'sp2', axis: [0.5, -0.86, 0], invertPhase: true, scale: 1.12, opacity: 0.7 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'Hn1'], label: 'C2-H 键长' },
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '∠C1-C2=C3' },
          ],
        },
        {
          t: 0.78,
          teaching: { title: '第二次给电子', cue: '定位尚未获得第二个氢的碳，沿鱼钩箭头观察送入电子的位置。', kind: 'intermediate' },
          stageName: '第二次单电子转移：生成反式烯基碳负离子',
          description:
            '第二个钠原子 Na₂ 将单电子转移给 C3 的 sp² 单电子轨道（鱼钩半箭头 Na₂ → C3），生成构型稳定的反式烯基碳负离子！',
          energy: 62,
          positions: {
            C2: [-0.67, 0, 0],
            C3: [0.67, 0, 0],
            C1: [-1.43, -1.316, 0],
            C4: [1.43, 1.316, 0],
            ...methylHydrogens([-1.43, -1.316, 0], [-0.67, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.43, 1.316, 0], [0.67, 0, 0], 60, 'Hm4'),

            Hn1: [-1.215, 0.944, 0],
            N1: [-2.55, 2.95, 0],
            Hn1b: [-3.38, 3.15, 0.55],
            Hn1c: [-3.38, 3.15, -0.55],
            Na1: [-1.55, 4.35, 0],

            Na2: [2.55, -2.45, -1.45],
            N2: [1.22, -2.28, 0.15],
            Hn2: [1.1, -1.35, 0.05],
            Hn2b: [2.05, -2.68, -0.12],
            Hn2c: [1.05, -2.55, 1.1],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'C2', to: 'Hn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'C3', to: 'Hn2', type: 'double', activeRange: [0.8, 0.97] },
            { from: ['N2', 'Hn2'], to: 'N2', type: 'double', activeRange: [0.82, 0.97] },
          ],
          orbitals: [
            { atomId: 'C3', type: 'sp2', axis: [0.5, -0.86, 0], invertPhase: false, scale: 1.2, opacity: 0.78 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'Hn2'], label: 'C3⁻···H 距离' },
            { type: 'angle', atomIds: ['C2', 'C3', 'C4'], label: '∠C2=C3-C4' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '反式烯烃', cue: '比较两个甲基相对双键的位置，再切换到 Lindlar 路径对照。' },
          stageName: '反式加成产物：反-2-丁烯 (E-2-Butene)',
          description:
            'C3 从第二分子液氨获得质子，主要生成反-2-丁烯。两个甲基位于 C=C 双键的两侧，构成 E 构型。',
          energy: 14,
          positions: {
            C2: [-0.67, 0, 0],
            C3: [0.67, 0, 0],
            C1: [-1.43, -1.316, 0],
            C4: [1.43, 1.316, 0],
            ...methylHydrogens([-1.43, -1.316, 0], [-0.67, 0, 0], 0, 'Hm1'),
            ...methylHydrogens([1.43, 1.316, 0], [0.67, 0, 0], 60, 'Hm4'),

            Hn1: [-1.215, 0.944, 0],
            Hn2: [1.215, -0.944, 0],

            N1: [-2.65, 2.95, 0],
            Hn1b: [-3.48, 3.15, 0.55],
            Hn1c: [-3.48, 3.15, -0.55],
            Na1: [-1.65, 4.35, 0],

            N2: [2.65, -2.95, 0],
            Hn2b: [3.48, -3.15, -0.55],
            Hn2c: [3.48, -3.15, 0.55],
            Na2: [1.65, -4.35, 0],
          },
          bonds: [
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            ...METHYL_CH_BONDS,
            { from: 'C2', to: 'Hn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'Hn2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Na1', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Na2', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'N2', to: 'Hn2c', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [
            { atomId: 'C2', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.88, opacity: 0.48 },
            { atomId: 'C3', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.88, opacity: 0.48 },
          ],
          measurements: [
            { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '∠C1-C2=C3' },
            { type: 'angle', atomIds: ['C2', 'C3', 'C4'], label: '∠C2=C3-C4' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C=C 双键' },
          ],
        },
      ],
    },
  ],
};
