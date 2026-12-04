import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第10章 10.6节：不对称环氧化合物的酸/碱催化开环 — 双条件 variants 对照（王积涛教材第 309-311 页）
 * 2-甲基环氧乙烷 + CH3OH -> 1-甲氧基-2-丙醇 (碱催化, 进攻位阻小的 C3) / 2-甲氧基-1-丙醇 (酸催化, 进攻带正电荷多的 C2)
 */

type Vec3 = [number, number, number];

function methoxyGroup(
  oPos: Vec3,
  dirC: Vec3,
  cId: string,
  hPrefix: string
): Record<string, Vec3> {
  const len = Math.hypot(dirC[0], dirC[1], dirC[2]) || 1;
  const ux = dirC[0] / len;
  const uy = dirC[1] / len;
  const uz = dirC[2] / len;
  const cx = oPos[0] + ux * 1.42;
  const cy = oPos[1] + uy * 1.42;
  const cz = oPos[2] + uz * 1.42;

  // 正交基用于 3 个甲基氢
  let e1x = 0;
  let e1y = 0;
  let e1z = 1;
  if (Math.abs(uz) > 0.85) {
    e1x = 1;
    e1y = 0;
    e1z = 0;
  }
  const dot = e1x * ux + e1y * uy + e1z * uz;
  e1x -= dot * ux;
  e1y -= dot * uy;
  e1z -= dot * uz;
  const l1 = Math.hypot(e1x, e1y, e1z) || 1;
  e1x /= l1;
  e1y /= l1;
  e1z /= l1;

  const e2x = uy * e1z - uz * e1y;
  const e2y = uz * e1x - ux * e1z;
  const e2z = ux * e1y - uy * e1x;

  const dA = 0.36;
  const rP = 1.01;
  const pt = (a: number): Vec3 => [
    cx + ux * dA + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rP,
    cy + uy * dA + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rP,
    cz + uz * dA + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rP,
  ];

  return {
    [cId]: [cx, cy, cz],
    [`${hPrefix}a`]: pt(0),
    [`${hPrefix}b`]: pt((2 * Math.PI) / 3),
    [`${hPrefix}c`]: pt((4 * Math.PI) / 3),
  };
}

const EPOXIDE_CORE_ATOMS: AtomDef[] = [
  { id: 'C2', element: 'C', label: 'C2 (仲碳)' },
  { id: 'C3', element: 'C', label: 'C3 (端碳)' },
  { id: 'O_ep', element: 'O', label: 'O' },
  { id: 'C_Me', element: 'C', label: 'CH₃' },
  { id: 'H2', element: 'H' },
  { id: 'H3a', element: 'H' },
  { id: 'H3b', element: 'H' },
  { id: 'Hma', element: 'H', radius: 0.22 },
  { id: 'Hmb', element: 'H', radius: 0.22 },
  { id: 'Hmc', element: 'H', radius: 0.22 },
];

const EPOXIDE_CH_BONDS = [
  { from: 'C2', to: 'C3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'C_Me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hmb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_Me', to: 'Hmc', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const BASE_ATOMS: AtomDef[] = [
  ...EPOXIDE_CORE_ATOMS,
  // 亲核试剂 CH3O_nuc⁻
  { id: 'O_nuc', element: 'O', label: 'CH₃O⁻' },
  { id: 'Cn1', element: 'C' },
  { id: 'Hn1a', element: 'H', radius: 0.22 },
  { id: 'Hn1b', element: 'H', radius: 0.22 },
  { id: 'Hn1c', element: 'H', radius: 0.22 },
  // 溶剂分子 CH3OH
  { id: 'O_sol', element: 'O' },
  { id: 'H_sol', element: 'H' },
  { id: 'Cs1', element: 'C' },
  { id: 'Hs1a', element: 'H', radius: 0.22 },
  { id: 'Hs1b', element: 'H', radius: 0.22 },
  { id: 'Hs1c', element: 'H', radius: 0.22 },
];

const ACID_ATOMS: AtomDef[] = [
  ...EPOXIDE_CORE_ATOMS,
  { id: 'H_cat', element: 'H', label: 'H⁺' },
  { id: 'O_nuc', element: 'O', label: 'CH₃OH' },
  { id: 'H_nuc', element: 'H' },
  { id: 'Cn1', element: 'C' },
  { id: 'Hn1a', element: 'H', radius: 0.22 },
  { id: 'Hn1b', element: 'H', radius: 0.22 },
  { id: 'Hn1c', element: 'H', radius: 0.22 },
];

export const ch10EpoxideRingOpening: ReactionData = {
  id: 'ch10-epoxide-ring-opening',
  chapter: 10,
  textbookSection: '第10章 10.6节',
  title: '不对称环氧化合物的酸/碱催化区域选择性开环',
  equation: '2-甲基环氧乙烷 + CH₃OH → 1-甲氧基-2-丙醇 (碱催化) / 2-甲氧基-1-丙醇 (酸催化)',
  equationNote: '氧化丙烯 + 甲醇 ──▶ 1-甲氧基-2-丙醇（碱控位阻） 或 2-甲氧基-1-丙醇（酸控电子）',
  mechanismType: '亲核取代与消除',
  cameraDistance: 10.5,
  cameraTargetY: 0.15,
  atoms: BASE_ATOMS,
  variants: [
    {
      id: 'base-steric',
      conditionLabel: '碱性条件（CH₃O⁻ / CH₃OH）— 空间位阻控制（SN2 进攻位阻小的 C3）',
      equation: '2-甲基环氧乙烷 + CH₃OH --(CH₃O⁻)--> CH₃CH(OH)-CH₂OCH₃ (进攻端碳 C3)',
      equationNote: '2-甲基环氧乙烷 + 甲醇 ──▶ 1-甲氧基-2-丙醇（SN2 进攻位阻较小伯碳）',
      atoms: BASE_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '碱性进攻方向', cue: '辨认环氧的两个碳，观察甲氧基是否朝向取代较少的 C3。' },
          stageName: '反应物靠近：强亲核试剂 CH₃O⁻ 对准位阻小的端碳 C3',
          description:
            '在碱性/强亲核条件下，环氧氧未经质子化，属于典型 SN2 双分子亲核取代机理！区域选择性由空间位阻主导：CH₃O⁻ 优先从右侧取代基较少、空间位阻最小的伯碳 C3 下方背面（-Y）接近。',
          energy: 44,
          positions: {
            C2: [-0.74, 0, 0],
            C3: [0.74, 0, 0],
            O_ep: [0, 1.24, 0],
            C_Me: [-1.52, -0.45, 1.18],
            ...methoxyGroup([-0.74, 0, 0], [-0.78, -0.45, 1.18], 'C_Me', 'Hm'),
            H2: [-1.28, -0.42, -0.88],
            H3a: [1.32, -0.42, 0.88],
            H3b: [1.32, -0.42, -0.88],

            O_nuc: [2.15, -1.95, 0],
            ...methoxyGroup([2.15, -1.95, 0], [0.9, -0.5, 0], 'Cn1', 'Hn1'),

            O_sol: [-2.15, 2.55, 0],
            H_sol: [-1.32, 2.02, 0],
            ...methoxyGroup([-2.15, 2.55, 0], [-0.9, 0.5, 0], 'Cs1', 'Hs1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'H_sol', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'Cs1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O_nuc', to: 'C3', type: 'double', activeRange: [0.05, 0.68] },
            { from: ['C3', 'O_ep'], to: 'O_ep', type: 'double', activeRange: [0.08, 0.68] },
          ],
          orbitals: [
            { atomId: 'O_nuc', type: 'sp3', axis: [-0.65, 0.75, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'O_nuc'], label: 'C3···OCH₃⁻ 距离' },
            { type: 'angle', atomIds: ['C2', 'O_ep', 'C3'], label: '环氧角张力' },
          ],
        },
        {
          t: 0.45,
          teaching: { title: '碱性背面开环 ‡', cue: '从 C3 的新键追踪进入方向，同时找出正在断开的 C3–O 键。', kind: 'transition' },
          stageName: 'SN2 协同开环过渡态 TS1（C3 背面进攻与伞状翻转）',
          description:
            '释放约 114 kJ/mol 三元环张力驱动不良离去基团 RO⁻ 开环！CH₃O⁻ 从下方进攻 C3，同时 C3-O 键异裂（两条双电子弯箭头同步流动），C3 上的两个氢原子同步向上方（+Y）发生瓦尔登伞状翻转！',
          energy: 84,
          positions: {
            C2: [-0.75, 0, 0],
            C3: [0.76, 0, 0],
            O_ep: [-0.42, 1.32, 0],
            ...methoxyGroup([-0.75, 0, 0], [-0.78, -0.45, 1.18], 'C_Me', 'Hm'),
            H2: [-1.28, -0.42, -0.88],
            // H3a, H3b 向上展平翻转，避开下方 O_nuc
            H3a: [1.38, 0.18, 0.9],
            H3b: [1.38, 0.18, -0.9],

            O_nuc: [1.58, -1.62, 0],
            ...methoxyGroup([1.58, -1.62, 0], [0.92, -0.42, 0], 'Cn1', 'Hn1'),

            O_sol: [-2.05, 2.45, 0],
            H_sol: [-1.22, 1.92, 0],
            ...methoxyGroup([-2.05, 2.45, 0], [-0.9, 0.5, 0], 'Cs1', 'Hs1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'O_ep', order: 1, style: 'dashed', opacity: 0.48 },
            { from: 'C3', to: 'O_nuc', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'H_sol', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'Cs1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O_nuc', to: 'C3', type: 'double', activeRange: [0.05, 0.68] },
            { from: ['C3', 'O_ep'], to: 'O_ep', type: 'double', activeRange: [0.08, 0.68] },
          ],
          orbitals: [
            { atomId: 'C3', type: 'p', axis: [0.35, -0.93, 0], invertPhase: true, scale: 1.08, opacity: 0.65 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'O_nuc'], label: 'C3···O 成键' },
            { type: 'distance', atomIds: ['C3', 'O_ep'], label: 'C3···O 开环' },
          ],
        },
        {
          t: 0.74,
          teaching: { title: '烷氧负离子', cue: '找出仍与 C2 相连的环氧氧，以及已接到 C3 的甲氧基。', kind: 'intermediate' },
          stageName: '烷氧负离子中间体 (Alkoxide Ion)',
          description:
            'C3–OCH₃ 键在右下方形成，开环后的烷氧负离子 O⁻ 停留在左侧 C2 上方（+Y），紧接着从溶剂甲醇分子夺取质子。',
          energy: 42,
          positions: {
            C2: [-0.76, 0, 0],
            C3: [0.77, 0, 0],
            O_ep: [-1.18, 1.36, 0],
            ...methoxyGroup([-0.76, 0, 0], [-0.72, -0.58, 1.15], 'C_Me', 'Hm'),
            H2: [-1.22, -0.55, -0.86],
            H3a: [1.26, 0.62, 0.88],
            H3b: [1.26, 0.62, -0.88],

            O_nuc: [1.28, -1.32, 0],
            ...methoxyGroup([1.28, -1.32, 0], [0.95, -0.3, 0], 'Cn1', 'Hn1'),

            O_sol: [-2.65, 2.45, 0],
            H_sol: [-1.85, 1.88, 0],
            ...methoxyGroup([-2.65, 2.45, 0], [-0.9, 0.45, 0], 'Cs1', 'Hs1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'O_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'H_sol', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'Cs1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O_ep', to: 'H_sol', type: 'double', activeRange: [0.75, 0.96] },
            { from: ['O_sol', 'H_sol'], to: 'O_sol', type: 'double', activeRange: [0.77, 0.96] },
          ],
          orbitals: [
            { atomId: 'O_ep', type: 'sp3', axis: [-0.7, 0.7, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'O_nuc'], label: 'C3-OCH₃ 键长' },
            { type: 'distance', atomIds: ['O_ep', 'H_sol'], label: 'O⁻···H 距离' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '碱性路径产物', cue: '确认羟基留在 C2、甲氧基连在 C3，再切换酸性路径比较。' },
          stageName: '碱催化产物：1-甲氧基-2-丙醇（亲核基连在位阻小的 C3）',
          description:
            '质子转移完成并再生催化剂 CH₃O⁻！最终得到反式开环产物 1-甲氧基-2-丙醇：甲氧基连接在取代基较少的伯碳 C3 上，仲碳 C2 保留构型成为仲醇羟基。切换上方条件对比酸催化的相反区域选择性！',
          energy: 14,
          positions: {
            C2: [-0.76, 0, 0],
            C3: [0.77, 0, 0],
            O_ep: [-1.22, 1.35, 0],
            H_sol: [-2.16, 1.42, 0],
            ...methoxyGroup([-0.76, 0, 0], [-0.72, -0.58, 1.15], 'C_Me', 'Hm'),
            H2: [-1.22, -0.55, -0.86],
            H3a: [1.26, 0.62, 0.88],
            H3b: [1.26, 0.62, -0.88],

            O_nuc: [1.28, -1.32, 0],
            ...methoxyGroup([1.28, -1.32, 0], [0.95, -0.3, 0], 'Cn1', 'Hn1'),

            O_sol: [-3.25, 2.75, 0],
            ...methoxyGroup([-3.25, 2.75, 0], [-0.9, 0.45, 0], 'Cs1', 'Hs1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_ep', to: 'H_sol', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'O_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_sol', to: 'Cs1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cs1', to: 'Hs1c', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'O_nuc'], label: 'C3-OCH₃ 新键' },
            { type: 'distance', atomIds: ['C2', 'O_ep'], label: 'C2-OH 键长' },
          ],
        },
      ],
    },
    {
      id: 'acid-electronic',
      conditionLabel: '酸性条件（H⁺ / CH₃OH）— 电子效应控制（质子化后背面进攻取代基多的 C2）',
      equation: '2-甲基环氧乙烷 + CH₃OH --(H⁺)--> CH₃CH(OCH₃)-CH₂OH (进攻仲碳 C2)',
      equationNote: '2-甲基环氧乙烷 + 甲醇 ──▶ 2-甲氧基-1-丙醇（质子化后进攻带正电较多仲碳）',
      atoms: ACID_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '酸催化开始', cue: '先观察质子靠近环氧氧，再确认甲醇位于偏向哪一个环碳的方向。' },
          stageName: '反应物靠近：催化质子 H⁺ 靠近环氧氧，甲醇位于 C2 背面',
          description:
            '在酸催化条件下，环氧氧先发生质子化；中性弱亲核试剂 CH₃OH 位于左侧仲碳 C2 下方背面等候进攻。',
          energy: 44,
          positions: {
            C2: [-0.74, 0, 0],
            C3: [0.74, 0, 0],
            O_ep: [0, 1.24, 0],
            H_cat: [0, 2.48, 0],
            ...methoxyGroup([-0.74, 0, 0], [-0.78, -0.45, 1.18], 'C_Me', 'Hm'),
            H2: [-1.28, -0.42, -0.88],
            H3a: [1.32, -0.42, 0.88],
            H3b: [1.32, -0.42, -0.88],

            O_nuc: [-2.15, -2.05, 0],
            H_nuc: [-2.98, -1.58, 0],
            ...methoxyGroup([-2.15, -2.05, 0], [-0.55, -0.85, 0], 'Cn1', 'Hn1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'H_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [{ from: 'O_ep', to: 'H_cat', type: 'double', activeRange: [0.03, 0.25] }],
          orbitals: [
            { atomId: 'O_ep', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'O_ep'], label: 'C2-O 键长' },
            { type: 'distance', atomIds: ['C3', 'O_ep'], label: 'C3-O 键长' },
          ],
        },
        {
          t: 0.28,
          teaching: { title: '质子化环氧', cue: '找出氧新连上的 H，比较两根环内 C–O 键。', kind: 'intermediate' },
          stageName: '质子化环状钅羊盐中间体（C2-O⁺ 键拉长弱化 · 类碳正离子特征）',
          description:
            '环氧氧质子化形成桥式钅羊盐（-O⁺H-）！由于取代基较多的仲碳 C2 更能通过给电子诱导与超共轭稳定正电荷，C2-O⁺ 键显著拉长弱化（1.76 Å vs C3-O⁺ 1.45 Å），C2 带上显著的部分正电荷（δ⁺⁺），使反应过渡态带有浓厚的 SN1 电子效应特征！',
          energy: 54,
          positions: {
            C2: [-0.82, 0, 0],
            C3: [0.74, 0, 0],
            O_ep: [0.22, 1.38, 0],
            H_cat: [0.42, 2.32, 0],
            ...methoxyGroup([-0.82, 0, 0], [-0.78, -0.25, 1.2], 'C_Me', 'Hm'),
            H2: [-1.32, -0.22, -0.9],
            H3a: [1.32, -0.45, 0.88],
            H3b: [1.32, -0.45, -0.88],

            O_nuc: [-1.85, -1.88, 0],
            H_nuc: [-2.72, -1.48, 0],
            ...methoxyGroup([-1.85, -1.88, 0], [-0.45, -0.9, 0], 'Cn1', 'Hn1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'dashed', opacity: 0.72 },
            { from: 'C3', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_ep', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'H_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O_nuc', to: 'C2', type: 'double', activeRange: [0.32, 0.82] },
            { from: ['C2', 'O_ep'], to: 'O_ep', type: 'double', activeRange: [0.35, 0.82] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'p', axis: [-0.35, -0.93, 0], invertPhase: false, scale: 1.05, opacity: 0.62 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'O_ep'], label: '弱化 C2···O⁺' },
            { type: 'distance', atomIds: ['C3', 'O_ep'], label: '紧密 C3-O⁺' },
          ],
        },
        {
          t: 0.62,
          teaching: { title: '酸性背面开环 ‡', cue: '沿箭头追踪甲醇进攻 C2，并观察同一侧的 C2–O 键离开。', kind: 'transition' },
          stageName: '背面亲核开环过渡态 TS2（电子效应主导进攻 C2 + 构型翻转）',
          description:
            '尽管 C2 空间位阻较大，但电子效应占绝对主导！甲醇孤对电子从下方背面进攻正电性最强的 C2（弯箭头 O_nuc → C2），同时 C2-O 键彻底断裂；因为仍具桥环屏蔽，C2 依然发生 100% 背面进攻瓦尔登翻转（甲基与 H2 同步向上方 +Y 翻转）！',
          energy: 76,
          positions: {
            C2: [-0.78, 0, 0],
            C3: [0.76, 0, 0],
            O_ep: [0.88, 1.38, 0],
            H_cat: [1.78, 1.65, 0],
            // C_Me 与 H2 向上 (+Y) 翻转，彻底避开下方的甲醇
            ...methoxyGroup([-0.78, 0, 0], [-0.78, 0.35, 1.18], 'C_Me', 'Hm'),
            H2: [-1.32, 0.32, -0.88],
            H3a: [1.28, -0.52, 0.88],
            H3b: [1.28, -0.52, -0.88],

            O_nuc: [-1.42, -1.62, 0],
            H_nuc: [-2.35, -1.48, 0],
            ...methoxyGroup([-1.42, -1.62, 0], [-0.25, -0.96, 0], 'Cn1', 'Hn1'),
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C2', to: 'O_ep', order: 1, style: 'dashed', opacity: 0.35 },
            { from: 'C3', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_ep', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O_nuc', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'O_nuc', to: 'H_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O_nuc', to: 'C2', type: 'double', activeRange: [0.32, 0.82] },
            { from: ['C2', 'O_ep'], to: 'O_ep', type: 'double', activeRange: [0.35, 0.82] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'p', axis: [-0.28, -0.96, 0], invertPhase: true, scale: 1.12, opacity: 0.68 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'O_nuc'], label: 'C2···O 成键' },
            { type: 'distance', atomIds: ['C2', 'O_ep'], label: 'C2···O 断键' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '酸性路径产物', cue: '确认甲氧基连在 C2、羟基留在 C3，并和碱性产物对照。' },
          stageName: '酸催化产物：2-甲氧基-1-丙醇（亲核基连在取代基多的 C2）',
          description:
            '脱去质子再生 H⁺ 催化剂，生成 2-甲氧基-1-丙醇！甲氧基连接在取代基较多的仲碳 C2 上（且 C2 构型翻转），伯碳 C3 上保留伯醇羟基——区域选择性与碱催化完全相反，立体化学同为反式开环！',
          energy: 14,
          positions: {
            C2: [-0.76, 0, 0],
            C3: [0.77, 0, 0],
            O_ep: [1.22, 1.35, 0],
            H_cat: [2.16, 1.42, 0],
            // C_Me 与 H2 完成向上翻转成 109.5° 四面体
            ...methoxyGroup([-0.76, 0, 0], [-0.72, 0.62, 1.15], 'C_Me', 'Hm'),
            H2: [-1.22, 0.58, -0.86],
            H3a: [1.26, -0.58, 0.88],
            H3b: [1.26, -0.58, -0.88],

            O_nuc: [-1.25, -1.34, 0],
            ...methoxyGroup([-1.25, -1.34, 0], [-0.25, -0.96, 0], 'Cn1', 'Hn1'),
            // 再生的催化质子在左下方外围
            H_nuc: [-3.15, -2.15, 0],
          },
          bonds: [
            ...EPOXIDE_CH_BONDS,
            { from: 'C3', to: 'O_ep', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_ep', to: 'H_cat', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'O_nuc', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_nuc', to: 'Cn1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cn1', to: 'Hn1c', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'O_nuc'], label: 'C2-OCH₃ 新键' },
            { type: 'distance', atomIds: ['C3', 'O_ep'], label: 'C3-OH 键长' },
          ],
        },
      ],
    },
  ],
};
