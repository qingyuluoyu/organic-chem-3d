import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第15章 15.4节：羧酸衍生物亲核酰基取代反应 — 乙酰氯与甲氧负离子的加成-消除机理
 * CH3COCl + CH3O⁻ → [CH3C(O⁻)(OCH3)Cl] → CH3COOCH3 + Cl⁻
 *
 * 严格呈现双峰势能面曲线与轨道立体细节（全程精确守恒 11 个原子）：
 * - #1 反应物态：CH₃O⁻ 孤对电子 (HOMO) 对准乙酰氯羰基 π* 反键轨道
 * - #2 第一过渡态 TS₁‡：沿约 107° Bürgi–Dunitz 钝角轨迹亲核进攻
 * - #3 sp³ 四面体中间体：处于两个过渡态之间的真实势能低谷（区别于一步协同 SN2！）
 * - #4 第二过渡态 TS₂‡：烷氧负离子孤对回流恢复 C=O π 键，推离弱碱性 Cl⁻
 * - #5 产物态：生成共振稳定的平面乙酸甲酯与游离 Cl⁻
 */

type Vec3 = [number, number, number];

function methylH(mPos: Vec3, parentPos: Vec3, prefix: string): Record<string, Vec3> {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const len = Math.hypot(ux, uy, uz) || 1;
  ux /= len;
  uy /= len;
  uz /= len;

  let e1x = 0;
  let e1y = 1;
  let e1z = 0;
  if (Math.abs(uy) > 0.9) {
    e1x = 1;
    e1y = 0;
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

const STATIC_BONDS = [
  { from: 'C1', to: 'C2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_me', to: 'C_me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_ma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'H_mc', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  // 乙酰氯 CH3COCl
  { id: 'C1', element: 'C', label: '酰基C' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'Cl1', element: 'Cl', label: 'Cl' },
  { id: 'C2', element: 'C', label: 'CH₃' },
  { id: 'H2a', element: 'H', radius: 0.22 },
  { id: 'H2b', element: 'H', radius: 0.22 },
  { id: 'H2c', element: 'H', radius: 0.22 },

  // 亲核试剂甲氧负离子 CH3O⁻
  { id: 'O_me', element: 'O', label: 'CH₃O⁻' },
  { id: 'C_me', element: 'C' },
  { id: 'H_ma', element: 'H', radius: 0.22 },
  { id: 'H_mb', element: 'H', radius: 0.22 },
  { id: 'H_mc', element: 'H', radius: 0.22 },
];

export const ch15AcylSubstitution: ReactionData = {
  id: 'ch15-acyl-substitution',
  chapter: 15,
  textbookSection: '第15章 15.4节',
  title: '羧酸衍生物亲核酰基取代（乙酰氯 + CH₃O⁻）',
  equation: 'CH₃COCl + CH₃O⁻ → [CH₃C(O⁻)(OCH₃)Cl] → CH₃COOCH₃ + Cl⁻',
  equationNote: '乙酰氯 + 甲氧负离子 ──▶ sp³ 四面体中间体（能量低谷） ──▶ 乙酸甲酯 + 氯负离子',
  mechanismType: '亲核酰基取代',
  cameraDistance: 9.2,
  cameraTargetY: 0.35,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '定位酰基碳', cue: '沿甲氧基氧到乙酰氯羰基碳观察进攻方向，辨认旁边的氯。' },
      stageName: '反应物态：CH₃O⁻ (HOMO) 沿 107° 角对准酰氯 π* 轨道',
      description:
        '酰氯是反应活性最高的羧酸衍生物：氯原子强吸电子诱导效应大于微弱的 3p–2p 共轭效应，使酰基碳 C1 高度缺电子！亲核试剂 CH₃O⁻ 的高能孤对电子（HOMO）严格沿与 C=O 键轴呈 107.0° 的 Bürgi–Dunitz 轨迹对准 C1 的 π* 反键空轨道。',
      energy: 36,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.2, 0, 0],
        Cl1: [0.88, 0, 1.56],
        C2: [0.78, 0, -1.3],
        ...methylH([0.78, 0, -1.3], [0, 0, 0], 'H2'),

        // 精确 107.0° Bürgi-Dunitz 角：与 O1 [-1.2,0,0] 夹角为 acos(-0.2924) = 107.0° (d = 2.50 Å)
        O_me: [0.731, 2.391, 0],
        C_me: [1.85, 3.25, 0],
        ...methylH([1.85, 3.25, 0], [0.731, 2.391, 0], 'H_m'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Cl1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_me', order: 1, style: 'dashed', opacity: 0 },
      ],
      arrows: [
        { from: 'O_me', to: 'C1', type: 'double', activeRange: [0.04, 0.48] },
        { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.06, 0.48] },
      ],
      orbitals: [
        { atomId: 'O_me', type: 'sp3', axis: [-0.29, -0.96, 0], invertPhase: false, scale: 0.95, opacity: 0.68 },
        { atomId: 'C1', type: 'p', axis: [0.29, 0.96, 0], invertPhase: false, scale: 1.15, opacity: 0.72 },
        { atomId: 'O1', type: 'p', axis: [0, 1, 0], invertPhase: true, scale: 0.88, opacity: 0.56 },
      ],
      measurements: [
        {
          type: 'angle',
          atomIds: ['O_me', 'C1', 'O1'],
          label: 'Bürgi-Dunitz 角',
          labelOffset: [-0.95, 0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'O_me'],
          label: 'C···OCH₃ 距离',
          labelOffset: [1.05, 0.15, 0],
        },
      ],
    },
    {
      t: 0.26,
      teaching: { title: '亲核加成 ‡', cue: '观察甲氧基氧与羰基碳成键，同时看原 C=O 的键级怎样变化。', kind: 'transition' },
      stageName: '第一过渡态 TS₁‡：亲核加成决速步（sp² → sp³ 金字塔化）',
      description:
        '双峰势能面第一峰（TS₁‡）：CH₃O⁻ 的 HOMO 孤对电子注入羰基 π* 反键轨道形成新 C—O 半键，C=O π 键削弱并将负电荷向电负性大的氧原子 O₁ 转移，底物平面开始向下弯折金字塔化。',
      energy: 78,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.25, 0.22, 0],
        Cl1: [0.76, -0.35, 1.58],
        C2: [0.68, -0.35, -1.28],
        ...methylH([0.68, -0.35, -1.28], [0, 0, 0], 'H2'),

        O_me: [0.52, 1.76, -0.06],
        C_me: [1.65, 2.6, -0.15],
        ...methylH([1.65, 2.6, -0.15], [0.52, 1.76, -0.06], 'H_m'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'C1', to: 'Cl1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_me', order: 1, style: 'dashed', opacity: 0.65 },
      ],
      arrows: [
        { from: 'O_me', to: 'C1', type: 'double', activeRange: [0.04, 0.48] },
        { from: ['C1', 'O1'], to: 'O1', type: 'double', activeRange: [0.06, 0.48] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'sp3', axis: [0.28, 0.96, 0], invertPhase: false, scale: 1.0, opacity: 0.62 },
        { atomId: 'O1', type: 'sp3', axis: [-0.65, 0.75, 0], invertPhase: false, scale: 0.92, opacity: 0.56 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'O_me'],
          label: 'C···OCH₃ 半键',
          labelOffset: [1.05, 0.15, 0],
        },
        {
          type: 'angle',
          atomIds: ['O_me', 'C1', 'O1'],
          label: '∠O₁-C-OCH₃',
          labelOffset: [-0.88, 0.62, 0],
        },
      ],
    },
    {
      t: 0.52,
      teaching: { title: '四面体中间体', cue: '从侧面查看酰基碳，确认它仍同时连着甲氧基氧与氯。', kind: 'intermediate' },
      stageName: 'sp³ 四面体中间体（势能低谷 · 加成-消除分步标志）',
      description:
        '与卤代烷一步协同 SN2（五配位过渡态、单峰势能面）截然不同：羧酸衍生物亲核取代会形成真实存在的四配位 sp³ 四面体烷氧负离子中间体（位于两个过渡态之间的能量凹谷）！此时 C1 同时连接 O₁⁻、-OCH₃、-CH₃ 与 -Cl。',
      energy: 44,
      positions: {
        C1: [0, 0, 0],
        O1: [-1.22, 0.68, 0],
        O_me: [0.74, 1.18, -0.18],
        C_me: [1.98, 1.65, -0.68],
        ...methylH([1.98, 1.65, -0.68], [0.74, 1.18, -0.18], 'H_m'),
        Cl1: [0.46, -0.78, 1.56],
        C2: [0.32, -0.92, -1.16],
        ...methylH([0.32, -0.92, -1.16], [0, 0, 0], 'H2'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Cl1', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O1', to: ['C1', 'O1'], type: 'double', activeRange: [0.56, 0.94] },
        { from: ['C1', 'Cl1'], to: 'Cl1', type: 'double', activeRange: [0.58, 0.94] },
      ],
      orbitals: [
        { atomId: 'O1', type: 'sp3', axis: [-0.65, 0.76, 0], invertPhase: false, scale: 1.0, opacity: 0.65 },
      ],
      measurements: [
        {
          type: 'angle',
          atomIds: ['O_me', 'C1', 'O1'],
          label: 'sp³ ∠O₁-C-OCH₃',
          labelOffset: [-0.35, 0.88, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'Cl1'],
          label: 'C-Cl 单键',
          labelOffset: [0.85, -0.35, 0.3],
        },
      ],
    },
    {
      t: 0.76,
      teaching: { title: '消除氯离子 ‡', cue: '比较 C=O 恢复与 C–Cl 拉开的位置，并对照第二座能量峰。', kind: 'transition' },
      stageName: '第二过渡态 TS₂‡：羰基 π 键恢复并推离 Cl⁻ 离去基团',
      description:
        '双峰势能面第二峰（TS₂‡）：O₁⁻ 的孤对电子回流重建高键能 C=O π 键，同时选择性推离碱性最弱、最稳定的离去基团 Cl⁻（HCl 的 pKa = -7，离去能力 Cl⁻ >> CH₃O⁻），因此消除步活化能很低！',
      energy: 64,
      positions: {
        C1: [0, 0.12, -0.08],
        O1: [-1.2, 0.55, -0.12],
        O_me: [0.92, 0.82, -0.32],
        C_me: [2.18, 1.38, -0.68],
        ...methylH([2.18, 1.38, -0.68], [0.92, 0.82, -0.32], 'H_m'),
        Cl1: [0.85, -1.35, 2.05],
        C2: [0.35, -0.95, -1.12],
        ...methylH([0.35, -0.95, -1.12], [0, 0.12, -0.08], 'H2'),
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.86 },
        { from: 'C1', to: 'O_me', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'Cl1', order: 1, style: 'dashed', opacity: 0.42 },
      ],
      arrows: [
        { from: 'O1', to: ['C1', 'O1'], type: 'double', activeRange: [0.56, 0.94] },
        { from: ['C1', 'Cl1'], to: 'Cl1', type: 'double', activeRange: [0.58, 0.94] },
      ],
      orbitals: [
        { atomId: 'C1', type: 'p', axis: [0.22, -0.58, 0.78], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'O1', type: 'p', axis: [0.22, -0.58, 0.78], invertPhase: false, scale: 0.92, opacity: 0.55 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'Cl1'],
          label: 'C···Cl⁻ 离去中',
          labelOffset: [0.95, -0.25, 0.25],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'O1'],
          label: 'C=O 恢复',
          labelOffset: [-0.85, 0.62, 0],
        },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '酯与氯离子', cue: '找出乙酸甲酯中的酰基–氧–甲基连接，同时确认氯独立离开。' },
      stageName: '产物分离态：平面乙酸甲酯 (CH₃COOCH₃) + 氯离子 (Cl⁻)',
      description:
        '亲核酰基取代完成！中心碳重新恢复 120° sp² 平面酯基构型，甲氧基氧孤对电子与羰基形成 p–π 共轭稳定体系（产物能量显著低于反应物乙酰氯，反应不可逆进行），右前下方分离出稳定的 Cl⁻ 离子。',
      energy: 8,
      positions: {
        // 平面乙酸甲酯处于 Z = -0.25 倾斜平面，与前下方离去的 Cl⁻ 分隔清晰
        C1: [-0.15, 0.35, -0.25],
        O1: [-1.32, 0.68, -0.25],
        O_me: [0.92, 1.18, -0.25],
        C_me: [2.22, 0.58, -0.25],
        ...methylH([2.22, 0.58, -0.25], [0.92, 1.18, -0.25], 'H_m'),
        C2: [0.15, -1.12, -0.25],
        ...methylH([0.15, -1.12, -0.25], [-0.15, 0.35, -0.25], 'H2'),

        // 离去的 Cl⁻
        Cl1: [1.45, -1.95, 2.25],
      },
      bonds: [
        ...STATIC_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'O_me', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.86, opacity: 0.48 },
        { atomId: 'O1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.86, opacity: 0.48 },
        { atomId: 'O_me', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.82, opacity: 0.42 },
      ],
      measurements: [
        {
          type: 'distance',
          atomIds: ['C1', 'O1'],
          label: '酯 C=O 双键',
          labelOffset: [-0.85, 0.58, 0],
        },
        {
          type: 'distance',
          atomIds: ['C1', 'O_me'],
          label: '酯 C-OCH₃',
          labelOffset: [0.35, 0.68, 0],
        },
        {
          type: 'angle',
          atomIds: ['O1', 'C1', 'O_me'],
          label: 'sp² ∠O=C-O',
          labelOffset: [-0.25, 0.85, 0],
        },
      ],
    },
  ],
};
