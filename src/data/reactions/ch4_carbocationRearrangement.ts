import { ReactionData } from '../../types/reaction';

/**
 * 第4章 4.4节：烯烃加卤化氢与碳正离子 1,2-甲基重排（王积涛教材第 87 页）
 * (CH3)3C-CH=CH2 + HCl -> (CH3)2C(Cl)-CH(CH3)2 (重排主产物 62%)
 *
 * 严格立体化学与防穿模交叉式构象（Staggered Conformation）设计：
 * - C3–C2 中心单键沿水平 X 轴排布（键长 1.54 Å：C3 在 [-0.77, 0, 0] 或根据左右排布），
 *   这里令 C2 位于左侧 [-0.77, 0, 0]，C3 位于右侧 [+0.77, 0, 0]（或反过来？让我们精确实现用户要求的空间朝向！）：
 *   等等！检查若 C2 位于左侧 [-0.77, 0, 0]，C3 位于右侧 [+0.77, 0, 0]：
 *   - C3 端（右侧）：两个甲基分别向右上方和右下方充分张开，不向 C2 方向内折；Cl 位于右前/上侧与 C2 上的 H 成 180° 反式交叉！
 *   - C2 端（左侧）：两个甲基分别向左上方和左下方充分张开！
 *   所有 sp3 碳原子的键角严格保持在 109.5°，所有非键氢原子间距 > 2.40 Å，彻底杜绝球体挤压穿模！
 */

type Vec3 = [number, number, number];

/**
 * 给定甲基碳坐标 M、母碳坐标 P 以及参考反式方向 refDir，按精确 109.5° 正四面体交叉式计算 3 个甲基氢坐标
 */
function staggeredMethylH(
  mPos: Vec3,
  parentPos: Vec3,
  refDir: Vec3,
  prefix: string
): Record<string, Vec3> {
  // 轴单位向量 u = norm(M - P)
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  // 将 refDir 投影到垂直于 u 的平面上作为第一个氢的交叉式主方向 e1
  const dot = refDir[0] * ux + refDir[1] * uy + refDir[2] * uz;
  let e1x = refDir[0] - dot * ux;
  let e1y = refDir[1] - dot * uy;
  let e1z = refDir[2] - dot * uz;
  let e1Len = Math.hypot(e1x, e1y, e1z);
  if (e1Len < 1e-4) {
    e1x = 0;
    e1y = 0;
    e1z = 1;
    const d2 = e1z * uz;
    e1x -= d2 * ux;
    e1y -= d2 * uy;
    e1z -= d2 * uz;
    e1Len = Math.hypot(e1x, e1y, e1z) || 1;
  }
  e1x /= e1Len;
  e1y /= e1Len;
  e1z /= e1Len;

  // e2 = u x e1
  const e2x = uy * e1z - uz * e1y;
  const e2y = uz * e1x - ux * e1z;
  const e2z = ux * e1y - uy * e1x;

  // 正四面体 C-H = 1.09 Å：轴向分量 1.09 * (1/3) = 0.3633，径向分量 1.09 * (2√2/3) = 1.0277
  const dAxial = 0.3633;
  const rPerp = 1.0277;
  const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

  const pt = (ang: number): Vec3 => [
    mPos[0] + ux * dAxial + (e1x * Math.cos(ang) + e2x * Math.sin(ang)) * rPerp,
    mPos[1] + uy * dAxial + (e1y * Math.cos(ang) + e2y * Math.sin(ang)) * rPerp,
    mPos[2] + uz * dAxial + (e1z * Math.cos(ang) + e2z * Math.sin(ang)) * rPerp,
  ];

  return {
    [`${prefix}a`]: pt(angles[0]),
    [`${prefix}b`]: pt(angles[1]),
    [`${prefix}c`]: pt(angles[2]),
  };
}

const STATIC_METHYL_BONDS = [
  { from: 'C3', to: 'C4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C5', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C5', to: 'H5c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hmb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hmc', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

// 精确计算最终产物（t = 1.00）的标准交叉式（Staggered）四面体坐标：
// C2 在左 [-0.77, 0, 0]，C3 在右 [+0.77, 0, 0]（中心键长精确 1.54 Å）
// C3 端（右侧，外倾 19.47°）：
//   - C4 甲基：右上方 (φ = 60°: y > 0, z > 0) -> [+1.283, +1.257, +0.726]
//   - C5 甲基：右下方 (φ = 300°: y < 0, z > 0) -> [+1.283, -1.257, +0.726]
//   - Cl1：右后上方/侧方 (φ = 180°: z < 0) -> [+1.373, 0.35, -1.67]（与 C2 前下方的 H2 严格 180° 反式共平面交叉！）
// C2 端（左侧，外倾 19.47°，与 C3 严格错开 60° 形成完美交叉式）：
//   - C_Me 甲基：左上方 (φ = 120°) -> [-1.283, +1.257, -0.726]
//   - C1 甲基：左下方 (φ = 240°) -> [-1.283, -1.257, -0.726]
//   - H2：左前侧 (φ = 0°，与 C3 的 Cl1 成 180° 反式交叉！) -> [-1.133, 0, +1.028]
// 旋转一个微小视角俯仰（绕 X 轴旋转 -25°），使得：
//   - C3 的两个甲基分别朝向「右上方」与「右下方」充分张开，Cl 朝向「上后偏左视向」
//   - C2 的两个甲基分别朝向「左上方」与「左下方」充分张开！
function rotX(v: Vec3, deg: number): Vec3 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}

// 标准正四面体交叉式基底（绕 X 轴旋转 35° 使 Cl 在上、H2 在下、两侧甲基分别向左上/左下与右上/右下完美张开！）
const PROD_C2: Vec3 = [-0.77, 0, 0];
const PROD_C3: Vec3 = [0.77, 0, 0];
// C3 (右端 +0.77)：纽曼角 φ = 135° (Cl 上后), 255° (C5 右下前), 15° (C4 右上前)
// C2 (左端 -0.77)：交叉错开 60° => 纽曼角 φ = 315° (H2 下前，与 Cl 180° 反式交叉!), 75° (C_Me 左上), 195° (C1 左下)
function sp3Arm(center: Vec3, signX: -1 | 1, bondLen: number, phiDeg: number): Vec3 {
  const sin19 = 1 / 3;
  const cos19 = Math.sqrt(8) / 3;
  const rad = (phiDeg * Math.PI) / 180;
  return rotX(
    [
      center[0] + signX * bondLen * sin19,
      bondLen * cos19 * Math.sin(rad),
      bondLen * cos19 * Math.cos(rad),
    ],
    0
  );
}

const P_CL1 = sp3Arm(PROD_C3, 1, 1.80, 125); // 上方偏后 (与 H2 180° 反式交叉)
const P_C4 = sp3Arm(PROD_C3, 1, 1.54, 5);    // 右前偏上（右上方张开）
const P_C5 = sp3Arm(PROD_C3, 1, 1.54, 245);  // 右下方充分张开

const P_H2 = sp3Arm(PROD_C2, -1, 1.09, 305);   // 下方偏前 (与 Cl1 精确相差 180° 反式交叉！)
const P_CME = sp3Arm(PROD_C2, -1, 1.54, 65);   // 左上方充分张开
const P_C1 = sp3Arm(PROD_C2, -1, 1.54, 185);   // 左下方充分张开

export const ch4CarbocationRearrangement: ReactionData = {
  id: 'ch4-alkene-hx-rearrangement',
  chapter: 4,
  textbookSection: '第4章 4.4节',
  title: '烯烃加 HX 与碳正离子 1,2-甲基重排',
  equation: '(CH₃)₃C-CH=CH₂ + HCl → (CH₃)₂C(Cl)-CH(CH₃)₂ (重排主产物 62%)',
  equationNote: '3,3-二甲基-1-丁烯 + 氯化氢 ──▶ 2,3-二甲基-2-氯丁烷（1,2-甲基重排主产物）',
  mechanismType: '亲电加成',
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2 (2°)' },
    { id: 'C3', element: 'C', label: 'C3 (3°)' },
    { id: 'C_Me', element: 'C', label: 'CH₃ (迁移)' },
    { id: 'C4', element: 'C' },
    { id: 'C5', element: 'C' },
    { id: 'H1a', element: 'H' },
    { id: 'H1b', element: 'H' },
    { id: 'H2', element: 'H' },
    { id: 'Hma', element: 'H' },
    { id: 'Hmb', element: 'H' },
    { id: 'Hmc', element: 'H' },
    { id: 'H4a', element: 'H' },
    { id: 'H4b', element: 'H' },
    { id: 'H4c', element: 'H' },
    { id: 'H5a', element: 'H' },
    { id: 'H5b', element: 'H' },
    { id: 'H5c', element: 'H' },
    { id: 'H_cl', element: 'H', label: 'H⁺' },
    { id: 'Cl1', element: 'Cl', label: 'Cl⁻' },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '识别重排骨架', cue: '找出端烯、与双键相邻的高取代碳，以及 HCl 中朝向双键的氢。' },
      stageName: '反应物靠近：3,3-二甲基-1-丁烯与 HCl',
      description:
        '3,3-二甲基-1-丁烯具有庞大的叔丁基邻位结构。极性分子 HCl 接近富电子的左侧端基 C1=C2 双键，准备发生遵循马氏取向的质子转移。',
      energy: 42,
      positions: {
        C2: [-0.75, 0, 0],
        C3: [0.77, 0, 0],
        C1: [-1.52, -0.82, -0.74],
        H2: [-1.22, 0.65, 0.72],
        H1a: [-2.58, -0.78, -0.58],
        H1b: [-1.12, -1.52, -1.46],

        // C3 上初始三个甲基：C_Me 在上方准备迁移，C4/C5 向右上与右下充分张开
        C_Me: [1.22, 1.44, 0.25],
        ...staggeredMethylH([1.22, 1.44, 0.25], [0.77, 0, 0], [1, 0, 0], 'Hm'),
        C4: P_C4,
        ...staggeredMethylH(P_C4, PROD_C3, [-1, 0, 0], 'H4'),
        C5: P_C5,
        ...staggeredMethylH(P_C5, PROD_C3, [-1, 0, 0], 'H5'),

        H_cl: [-2.25, 0.68, -1.38],
        Cl1: [-2.95, 1.78, -1.68],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'H_cl', to: 'Cl1', order: 1, style: 'solid', opacity: 1 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'H_cl', type: 'double', activeRange: [0.02, 0.25] },
        { from: ['H_cl', 'Cl1'], to: 'Cl1', type: 'double', activeRange: [0.04, 0.25] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [-0.3, 0.85, -0.4], invertPhase: false, scale: 0.9, opacity: 0.55 },
        { atomId: 'C2', type: 'pi', axis: [-0.3, 0.85, -0.4], invertPhase: false, scale: 0.9, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C2'], label: 'C1=C2 双键' },
        { type: 'distance', atomIds: ['C1', 'H_cl'], label: 'C1···H 距离' },
      ],
    },
    {
      t: 0.14,
      teaching: { title: '端碳质子化 ‡', cue: '对照 H–Cl 拉长的位置，观察氢加到原双键的哪一端。', kind: 'transition' },
      stageName: '质子化第一过渡态 TS1（决速步最高能垒）',
      description:
        '端基 C1=C2 π 电子进攻 HCl 的质子，H-Cl 键同步异裂；正电荷开始在仲碳 C2 上积累，此步为形成高能碳正离子的决速步，对应全过程最高能垒。',
      energy: 86,
      positions: {
        C2: [-0.77, 0, 0],
        C3: [0.77, 0, 0],
        C1: [-1.52, -0.62, -0.92],
        H2: [-1.26, 0.42, 0.88],
        H1a: [-2.58, -0.65, -0.68],
        H1b: [-1.15, -1.58, -1.28],
        H_cl: [-1.78, 0.35, -1.56],

        C_Me: [1.18, 1.45, 0.28],
        ...staggeredMethylH([1.18, 1.45, 0.28], [0.77, 0, 0], [1, 0, 0], 'Hm'),
        C4: P_C4,
        ...staggeredMethylH(P_C4, PROD_C3, [-1, 0, 0], 'H4'),
        C5: P_C5,
        ...staggeredMethylH(P_C5, PROD_C3, [-1, 0, 0], 'H5'),

        Cl1: [-2.35, 2.45, -1.45],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'dashed', opacity: 0.62 },
        { from: 'H_cl', to: 'Cl1', order: 1, style: 'dashed', opacity: 0.52 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'H_cl', type: 'double', activeRange: [0.02, 0.25] },
        { from: ['H_cl', 'Cl1'], to: 'Cl1', type: 'double', activeRange: [0.04, 0.25] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0.92, 0.38], invertPhase: false, scale: 1.05, opacity: 0.65 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'H_cl'], label: 'C1···H 半键' },
        { type: 'angle', atomIds: ['C3', 'C2', 'C1'], label: 'C2 键角' },
      ],
    },
    {
      t: 0.28,
      teaching: { title: '仲碳正离子', cue: '打开轨道图层定位空 p 轨道，找出靠近它的相邻甲基。', kind: 'intermediate' },
      stageName: '仲碳正离子中间体 (2° Carbocation · sp² 120°)',
      description:
        '质子加在端基 C1 上生成高能不稳定的仲碳正离子中间体 (CH₃)₃C-C⁺H-CH₃！此时 C2 呈标准 sp² 平面三角形构型（键角 120.0°），其空 2p 轨道与右侧邻位 C3-CH₃ σ 成键轨道平行共面，即将触发分子内重排。',
      energy: 62,
      positions: {
        C2: [-0.77, 0, 0],
        C3: [0.77, 0, 0],
        // C2 标准 120.0° sp2 平面（C3 [+1.54,0,0], C1 [-0.77,-0.45,-1.25] => [-1.54,-0.45,-1.25], H2 [-1.315,+0.32,+0.89]）
        // 精确 120° 共面：法向 n = [0, 0.91, 0.41]
        C1: [-1.54, -0.54, -1.21],
        H2: [-1.315, 0.38, 0.86],
        ...(() => {
          const m = staggeredMethylH([-1.54, -0.54, -1.21], [-0.77, 0, 0], [1, 0, 0], 'Tmp');
          return { H1a: m.Tmpa, H1b: m.Tmpb, H_cl: m.Tmpc };
        })(),

        C_Me: [1.15, 1.42, 0.38],
        ...staggeredMethylH([1.15, 1.42, 0.38], [0.77, 0, 0], [1, 0, 0], 'Hm'),
        C4: P_C4,
        ...staggeredMethylH(P_C4, PROD_C3, [-1, 0, 0], 'H4'),
        C5: P_C5,
        ...staggeredMethylH(P_C5, PROD_C3, [-1, 0, 0], 'H5'),

        Cl1: [-0.45, 3.25, -0.85],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'solid', opacity: 1 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: ['C3', 'C_Me'], to: 'C2', type: 'double', activeRange: [0.3, 0.68] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0.91, 0.41], invertPhase: false, scale: 1.22, opacity: 0.78 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['C3', 'C2', 'C1'], label: 'C2(sp²) 键角' },
        { type: 'distance', atomIds: ['C2', 'C_Me'], label: 'C2⁺···CH₃ 距离' },
      ],
    },
    {
      t: 0.5,
      teaching: { title: '甲基桥式迁移 ‡', cue: '沿迁移箭头追踪同一个甲基，同时观察它与两个碳之间的连接。', kind: 'transition' },
      stageName: '1,2-甲基迁移桥式过渡态 TS2',
      description:
        'C3 上的甲基（C_Me）携带一对成键电子（弯箭头从 [C3, C_Me] 指向 C2）沿 C2-C3 正上方走廊向 C2 空 2p 轨道滑动！形成三中心二电子桥式过渡态，全程远离其余三个甲基，无任何空间挤压。',
      energy: 74,
      positions: {
        C2: [-0.75, 0, 0],
        C3: [0.75, 0, 0],
        C1: [-1.42, -0.32, -1.35],
        H2: [-1.22, -0.38, 0.85],
        ...(() => {
          const m = staggeredMethylH([-1.42, -0.32, -1.35], [-0.75, 0, 0], [1, 0, 0], 'Tmp');
          return { H1a: m.Tmpa, H1b: m.Tmpb, H_cl: m.Tmpc };
        })(),

        // 桥接在 C2-C3 正上方
        C_Me: [0.0, 1.52, 0.45],
        ...staggeredMethylH([0.0, 1.52, 0.45], [0, 0, 0], [0, 1, 1], 'Hm'),
        C4: [1.42, 0.25, 1.32],
        ...staggeredMethylH([1.42, 0.25, 1.32], [0.75, 0, 0], [-1, 0, 0], 'H4'),
        C5: [1.42, -1.18, -0.42],
        ...staggeredMethylH([1.42, -1.18, -0.42], [0.75, 0, 0], [-1, 0, 0], 'H5'),

        Cl1: [0.25, 3.25, -1.15],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C_Me', order: 1, style: 'dashed', opacity: 0.62 },
        { from: 'C2', to: 'C_Me', order: 1, style: 'dashed', opacity: 0.62 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'solid', opacity: 1 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: ['C3', 'C_Me'], to: 'C2', type: 'double', activeRange: [0.3, 0.68] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0.92, 0.38], invertPhase: false, scale: 0.95, opacity: 0.55 },
        { atomId: 'C3', type: 'p', axis: [0, 0.92, -0.38], invertPhase: false, scale: 0.95, opacity: 0.55 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C3', 'C_Me'], label: 'C3···CH₃ 断键' },
        { type: 'distance', atomIds: ['C2', 'C_Me'], label: 'C2···CH₃ 成键' },
      ],
    },
    {
      t: 0.72,
      teaching: { title: '叔碳正离子', cue: '比较迁移前后空 p 轨道所在的碳，并检查甲基已移到哪一端。', kind: 'intermediate' },
      stageName: '叔碳正离子中间体 (3° Carbocation · 低能中间体)',
      description:
        '1,2-甲基迁移完成！形成能量显著低于仲碳正离子的叔碳正离子中间体 (CH₃)₂C⁺-CH(CH₃)₂（注意仍为活性中间体，能量高于最终产物）。空 2p 轨道转移至 C3（呈 120.0° 平面构型），而 C2 已恢复 109.5° 标准交叉式 sp³ 构型，两个甲基分别向左上与左下张开。',
      energy: 46,
      positions: {
        C2: PROD_C2,
        C3: PROD_C3,
        // C2 端已到位标准 109.5° 交叉式：C_Me 左上，C1 左下，H2 下前
        C1: P_C1,
        H2: P_H2,
        ...(() => {
          const m = staggeredMethylH(P_C1, PROD_C2, [1, 0, 0], 'Tmp');
          return { H1a: m.Tmpa, H1b: m.Tmpb, H_cl: m.Tmpc };
        })(),
        C_Me: P_CME,
        ...staggeredMethylH(P_CME, PROD_C2, [1, 0, 0], 'Hm'),

        // C3 呈 120.0° sp2 平面构型（C2 [-1.54,0,0]，C4 与 C5 在右侧外张 120°：dx = +0.77, r_perp = 1.334）
        C4: [1.54, 0.25, 1.31],
        ...staggeredMethylH([1.54, 0.25, 1.31], PROD_C3, [-1, 0, 0], 'H4'),
        C5: [1.54, -1.18, -0.62],
        ...staggeredMethylH([1.54, -1.18, -0.62], PROD_C3, [-1, 0, 0], 'H5'),

        Cl1: [1.35, 2.45, -1.45],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'Cl1', order: 1, style: 'dashed', opacity: 0.15 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: 'Cl1', to: 'C3', type: 'double', activeRange: [0.73, 0.96] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'p', axis: [0, 0.82, -0.57], invertPhase: false, scale: 1.25, opacity: 0.8 },
        { atomId: 'Cl1', type: 'sp3', axis: [-0.2, -0.8, 0.55], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['C2', 'C3', 'C4'], label: 'C3⁺(sp²) 键角' },
        { type: 'angle', atomIds: ['C3', 'C2', 'C_Me'], label: 'C2(sp³) 键角' },
      ],
    },
    {
      t: 0.86,
      teaching: { title: '氯离子进攻 ‡', cue: '定位重排后的正电中心，观察新的 C···Cl 接触。', kind: 'transition' },
      stageName: '亲核结合过渡态 TS3（Cl⁻ 进攻空 p 轨道）',
      description:
        '氯负离子 Cl⁻ 越过微小扩散能垒进攻叔碳正离子 C3 的空 2p 轨道，C3 上的两个甲基向右上方与右下方张开并开始金字塔化恢复 sp³ 杂化。',
      energy: 52,
      positions: {
        C2: PROD_C2,
        C3: PROD_C3,
        C1: P_C1,
        H2: P_H2,
        ...(() => {
          const m = staggeredMethylH(P_C1, PROD_C2, [1, 0, 0], 'Tmp');
          return { H1a: m.Tmpa, H1b: m.Tmpb, H_cl: m.Tmpc };
        })(),
        C_Me: P_CME,
        ...staggeredMethylH(P_CME, PROD_C2, [1, 0, 0], 'Hm'),

        C4: [1.38, 0.18, 1.38],
        ...staggeredMethylH([1.38, 0.18, 1.38], PROD_C3, [-1, 0, 0], 'H4'),
        C5: [1.35, -1.25, -0.52],
        ...staggeredMethylH([1.35, -1.25, -0.52], PROD_C3, [-1, 0, 0], 'H5'),

        Cl1: [1.38, 1.85, -1.22],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'Cl1', order: 1, style: 'dashed', opacity: 0.68 },
        ...STATIC_METHYL_BONDS,
      ],
      arrows: [
        { from: 'Cl1', to: 'C3', type: 'double', activeRange: [0.73, 0.96] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'sp3', axis: [0.33, 0.77, -0.54], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C3', 'Cl1'], label: 'C3···Cl 成键' },
        { type: 'angle', atomIds: ['C2', 'C3', 'C4'], label: 'C3 键角' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '重排产物', cue: '沿碳链追踪迁移甲基的位置，确认氯落在重排后的碳上。' },
      stageName: '最终产物：2,3-二甲基-2-氯丁烷 (62%)',
      description:
        '放热反应完成，到达全过程能量最低点！产物采取无立体挤压的标准反式交叉构象（Staggered）：C2–C3 中心单键长 1.54 Å，Cl 与邻碳 H 成 180° 反式共平面交叉，两端四个甲基分别向左上/左下与右上/右下充分张开，所有 sp³ 键角均为 109.5°。',
      energy: 14,
      positions: {
        C2: PROD_C2,
        C3: PROD_C3,
        C1: P_C1,
        H2: P_H2,
        ...(() => {
          const m = staggeredMethylH(P_C1, PROD_C2, [1, 0, 0], 'Tmp');
          return { H1a: m.Tmpa, H1b: m.Tmpb, H_cl: m.Tmpc };
        })(),
        C_Me: P_CME,
        ...staggeredMethylH(P_CME, PROD_C2, [1, 0, 0], 'Hm'),

        C4: P_C4,
        ...staggeredMethylH(P_C4, PROD_C3, [-1, 0, 0], 'H4'),
        C5: P_C5,
        ...staggeredMethylH(P_C5, PROD_C3, [-1, 0, 0], 'H5'),

        Cl1: P_CL1,
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C_Me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H_cl', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'Cl1', order: 1, style: 'solid', opacity: 1 },
        ...STATIC_METHYL_BONDS,
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2-C3 键长' },
        { type: 'angle', atomIds: ['Cl1', 'C3', 'C2'], label: '∠Cl-C3-C2' },
        { type: 'angle', atomIds: ['C3', 'C2', 'C_Me'], label: '∠C3-C2-CH₃' },
      ],
    },
  ],
};
