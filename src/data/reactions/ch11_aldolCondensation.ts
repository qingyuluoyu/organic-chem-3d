import { AtomDef, ReactionData } from '../../types/reaction';

/**
 * 第11章 11.8节：羟醛缩合反应 — 乙醛在稀碱催化下的加成与脱水（王积涛教材第 355-357 页）
 * 2 CH3CHO --(稀 NaOH, Δ)--> CH3CH=CHCHO + H2O
 *
 * 16 原子全程精确闭环守恒与反式交叉防碰撞构象：
 * - 乙醛 A (7): C2, H_a1, H_a2, H_a3, C1, O1, H1
 * - 乙醛 B (7): C4, H_b1, H_b2, H_b3, C3, O2, H2
 * - 催化 OH⁻ (2): O_oh, H_oh
 * 全程 16 个原子在全部 7 个关键帧 100% 明确追踪，零滞留原点、零碰撞穿模！
 */

type Vec3 = [number, number, number];

function methylTriad(mPos: Vec3, parentPos: Vec3): [Vec3, Vec3, Vec3] {
  let ux = mPos[0] - parentPos[0];
  let uy = mPos[1] - parentPos[1];
  let uz = mPos[2] - parentPos[2];
  const len = Math.hypot(ux, uy, uz) || 1;
  ux /= len;
  uy /= len;
  uz /= len;

  const e1x = 0;
  const e1y = 0;
  const e1z = 1;
  const e2x = uy * e1z;
  const e2y = -ux * e1z;
  const e2z = 0;

  const dA = 0.36;
  const rP = 1.0;
  const pt = (a: number): Vec3 => [
    mPos[0] + ux * dA + (e1x * Math.cos(a) + e2x * Math.sin(a)) * rP,
    mPos[1] + uy * dA + (e1y * Math.cos(a) + e2y * Math.sin(a)) * rP,
    mPos[2] + uz * dA + (e1z * Math.cos(a) + e2z * Math.sin(a)) * rP,
  ];

  return [pt(0), pt((2 * Math.PI) / 3), pt((4 * Math.PI) / 3)];
}

function bMethylMap(c4Pos: Vec3, c3Pos: Vec3): Record<string, Vec3> {
  const [b1, b2, b3] = methylTriad(c4Pos, c3Pos);
  return { H_b1: b1, H_b2: b2, H_b3: b3 };
}

const INVARIANT_BONDS = [
  { from: 'C1', to: 'H1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H_a3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'C4', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H_b1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H_b2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H_b3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'O_oh', to: 'H_oh', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

const ATOMS: AtomDef[] = [
  // 乙醛 A (亲核烯醇盐前体)
  { id: 'C1', element: 'C', label: 'C1 (CHO)' },
  { id: 'O1', element: 'O', label: 'O₁' },
  { id: 'H1', element: 'H' },
  { id: 'C2', element: 'C', label: 'C2 (α)' },
  { id: 'H_a1', element: 'H', radius: 0.22 },
  { id: 'H_a2', element: 'H', radius: 0.22 },
  { id: 'H_a3', element: 'H', radius: 0.22 },

  // 乙醛 B (亲电羰基受体)
  { id: 'C3', element: 'C', label: 'C3 (β)' },
  { id: 'O2', element: 'O', label: 'O₂' },
  { id: 'H2', element: 'H' },
  { id: 'C4', element: 'C', label: 'CH₃' },
  { id: 'H_b1', element: 'H', radius: 0.22 },
  { id: 'H_b2', element: 'H', radius: 0.22 },
  { id: 'H_b3', element: 'H', radius: 0.22 },

  // 催化碱物种 O_oh-H_oh（反应过程中在 OH⁻ 与 H₂O 间转换，不写死固定电荷标签）
  { id: 'O_oh', element: 'O' },
  { id: 'H_oh', element: 'H' },
];

export const ch11AldolCondensation: ReactionData = {
  id: 'ch11-aldol-condensation',
  chapter: 11,
  textbookSection: '第11章 11.8节',
  title: '羟醛缩合反应（Aldol 加成与 E1cb 共轭脱水）',
  equation: '2 CH₃CHO --(稀 NaOH, Δ)--> CH₃CH=CHCHO + H₂O',
  equationNote: '两分子乙醛 ──▶ 3-羟基丁醛（羟醛中间体） ──▶ 反-2-丁烯醛（巴豆醛） + 水',
  mechanismType: '羰基亲核加成',
  cameraDistance: 11.2,
  cameraTargetY: 0.2,
  atoms: ATOMS,
  keyframes: [
    {
      t: 0.0,
      stageName: '反应物靠近：稀碱 OH⁻ 对准乙醛 α-氢',
      teaching: { title: '起始构象', cue: '观察 OH⁻ 面向乙醛的 α-H。' },
      description:
        '受邻位强吸电子羰基的诱导与共轭稳定化影响，乙醛的 α-氢具有显著弱酸性（pKa ≈ 17）。稀 NaOH 溶液中的催化 OH⁻ 靠近左侧乙醛分子 A 的 α-氢 Hα，右侧另一分子乙醛 B 作为亲电受体候场。',
      energy: 38,
      positions: {
        C1: [-2.18, 0.88, 0],
        O1: [-2.25, 2.1, 0],
        H1: [-3.12, 0.28, 0],
        C2: [-0.92, 0, 0],
        H_a1: [-0.82, 1.08, 0],
        H_a2: [-0.88, -0.58, -0.92],
        H_a3: [-0.12, -0.52, 0.56],

        C3: [1.65, 0, 0],
        O2: [1.85, 1.2, 0],
        H2: [1.18, -0.52, -0.84],
        C4: [2.52, -0.98, 0.72],
        ...bMethylMap([2.52, -0.98, 0.72], [1.65, 0, 0]),

        O_oh: [-0.55, 2.68, 0],
        H_oh: [-1.25, 3.35, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_oh', to: 'H_a1', type: 'double', activeRange: [0.02, 0.2] },
        { from: ['C2', 'H_a1'], to: 'C2', type: 'double', activeRange: [0.04, 0.2] },
      ],
      orbitals: [
        { atomId: 'O_oh', type: 'sp3', axis: [-0.2, -0.98, 0], invertPhase: false, scale: 0.9, opacity: 0.52 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'H_a1'], label: 'C2-Hα 键长' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: '两分子间距' },
      ],
    },
    {
      t: 0.12,
      stageName: 'α-去质子化过渡态 TS1（形成烯醇盐）',
      teaching: { title: '夺取 α-H ‡', cue: '沿电子箭头观察 O–H 的形成和原 C–H 的断裂。', kind: 'transition' },
      description: 'OH⁻ 夺取 α-质子，C2–Hα 成键电子对向 C2–C1=O₁ 共轭体系离域转移。',
      energy: 68,
      positions: {
        C1: [-2.12, 0.88, 0],
        O1: [-2.2, 2.12, 0],
        H1: [-3.06, 0.28, 0],
        C2: [-0.88, 0, 0],
        H_a1: [-0.62, 1.58, 0],
        H_a2: [-0.92, -0.78, -0.75],
        H_a3: [-0.15, -0.52, 0.65],

        C3: [1.55, 0, 0],
        O2: [1.78, 1.2, 0],
        H2: [1.12, -0.52, -0.84],
        C4: [2.42, -0.98, 0.72],
        ...bMethylMap([2.42, -0.98, 0.72], [1.55, 0, 0]),

        O_oh: [-0.35, 2.55, 0],
        H_oh: [-1.05, 3.22, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.85 },
        { from: 'C1', to: 'C2', order: 2, style: 'dashed', opacity: 0.72 },
        { from: 'C2', to: 'H_a1', order: 1, style: 'dashed', opacity: 0.48 },
        { from: 'O_oh', to: 'H_a1', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_oh', to: 'H_a1', type: 'double', activeRange: [0.02, 0.2] },
        { from: ['C2', 'H_a1'], to: 'C2', type: 'double', activeRange: [0.04, 0.2] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['O_oh', 'H_a1'], label: 'HO⁻···Hα 夺氢' },
      ],
    },
    {
      t: 0.22,
      stageName: '共振稳定烯醇负离子中间体 (Enolate Nucleophile)',
      teaching: { title: '烯醇盐中间体', cue: '定位烯醇盐，并找出将与另一分子羰基碳成键的 α-碳。', kind: 'intermediate' },
      description:
        '生成强亲核性的烯醇负离子中间体 [CH₂=CH-O]⁻！在 C2、C1、O₁ 三个原子上形成三中心四电子离域 π 体系，α-碳 C2 成为高效的碳亲核试剂；生成的水分子移至右上方等候回授质子。',
      energy: 54,
      positions: {
        C1: [-2.02, 0.88, 0],
        O1: [-2.12, 2.12, 0],
        H1: [-2.96, 0.28, 0],
        C2: [-0.82, 0, 0],
        H_a2: [-0.92, -0.92, -0.58],
        H_a3: [-0.32, -0.52, 0.82],

        C3: [1.38, 0, 0],
        O2: [1.68, 1.18, 0],
        H2: [1.02, -0.45, -0.88],
        C4: [2.25, -1.02, 0.68],
        ...bMethylMap([2.25, -1.02, 0.68], [1.38, 0, 0]),

        // 水分子 H_oh-O_oh-H_a1 移至右上方 O2 附近
        O_oh: [1.15, 2.95, 0],
        H_a1: [1.45, 2.08, 0],
        H_oh: [0.22, 3.18, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'C1', to: 'C2', order: 2, style: 'dashed', opacity: 0.8 },
        { from: 'O_oh', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 2, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'C2', to: 'C3', type: 'double', activeRange: [0.25, 0.58] },
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.28, 0.58] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0.85, 0.52, 0], invertPhase: false, scale: 1.15, opacity: 0.75 },
        { atomId: 'C1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.92, opacity: 0.55 },
        { atomId: 'O1', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 1.05, opacity: 0.65 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2⁻···C3 距离' },
        { type: 'angle', atomIds: ['C2', 'C3', 'O2'], label: '进攻角 ∠C2-C3=O₂' },
      ],
    },
    {
      t: 0.46,
      stageName: '羟醛亲核加成过渡态 TS2（碳碳成键决速步 · 反式交叉）',
      teaching: { title: '碳碳成键 ‡', cue: '跟踪进攻方向，同时观察两个碳之间新键形成。', kind: 'transition' },
      description:
        '有机合成构筑 C–C 新键的王牌步骤！烯醇负离子 α-碳 C2 沿 ~107° Bürgi–Dunitz 轨迹进攻另一分子乙醛的羰基碳 C3（弯箭头 C2 → C3，[C3, O₂] → O₂）；两端大基团采用反式交叉构象（醛基朝左上、甲基朝右下），彻底消除立体碰撞！',
      energy: 82,
      positions: {
        C1: [-1.85, 0.92, 0],
        O1: [-1.95, 2.14, 0],
        H1: [-2.78, 0.32, 0],
        C2: [-0.72, 0, 0],
        H_a2: [-0.95, -0.98, -0.35],
        H_a3: [-0.88, -0.35, 0.98],

        C3: [0.95, 0, 0],
        O2: [1.32, 1.24, 0],
        H2: [1.18, -0.35, -0.96],
        C4: [1.72, -1.18, 0.58],
        ...bMethylMap([1.72, -1.18, 0.58], [0.95, 0, 0]),

        O_oh: [1.45, 2.85, 0],
        H_a1: [1.42, 1.95, 0],
        H_oh: [0.55, 3.22, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'C3', to: 'O2', order: 2, style: 'dashed', opacity: 0.72 },
        { from: 'O_oh', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'C2', to: 'C3', type: 'double', activeRange: [0.25, 0.58] },
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.28, 0.58] },
      ],
      orbitals: [
        { atomId: 'C3', type: 'sp3', axis: [-0.95, -0.3, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2···C3 新键形成' },
        { type: 'angle', atomIds: ['C2', 'C3', 'O2'], label: '∠C2-C3-O₂' },
      ],
    },
    {
      t: 0.66,
      stageName: '羟醛加成产物中间体：3-羟基丁醛 (β-Hydroxyaldehyde)',
      teaching: { title: '羟醛中间体', cue: '在结构中找出新 C–C 键和 β 位的羟基。', kind: 'intermediate' },
      description:
        '烷氧负离子从水分子夺回质子得到稳定的 3-羟基丁醛（兼具醇羟基与醛基，故称“羟醛” Aldol），同时再生 OH⁻ 绕至左下方！在微热条件下反应继续推进：C2 下方的第二个 α-氢 Hα2 与 C3 上方的 -OH 呈 180° 反式共平面，准备发生共轭脱水。',
      energy: 42,
      positions: {
        C1: [-1.62, 1.24, 0],
        O1: [-1.42, 2.44, 0],
        H1: [-2.65, 0.85, 0],
        C2: [-0.77, 0, 0],
        // H_a2 精确朝下 (-Y)，与上方 O2 呈反式共平面
        H_a2: [-1.05, -1.04, 0],
        H_a3: [-1.05, 0.35, 0.98],

        C3: [0.77, 0, 0],
        O2: [1.18, 1.35, 0],
        H_a1: [2.12, 1.45, 0],
        H2: [1.12, -0.42, -0.92],
        C4: [1.45, -1.18, 0.68],
        ...bMethylMap([1.45, -1.18, 0.68], [0.77, 0, 0]),

        // 再生的催化 OH⁻ 移至下方对准 H_a2
        O_oh: [-1.35, -2.55, 0],
        H_oh: [-2.28, -2.75, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'O2', order: 1, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: 'O_oh', to: 'H_a2', type: 'double', activeRange: [0.7, 0.95] },
        { from: ['C2', 'H_a2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.72, 0.95] },
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.74, 0.95] },
      ],
      orbitals: [],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2-C3 单键' },
        { type: 'distance', atomIds: ['C3', 'O2'], label: 'C3-OH (β-醇)' },
      ],
    },
    {
      t: 0.84,
      stageName: 'E1cb 共轭消除脱水过渡态 TS3（脱除 OH⁻ 形成共轭双键）',
      teaching: { title: '共轭脱水 ‡', cue: '跟随电子箭头观察离去基团与正在形成的双键。', kind: 'transition' },
      description:
        '为什么普通醇在碱性下绝不脱水，而 β-羟基醛却极易碱催化脱水？因为经碳负离子共轭碱（E1cb 机理）消除 OH⁻ 后，能够形成能量大幅降低的 C=C–C=O 共轭不饱和醛体系！三条双电子弯箭头展示脱氢、成双键与脱羟基过程。',
      energy: 74,
      positions: {
        C1: [-1.62, 1.15, 0],
        O1: [-1.38, 2.35, 0],
        H1: [-2.68, 0.82, 0],
        C2: [-0.68, 0, 0],
        H_a2: [-1.18, -1.62, 0],
        H_a3: [-1.15, -0.35, 0.88],

        C3: [0.68, 0, 0],
        O2: [1.55, 1.88, 0],
        H_a1: [2.48, 2.02, 0],
        H2: [1.15, 0.25, -0.92],
        C4: [1.52, -1.18, 0.35],
        ...bMethylMap([1.52, -1.18, 0.35], [0.68, 0, 0]),

        O_oh: [-1.45, -2.55, 0],
        H_oh: [-2.38, -2.75, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'dashed', opacity: 0.82 },
        { from: 'C3', to: 'O2', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'O2', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H_a2', order: 1, style: 'dashed', opacity: 0.45 },
        { from: 'O_oh', to: 'H_a2', order: 1, style: 'dashed', opacity: 0.68 },
      ],
      arrows: [
        { from: 'O_oh', to: 'H_a2', type: 'double', activeRange: [0.7, 0.95] },
        { from: ['C2', 'H_a2'], to: ['C2', 'C3'], type: 'double', activeRange: [0.72, 0.95] },
        { from: ['C3', 'O2'], to: 'O2', type: 'double', activeRange: [0.74, 0.95] },
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.58 },
        { atomId: 'C3', type: 'p', axis: [0, 0, 1], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 成双键' },
        { type: 'distance', atomIds: ['C3', 'O2'], label: 'C3···OH⁻ 脱除' },
      ],
    },
    {
      t: 1.0,
      stageName: '缩合最终产物：反-2-丁烯醛（巴豆醛） + H₂O + 再生 OH⁻',
      teaching: { title: '缩合产物', cue: '定位产物中相邻的 C=C 和 C=O，并辨认水和再生的 OH⁻。' },
      description:
        '缩合脱水完成！高立体选择性地得到热力学最稳定的反-2-丁烯醛（巴豆醛）：C4–C3=C2–C1=O₁ 五个重原子共平面构成稳定 π–π 共轭体系，甲基与醛基分居 C2=C3 双键异侧（E-构型），脱去一分子 H₂O 并完整再生 OH⁻ 催化剂！',
      energy: 14,
      positions: {
        // 全平面共轭反-2-丁烯醛（位于 X-Y 平面 z=0，双键 C2=C3 = 1.34 Å）
        C1: [-1.52, 1.22, 0],
        O1: [-1.15, 2.38, 0],
        H1: [-2.6, 0.98, 0],
        C2: [-0.67, 0, 0],
        H_a3: [-1.22, -0.94, 0],

        C3: [0.67, 0, 0],
        H2: [1.22, 0.94, 0],
        C4: [1.52, -1.28, 0],
        ...bMethylMap([1.52, -1.28, 0], [0.67, 0, 0]),

        // 左下方副产物 H2O (H_oh-O_oh-H_a2)
        O_oh: [-2.05, -2.35, 0],
        H_a2: [-1.22, -1.92, 0],
        H_oh: [-2.82, -1.78, 0],

        // 右上方再生的催化 OH⁻ (O2-H_a1)
        O2: [1.85, 2.25, 0],
        H_a1: [2.78, 2.45, 0],
      },
      bonds: [
        ...INVARIANT_BONDS,
        { from: 'C1', to: 'O1', order: 2, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
        { from: 'O2', to: 'H_a1', order: 1, style: 'solid', opacity: 1 },
        { from: 'O_oh', to: 'H_a2', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        { atomId: 'O1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'C1', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'C2', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
        { atomId: 'C3', type: 'pi', axis: [0, 0, 1], invertPhase: false, scale: 0.85, opacity: 0.45 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 共轭双键' },
        { type: 'distance', atomIds: ['C1', 'C2'], label: 'C1-C2 共轭单键' },
        { type: 'angle', atomIds: ['C1', 'C2', 'C3'], label: '反式 ∠C1-C2=C3' },
      ],
    },
  ],
};
