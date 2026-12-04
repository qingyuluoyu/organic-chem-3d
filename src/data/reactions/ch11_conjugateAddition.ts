import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第11章 11.11节：α,β-不饱和醛酮的亲核加成 — 1,2-直接加成 vs 1,4-共轭加成（王积涛教材第 366-369 页）
 * CH2=CH-CHO + R-M -> CH2=CH-CH(OH)R (CH3Li 硬亲核试剂 1,2-加成) / R-CH2-CH2-CHO ((CH3)2CuLi 软亲核试剂 1,4-加成)
 */

type Vec3 = [number, number, number];

function smallMethyl(mPos: Vec3, parentPos: Vec3, prefix: string): Record<string, Vec3> {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const len = Math.hypot(ux, uy, uz) || 1;
  ux /= len;
  uy /= len;
  uz /= len;

  let e1x = 0;
  let e1y = 0;
  let e1z = 1;
  if (Math.abs(uz) > 0.85) {
    e1x = 1;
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
  const rP = 1.0;
  const pt = (a: number): Vec3 => [
    mPos[0] + ux * dA + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rP,
    mPos[1] + uy * dA + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rP,
    mPos[2] + uz * dA + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rP,
  ];

  return {
    [`${prefix}a`]: pt(0),
    [`${prefix}b`]: pt((2 * Math.PI) / 3),
    [`${prefix}c`]: pt((4 * Math.PI) / 3),
  };
}

const ACROLEIN_ATOMS: AtomDef[] = [
  { id: 'C1', element: 'C', label: 'C1 (羰基)' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'H1', element: 'H' },
  { id: 'C2', element: 'C', label: 'C2 (α)' },
  { id: 'H2', element: 'H' },
  { id: 'C3', element: 'C', label: 'C3 (β)' },
  { id: 'H3a', element: 'H' },
  { id: 'H3b', element: 'H' },
];

const HYDRONIUM_ATOMS: AtomDef[] = [
  { id: 'O_w', element: 'O', label: 'H₃O⁺' },
  { id: 'H_w1', element: 'H' },
  { id: 'H_w2', element: 'H', radius: 0.22 },
  { id: 'H_w3', element: 'H', radius: 0.22 },
];

const CH3LI_ATOMS: AtomDef[] = [
  ...ACROLEIN_ATOMS,
  ...HYDRONIUM_ATOMS,
  { id: 'C_me', element: 'C', label: 'CH₃ (δ⁻)' },
  { id: 'Hma', element: 'H', radius: 0.22 },
  { id: 'Hmb', element: 'H', radius: 0.22 },
  { id: 'Hmc', element: 'H', radius: 0.22 },
  { id: 'Li1', element: 'Li', label: 'Li⁺' },
];

const GILMAN_ATOMS: AtomDef[] = [
  ...ACROLEIN_ATOMS,
  ...HYDRONIUM_ATOMS,
  { id: 'Cu1', element: 'Cu', label: 'Cu' },
  { id: 'Li1', element: 'Li', label: 'Li⁺' },
  { id: 'C_me1', element: 'C', label: 'CH₃' },
  { id: 'Hm1a', element: 'H', radius: 0.22 },
  { id: 'Hm1b', element: 'H', radius: 0.22 },
  { id: 'Hm1c', element: 'H', radius: 0.22 },
  { id: 'C_me2', element: 'C' },
  { id: 'Hm2a', element: 'H', radius: 0.22 },
  { id: 'Hm2b', element: 'H', radius: 0.22 },
  { id: 'Hm2c', element: 'H', radius: 0.22 },
];

const ACROLEIN_CH_BONDS = [
  { from: 'C1', to: 'H1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_w', to: 'H_w2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_w', to: 'H_w3', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

function hydroniumStandby(ox = -3.85, oy = 2.45): Record<string, Vec3> {
  return {
    O_w: [ox, oy, 0],
    H_w1: [ox + 0.85, oy - 0.48, 0],
    H_w2: [ox - 0.72, oy - 0.35, 0.58],
    H_w3: [ox - 0.32, oy + 0.82, -0.45],
  };
}

export const ch11ConjugateAddition: ReactionData = {
  id: 'ch11-conjugate-carbonyl',
  chapter: 11,
  textbookSection: '第11章 11.11节',
  title: 'α,β-不饱和醛酮的亲核加成（1,2-直接加成 vs 1,4-共轭加成）',
  equation: 'CH₂=CH-CHO + R-M → CH₂=CH-CH(OH)R (1,2-产物) / R-CH₂-CH₂-CHO (1,4-产物)',
  equationNote: '丙烯醛 + 金属有机试剂 ──▶ 烯丙醇（有机锂 1,2-加成） 或 饱和醛（铜锂试剂 1,4-加成）',
  mechanismType: '羰基亲核加成',
  cameraDistance: 11.2,
  cameraTargetY: 0.25,
  atoms: CH3LI_ATOMS,
  variants: [
    {
      id: 'ch3li-12-addition',
      conditionLabel: '有机锂试剂（CH₃Li）— 1,2-直接亲核加成（硬亲核试剂进攻羰基碳 C1）',
      equation: 'CH₂=CH-CHO + CH₃Li --(1) Et₂O / 2) H₃O⁺)--> CH₂=CH-CH(OH)CH₃',
      equationNote: '丙烯醛 + 甲基锂 ──▶ 3-丁烯-2-醇（1,2-直接加成产物，保留碳碳双键）',
      atoms: CH3LI_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '选择羰基碳', cue: '在共轭链上区分羰基碳 C1 与 β-碳 C3，并观察有机锂面向哪一个。' },
          stageName: '反应物靠近：强极性硬亲核试剂 CH₃Li 对准羰基碳 C1',
          description:
            's-trans 丙烯醛具有四原子共轭 π 体系（C3=C2-C1=O₁），拥有两个亲电位点：带最多正电荷的硬亲电中心羰基碳 C1，以及 LUMO 轨道系数较大的软亲电中心 β-碳 C3。根据 HSAB（软硬酸碱）理论，电荷高度集中的硬亲核试剂 CH₃Li 受库仑电荷控制，优先靠近正电性最强的羰基碳 C1！',
          energy: 46,
          positions: {
            O1: [-1.52, 0, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.86, 0, -0.44],
            H2: [0.94, 0, -1.52],
            C3: [2.02, 0, 0.22],
            H3a: [2.98, 0, -0.28],
            H3b: [2.02, 0, 1.3],

            ...hydroniumStandby(-3.85, 2.45),

            // CH3Li 从右上方严格沿 107.0° Bürgi-Dunitz 角靠近 C1，Li 位于右上方外侧
            C_me: [0.165, 2.245, 0.525],
            ...smallMethyl([0.165, 2.245, 0.525], [-0.46, 0, 0.16], 'Hm'),
            Li1: [1.55, 2.95, 0.25],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Li1', order: 1, style: 'solid', opacity: 0.85 },
            { from: 'C_me', to: 'Hma', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmb', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmc', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C_me', 'Li1'], to: 'C1', type: 'double', activeRange: [0.05, 0.58] },
            { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.08, 0.58] },
          ],
          orbitals: [
            { atomId: 'O1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.5 },
            { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 1.05, opacity: 0.65 },
            { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.85, opacity: 0.5 },
            { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.55 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'C_me'], label: 'C1···CH₃ 距离' },
            { type: 'angle', atomIds: ['C_me', 'C1', 'O1'], label: '107° 进攻角' },
          ],
        },
        {
          t: 0.38,
          teaching: { title: '1,2-加成 ‡', cue: '确认甲基直接与 C1 成键，观察羰基 π 电子移向氧。', kind: 'transition' },
          stageName: '1,2-亲核进攻过渡态 TS1（羰基碳选择性加成）',
          description:
            'C_me–Li 强极性键的成键电子沿 107° Bürgi–Dunitz 轨迹直接进攻羰基碳 C1（弯箭头 [C_me, Li] → C1），C1=O₁ π 键异裂（弯箭头 [C1, O₁] → O₁），右侧 C2=C3 碳碳双键完全保留不受影响！',
          energy: 80,
          positions: {
            O1: [-1.58, 0.32, -0.45],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, -0.35, 1.2],
            C2: [0.86, -0.18, -0.44],
            H2: [0.94, -0.18, -1.52],
            C3: [2.02, -0.18, 0.22],
            H3a: [2.98, -0.18, -0.28],
            H3b: [2.02, -0.18, 1.3],

            ...hydroniumStandby(-3.75, 2.35),

            C_me: [-0.08, 1.72, 0.22],
            ...smallMethyl([-0.08, 1.72, 0.22], [-0.46, 0, 0.16], 'Hm'),
            Li1: [2.55, 0.85, 0.15],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.75 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C_me', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'C_me', to: 'Li1', order: 1, style: 'dashed', opacity: 0.35 },
            { from: 'C_me', to: 'Hma', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmb', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmc', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C_me', 'Li1'], to: 'C1', type: 'double', activeRange: [0.05, 0.58] },
            { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.08, 0.58] },
          ],
          orbitals: [
            { atomId: 'C1', type: 'sp3', axis: [0.22, 0.97, 0], invertPhase: false, scale: 1.0, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'C_me'], label: 'C1···CH₃ 半键' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键保留' },
          ],
        },
        {
          t: 0.65,
          teaching: { title: '锂烷氧化物', cue: '确认新甲基处在原羰基碳上，并检查远端 C=C 是否保留。', kind: 'intermediate' },
          stageName: '锂烷氧化物中间体（不可逆直接加成）',
          description:
            '由于甲基锂加成放热剧烈且不可逆，生成稳定的四面体锂烷氧化物中间体！接下来在第二步后处理中加入稀酸 H₃O⁺ 水解质子化。',
          energy: 40,
          positions: {
            O1: [-1.52, 0.72, -0.35],
            C1: [-0.46, 0, 0.16],
            H1: [-0.55, -0.62, 1.08],
            C2: [0.86, -0.36, -0.44],
            H2: [0.94, -0.36, -1.52],
            C3: [2.02, -0.36, 0.22],
            H3a: [2.98, -0.36, -0.28],
            H3b: [2.02, -0.36, 1.3],

            ...hydroniumStandby(-3.15, 1.85),

            C_me: [-0.18, 1.42, 0.68],
            ...smallMethyl([-0.18, 1.42, 0.68], [-0.46, 0, 0.16], 'Hm'),
            Li1: [3.4, -1.6, 0],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hma', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmb', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmc', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O1', to: 'H_w1', type: 'double', activeRange: [0.68, 0.95] },
            { from: ['O_w', 'H_w1'], to: 'O_w', type: 'double', activeRange: [0.7, 0.95] },
          ],
          orbitals: [
            { atomId: 'O1', type: 'sp3', axis: [-0.8, 0.6, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'C_me'], label: 'C1-CH₃ 单键' },
            { type: 'distance', atomIds: ['O1', 'H_w1'], label: 'O₁⁻···H⁺ 距离' },
          ],
        },
        {
          t: 0.82,
          teaching: { title: '水解质子化 ‡', cue: '看氢怎样移到烷氧基氧，同时定位仍存在的远端双键。', kind: 'transition' },
          stageName: '酸性水解质子化过渡态 TS2',
          description: '烷氧负离子 O₁⁻ 从 H₃O⁺ 夺取质子转化为中性羟基。',
          energy: 50,
          positions: {
            O1: [-1.52, 0.72, -0.35],
            C1: [-0.46, 0, 0.16],
            H1: [-0.55, -0.62, 1.08],
            C2: [0.86, -0.36, -0.44],
            H2: [0.94, -0.36, -1.52],
            C3: [2.02, -0.36, 0.22],
            H3a: [2.98, -0.36, -0.28],
            H3b: [2.02, -0.36, 1.3],

            O_w: [-3.25, 1.95, -0.2],
            H_w1: [-2.28, 1.25, -0.28],
            H_w2: [-3.98, 1.55, 0.32],
            H_w3: [-3.52, 2.82, -0.55],

            C_me: [-0.18, 1.42, 0.68],
            ...smallMethyl([-0.18, 1.42, 0.68], [-0.46, 0, 0.16], 'Hm'),
            Li1: [3.4, -1.6, 0],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'O1', to: 'H_w1', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'dashed', opacity: 0.45 },
            { from: 'C1', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hma', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmb', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmc', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: 'O1', to: 'H_w1', type: 'double', activeRange: [0.68, 0.95] },
            { from: ['O_w', 'H_w1'], to: 'O_w', type: 'double', activeRange: [0.7, 0.95] },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['O1', 'H_w1'], label: 'O₁···H 成键' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '1,2-加成产物', cue: '找出羟基与新增甲基所在的同一碳，再切换共轭加成作对比。' },
          stageName: '1,2-直接加成产物：3-丁烯-2-醇（烯丙型仲醇）',
          description:
            '水解完成，高选择性地得到 1,2-加成产物 3-丁烯-2-醇！硬亲核试剂 RLi 专一性地进攻硬亲电中心 C1，保留了 C2=C3 碳碳双键。切换上方条件查看软亲核试剂二甲基铜锂的 1,4-共轭加成！',
          energy: 14,
          positions: {
            O1: [-1.52, 0.72, -0.35],
            H_w1: [-2.35, 1.18, -0.52],
            C1: [-0.46, 0, 0.16],
            H1: [-0.55, -0.62, 1.08],
            C2: [0.86, -0.36, -0.44],
            H2: [0.94, -0.36, -1.52],
            C3: [2.02, -0.36, 0.22],
            H3a: [2.98, -0.36, -0.28],
            H3b: [2.02, -0.36, 1.3],

            O_w: [-3.75, 2.35, -0.2],
            H_w2: [-4.48, 1.95, 0.32],
            H_w3: [-4.02, 3.22, -0.55],

            C_me: [-0.18, 1.42, 0.68],
            ...smallMethyl([-0.18, 1.42, 0.68], [-0.46, 0, 0.16], 'Hm'),
            Li1: [3.4, -1.6, 0],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'O1', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C_me', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hma', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmb', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me', to: 'Hmc', order: 1, style: 'solid', opacity: 1 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'C_me'], label: 'C1-CH₃ 单键' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
          ],
        },
      ],
    },
    {
      id: 'gilman-14-addition',
      conditionLabel: '二甲基铜锂（(CH₃)₂CuLi，Gilman 试剂）— 1,4-共轭加成（软亲核试剂进攻 β-碳 C3）',
      equation: 'CH₂=CH-CHO + (CH₃)₂CuLi --(1) Et₂O / 2) H₃O⁺)--> CH₃CH₂CH₂CHO',
      equationNote: '丙烯醛 + 二甲基铜锂 ──▶ 丁醛（1,4-共轭加成 / 迈克尔型加成产物）',
      atoms: GILMAN_ATOMS,
      keyframes: [
        {
          t: 0.0,
          teaching: { title: '选择 β-碳', cue: '找到离羰基较远的烯碳 C3，观察铜锂试剂朝向这一个位置。' },
          stageName: '反应物靠近：软亲核试剂 (CH₃)₂CuLi 对准软亲电位点 β-碳 C3',
          description:
            '二烷基铜锂（Gilman 试剂）中 C–Cu 键极性远小于 C–Li 键，且铜拥有易极化的 3d 电子，属于典型的「软亲核试剂」！受前线分子轨道（HOMO–LUMO）相互作用主导，它选择性地从右下方靠近共轭体系末端软亲电中心 β-碳 C3。',
          energy: 46,
          positions: {
            O1: [-1.52, 0, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.86, 0, -0.44],
            H2: [0.94, 0, -1.52],
            C3: [2.02, 0, 0.22],
            H3a: [2.98, 0, -0.28],
            H3b: [2.02, 0, 1.3],

            ...hydroniumStandby(-3.85, 2.45),

            C_me1: [2.35, -1.98, 0.22],
            ...smallMethyl([2.35, -1.98, 0.22], [3.65, -2.65, 0.22], 'Hm1'),
            Cu1: [3.65, -2.65, 0.22],
            C_me2: [4.95, -3.32, 0.22],
            ...smallMethyl([4.95, -3.32, 0.22], [3.65, -2.65, 0.22], 'Hm2'),
            Li1: [2.85, -3.55, -0.95],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cu1', to: 'C_me1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cu1', to: 'C_me2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C_me1', 'Cu1'], to: 'C3', type: 'double', activeRange: [0.05, 0.52] },
            { from: ['C3', 'C2'], to: ['C2', 'C1'], type: 'double', activeRange: [0.07, 0.52] },
            { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.09, 0.52] },
          ],
          orbitals: [
            { atomId: 'C3', type: 'p', axis: [0, -1, 0], invertPhase: false, scale: 1.15, opacity: 0.72 },
            { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: true, scale: 0.85, opacity: 0.5 },
            { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.55 },
            { atomId: 'O1', type: 'pi', axis: [0, 1, 0], invertPhase: true, scale: 0.85, opacity: 0.5 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'C_me1'], label: 'C3(β)···CH₃ 距离' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 双键' },
          ],
        },
        {
          t: 0.34,
          teaching: { title: '1,4-加成 ‡', cue: '沿共轭链跟踪三处电子位移，确认新的 C–C 键在 β 位形成。', kind: 'transition' },
          stageName: '1,4-共轭加成过渡态 TS1（电子沿共轭链传至羰基氧）',
          description:
            '三条双电子弯箭头沿共轭链协同传递：甲基转移至端基 β-碳 C3（[C_me1, Cu] → C3），π 电子向内移动形成 C2=C1 双键（[C3, C2] → [C2, C1]），并将负电荷推向电负性最大的羰基氧 O₁（[C1, O₁] → O₁）！中性副产物 CH₃Cu 退向右下外围。',
          energy: 78,
          positions: {
            O1: [-1.56, 0.15, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.86, 0, -0.44],
            H2: [0.94, 0, -1.52],
            C3: [2.05, 0, 0.22],
            H3a: [2.95, 0.42, -0.25],
            H3b: [2.02, 0.42, 1.26],

            ...hydroniumStandby(-3.65, 2.25),

            C_me1: [2.25, -1.62, 0.22],
            ...smallMethyl([2.25, -1.62, 0.22], [2.05, 0, 0.22], 'Hm1'),
            Cu1: [3.85, -2.75, 0.22],
            C_me2: [5.15, -3.42, 0.22],
            ...smallMethyl([5.15, -3.42, 0.22], [3.85, -2.75, 0.22], 'Hm2'),
            Li1: [-2.45, 1.25, -0.95],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.75 },
            { from: 'C1', to: 'C2', order: 2, style: 'dashed', opacity: 0.8 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C_me1', order: 1, style: 'dashed', opacity: 0.68 },
            { from: 'Cu1', to: 'C_me1', order: 1, style: 'dashed', opacity: 0.42 },
            { from: 'Cu1', to: 'C_me2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2c', order: 1, style: 'solid', opacity: 1 },
          ],
          arrows: [
            { from: ['C_me1', 'Cu1'], to: 'C3', type: 'double', activeRange: [0.05, 0.52] },
            { from: ['C3', 'C2'], to: ['C2', 'C1'], type: 'double', activeRange: [0.07, 0.52] },
            { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.09, 0.52] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
            { atomId: 'O1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.62 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C3', 'C_me1'], label: 'C3···CH₃ 成键' },
            { type: 'distance', atomIds: ['C1', 'C2'], label: 'C1=C2 新双键' },
          ],
        },
        {
          t: 0.58,
          teaching: { title: '共轭烯醇盐', cue: '找出新增甲基的连接点，观察原羰基与邻位双键的变化。', kind: 'intermediate' },
          stageName: '共轭烯醇负离子中间体 (Enolate Intermediate)',
          description:
            '生成共振稳定的烯醇负离子中间体 CH₃CH₂-CH=CH-O⁻！此时形式上是甲基加在 C3、负电荷落在 O₁ 的 1,4-加成物；后处理加入稀酸 H₃O⁺ 准备进行质子化与烯醇—醛互变异构。',
          energy: 42,
          positions: {
            O1: [-1.58, 0.18, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.86, 0, -0.44],
            H2: [0.94, 0, -1.52],
            C3: [2.1, 0, 0.22],
            H3a: [2.88, 0.62, -0.22],
            H3b: [2.02, 0.58, 1.15],

            ...hydroniumStandby(-2.85, 1.85),

            C_me1: [2.52, -1.42, 0.55],
            ...smallMethyl([2.52, -1.42, 0.55], [2.1, 0, 0.22], 'Hm1'),
            Cu1: [4.15, -2.85, 0.22],
            C_me2: [5.45, -3.52, 0.22],
            ...smallMethyl([5.45, -3.52, 0.22], [4.15, -2.85, 0.22], 'Hm2'),
            Li1: [-2.65, -1.65, -0.85],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'O_w', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C_me1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cu1', to: 'C_me2', order: 1, style: 'solid', opacity: 0.8 },
            { from: 'C_me1', to: 'Hm1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2a', order: 1, style: 'solid', opacity: 0.8 },
            { from: 'C_me2', to: 'Hm2b', order: 1, style: 'solid', opacity: 0.8 },
            { from: 'C_me2', to: 'Hm2c', order: 1, style: 'solid', opacity: 0.8 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'H_w1', type: 'double', activeRange: [0.62, 0.94] },
            { from: 'O1', to: ['C1', 'O1'], type: 'double', activeRange: [0.62, 0.94] },
          ],
          orbitals: [
            { atomId: 'O1', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.05, opacity: 0.65 },
            { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.12, opacity: 0.72 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'C2'], label: '烯醇 C1=C2 双键' },
            { type: 'distance', atomIds: ['C3', 'C_me1'], label: 'C3-CH₃ 新键' },
          ],
        },
        {
          t: 0.8,
          teaching: { title: '质子化与互变 ‡', cue: '跟踪质子进入的位置及 C=O 重新形成的过程。', kind: 'transition' },
          stageName: '烯醇质子化与互变异构过渡态 TS2（H⁺ 上方圆弧转移）',
          description:
            '烯醇不稳定（C=O 双键键能远高于 C=C 双键），在酸水中迅速互变异构为饱和醛：质子经分子平面正上方（+Y = +1.45 Å）圆弧走廊转移至 α-碳 C2，同时 O₁ 孤对电子回流重建 C1=O₁ 羰基双键！',
          energy: 58,
          positions: {
            O1: [-1.52, 0.08, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.86, 0, -0.44],
            H2: [0.94, -0.42, -1.48],
            C3: [2.1, 0, 0.22],
            H3a: [2.88, 0.62, -0.22],
            H3b: [2.02, 0.58, 1.15],

            // 质子 H_w1 经分子正上方 (+Y = +1.42 Å) 绕行向 C2 转移，严禁穿过 C1=C2 键！
            H_w1: [0.32, 1.42, -0.35],
            O_w: [-2.45, 2.55, -0.2],
            H_w2: [-3.22, 2.22, 0.32],
            H_w3: [-2.72, 3.42, -0.55],

            C_me1: [2.52, -1.42, 0.55],
            ...smallMethyl([2.52, -1.42, 0.55], [2.1, 0, 0.22], 'Hm1'),
            Cu1: [4.25, -2.95, 0.22],
            C_me2: [5.55, -3.62, 0.22],
            ...smallMethyl([5.55, -3.62, 0.22], [4.25, -2.95, 0.22], 'Hm2'),
            Li1: [-2.85, -1.85, -0.85],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.85 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'H_w1', order: 1, style: 'dashed', opacity: 0.65 },
            { from: 'C3', to: 'C_me1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cu1', to: 'C_me2', order: 1, style: 'solid', opacity: 0.75 },
            { from: 'C_me1', to: 'Hm1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2a', order: 1, style: 'solid', opacity: 0.75 },
            { from: 'C_me2', to: 'Hm2b', order: 1, style: 'solid', opacity: 0.75 },
            { from: 'C_me2', to: 'Hm2c', order: 1, style: 'solid', opacity: 0.75 },
          ],
          arrows: [
            { from: ['C1', 'C2'], to: 'H_w1', type: 'double', activeRange: [0.62, 0.94] },
            { from: 'O1', to: ['C1', 'O1'], type: 'double', activeRange: [0.62, 0.94] },
          ],
          orbitals: [
            { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'H_w1'], label: 'C2···H⁺ 成键' },
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1=O₁ 重建' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '1,4-加成产物', cue: '确认醛羰基恢复，并检查原来的烯键是否仍然存在。' },
          stageName: '1,4-共轭加成产物：正丁醛 (CH₃CH₂CH₂CHO)',
          description:
            '互变异构完成！生成饱和醛——正丁醛：甲基连接在 β-碳 C3 上，α-碳 C2 结合一个氢原子变为 sp³ 亚甲基，羰基 C1=O₁ 重新恢复平面双键（总结果等效于在 C2=C3 双键两端发生加成，故亦称共轭加成 / Michael 型加成）。',
          energy: 14,
          positions: {
            O1: [-1.52, 0, -0.48],
            C1: [-0.46, 0, 0.16],
            H1: [-0.52, 0, 1.24],
            C2: [0.88, 0, -0.48],
            H2: [0.92, -0.86, -1.16],
            H_w1: [0.92, 0.88, -1.14],
            C3: [2.1, 0, 0.42],
            H3a: [2.92, 0.52, -0.08],
            H3b: [1.92, 0.58, 1.34],

            O_w: [-3.45, 2.65, -0.2],
            H_w2: [-4.22, 2.32, 0.32],
            H_w3: [-3.72, 3.52, -0.55],

            C_me1: [2.52, -1.42, 0.75],
            ...smallMethyl([2.52, -1.42, 0.75], [2.1, 0, 0.42], 'Hm1'),
            Cu1: [4.35, -2.95, 0.22],
            C_me2: [5.65, -3.62, 0.22],
            ...smallMethyl([5.65, -3.62, 0.22], [4.35, -2.95, 0.22], 'Hm2'),
            Li1: [-2.95, -1.95, -0.85],
          },
          bonds: [
            ...ACROLEIN_CH_BONDS,
            { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'H_w1', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C_me1', order: 1, style: 'solid', opacity: 1 },
            { from: 'Cu1', to: 'C_me2', order: 1, style: 'solid', opacity: 0.7 },
            { from: 'C_me1', to: 'Hm1a', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1b', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me1', to: 'Hm1c', order: 1, style: 'solid', opacity: 1 },
            { from: 'C_me2', to: 'Hm2a', order: 1, style: 'solid', opacity: 0.7 },
            { from: 'C_me2', to: 'Hm2b', order: 1, style: 'solid', opacity: 0.7 },
            { from: 'C_me2', to: 'Hm2c', order: 1, style: 'solid', opacity: 0.7 },
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C1', 'O1'], label: 'C1=O 醛羰基' },
            { type: 'distance', atomIds: ['C3', 'C_me1'], label: 'C3-CH₃ 新键' },
            { type: 'angle', atomIds: ['H2', 'C2', 'H_w1'], label: 'C2(sp³) H-C-H' },
          ],
        },
      ],
    },
  ],
};
