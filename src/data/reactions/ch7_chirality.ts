import { AtomDef, Keyframe, ReactionData } from '../../types/reaction';

/**
 * 第7章 7.3节：手性碳对映异构体与 Cahn–Ingold–Prelog (R/S) 构型判定沙盒
 * 双条件 variants 对照：(R)-2-溴丁烷 vs (S)-2-溴丁烷
 * 关键帧自动演示：任意视角 -> 将最小次序基团 ④-H 转向视线正后方 (-Z) -> 观察前侧 ①-Br → ②-C2H5 → ③-CH3 顺/逆时针旋转方向！
 */

const ATOMS: AtomDef[] = [
  { id: 'C_chiral', element: 'C', label: 'C* (手性中心)' },
  { id: 'Br1', element: 'Br', label: '① -Br' },
  { id: 'C_et1', element: 'C', label: '② -CH₂CH₃' },
  { id: 'C_et2', element: 'C' },
  { id: 'C_me', element: 'C', label: '③ -CH₃' },
  { id: 'H_low', element: 'H', label: '④ -H (最小)' },

  { id: 'He1a', element: 'H', radius: 0.22 },
  { id: 'He1b', element: 'H', radius: 0.22 },
  { id: 'He2a', element: 'H', radius: 0.22 },
  { id: 'He2b', element: 'H', radius: 0.22 },
  { id: 'He2c', element: 'H', radius: 0.22 },
  { id: 'Hma', element: 'H', radius: 0.22 },
  { id: 'Hmb', element: 'H', radius: 0.22 },
  { id: 'Hmc', element: 'H', radius: 0.22 },
];

const BONDS = [
  { from: 'C_chiral', to: 'Br1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_chiral', to: 'C_et1', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et1', to: 'C_et2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_chiral', to: 'C_me', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_chiral', to: 'H_low', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et1', to: 'He1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et1', to: 'He1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et2', to: 'He2a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et2', to: 'He2b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_et2', to: 'He2c', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'Hma', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'Hmb', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C_me', to: 'Hmc', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

type Vec3 = [number, number, number];

function rotY(p: Vec3, deg: number): Vec3 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}

function buildEnantiomerFrames(isR: boolean): Keyframe[] {
  // 在标准判定视角下，④ -H 精确指向视线正后方 [0, 0, -1.09]！
  // 前方三个取代基外倾角 19.47° (z = +L/3, r_xy = L * √8/3)：
  // ① -Br 位于正上方 (90°)：[0, +1.83, +0.65]
  // 若为 (R)-构型：顺时针 ①(上 90°) -> ②(右下 330° / x>0, y<0) -> ③(左下 210° / x<0, y<0)！
  // 若为 (S)-构型：镜像翻转 X 坐标 -> 逆时针 ①(上 90°) -> ②(左下 x<0, y<0) -> ③(右下 x>0, y<0)！
  const mirror = isR ? 1 : -1;

  const stdPos: Record<string, Vec3> = {
    C_chiral: [0, 0, 0],
    H_low: [0, 0, -1.09],
    Br1: [0, 1.83, 0.65],

    // ② 乙基 (x = mirror * 1.257, y = -0.726, z = +0.513)
    C_et1: [mirror * 1.257, -0.726, 0.513],
    C_et2: [mirror * 2.52, -0.18, -0.18],
    He1a: [mirror * 1.32, -1.78, 0.25],
    He1b: [mirror * 1.18, -0.62, 1.59],
    He2a: [mirror * 3.38, -0.75, 0.16],
    He2b: [mirror * 2.66, 0.86, 0.1],
    He2c: [mirror * 2.48, -0.26, -1.26],

    // ③ 甲基 (x = -mirror * 1.257, y = -0.726, z = +0.513)
    C_me: [-mirror * 1.257, -0.726, 0.513],
    Hma: [-mirror * 2.12, -1.18, 0.98],
    Hmb: [-mirror * 1.56, 0.18, 0.02],
    Hmc: [-mirror * 0.85, -1.42, -0.22],
  };

  const rotateAll = (deg: number): Record<string, Vec3> => {
    const out: Record<string, Vec3> = {};
    Object.entries(stdPos).forEach(([k, v]) => {
      out[k] = rotY(v, deg);
    });
    return out;
  };

  // 用两条弯箭头直观画出 ① -> ② -> ③ 的环绕方向！
  const cipArrows: NonNullable<Keyframe['arrows']> = [
    { from: 'Br1', to: 'C_et1', type: 'double', activeRange: [0.38, 0.99] },
    { from: 'C_et1', to: 'C_me', type: 'double', activeRange: [0.45, 0.99] },
  ];

  return [
    {
      t: 0.0,
      teaching: { title: '找四个基团', cue: '定位手性碳周围的 Br、乙基、甲基和 H，按 CIP 先排 ① 到 ④。' },
      stageName: `侧视楔形式构象：${isR ? '(R)-2-溴丁烷' : '(S)-2-溴丁烷'}`,
      description:
        '手性碳 C* 连接四个互不相同的原子或基团（-Br、-CH₂CH₃、-CH₃、-H），分子不存在对称面或对称中心，与其镜像不能重合！依据 Cahn–Ingold–Prelog 次序规则（按原子序数大小排列）：① -Br (Z=35) > ② -CH₂CH₃ (C 连 C,H,H) > ③ -CH₃ (C 连 H,H,H) > ④ -H (Z=1)。',
      energy: 25,
      positions: rotateAll(isR ? -65 : 65),
      bonds: BONDS,
      arrows: cipArrows,
      measurements: [
        { type: 'angle', atomIds: ['Br1', 'C_chiral', 'C_et1'], label: '正四面体键角' },
        { type: 'distance', atomIds: ['C_chiral', 'Br1'], label: 'C*-Br 键长' },
      ],
    },
    {
      t: 0.5,
      teaching: { title: '最低优先级朝后', cue: '把 H 转到视线背后，接下来只沿 ①、②、③ 判断旋向。' },
      stageName: 'CIP 标准观测方位对齐：将最小基团 ④ -H 转向视线正后方',
      description:
        '判定 R/S 绝对构型的标准操作：沿 C*—H(④) 键轴方向观察，使最小次序基团 ④ -H 精确指向远离观察者的正后方（-Z 方向），将前侧三个较大基团展开成方向盘状！',
      energy: 25,
      positions: rotateAll(isR ? -20 : 20),
      bonds: BONDS,
      arrows: cipArrows,
      measurements: [
        { type: 'angle', atomIds: ['Br1', 'C_chiral', 'C_me'], label: '∠Br-C*-CH₃' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '对比旋向', cue: '按 ①→②→③ 读出旋向，再切换另一对映体并从同一观察方向比较。' },
      stageName: isR
        ? 'R 构型确认（Rectus）：① → ② → ③ 顺时针排布'
        : 'S 构型确认（Sinister）：① → ② → ③ 逆时针排布',
      description: isR
        ? '此时最小基团 ④ -H 完全藏于手性碳正后方：观察前侧三个基团从 ① -Br（正上）→ ② -CH₂CH₃（右下）→ ③ -CH₃（左下）按「顺时针」方向排列，故命名为 (R)-2-溴丁烷！点击上方条件切换即可对比其镜像对映异构体 (S)-2-溴丁烷。'
        : '此时最小基团 ④ -H 完全藏于手性碳正后方：观察前侧三个基团从 ① -Br（正上）→ ② -CH₂CH₃（左下）→ ③ -CH₃（右下）按「逆时针」方向排列，故命名为 (S)-2-溴丁烷！一对对映体物理性质相同，仅使偏振光旋转方向相反（等值异号）。',
      energy: 25,
      positions: stdPos,
      bonds: BONDS,
      arrows: cipArrows,
      measurements: [
        { type: 'angle', atomIds: ['Br1', 'C_chiral', 'C_et1'], label: '∠①-C*-②' },
        { type: 'angle', atomIds: ['C_et1', 'C_chiral', 'C_me'], label: '∠②-C*-③' },
      ],
    },
  ];
}

export const ch7Chirality: ReactionData = {
  id: 'ch7-chiral-rs-sandbox',
  chapter: 7,
  textbookSection: '第7章 7.3节',
  title: '手性碳对映异构体与 CIP (R/S) 构型沙盒',
  equation: '(R)-2-溴丁烷 (顺时针 ①→②→③) ⇌ (S)-2-溴丁烷 (镜像逆时针 ①→②→③)',
  equationNote: '优先次序：① -Br > ② -CH₂CH₃ > ③ -CH₃ > ④ -H（最小基团置后观察旋转方向）',
  mechanismType: '立体化学',
  cameraDistance: 9.2,
  cameraTargetY: 0.15,
  atoms: ATOMS,
  variants: [
    {
      id: 'r-2-bromobutane',
      conditionLabel: '(R)-2-溴丁烷 — 顺时针 (Rectus)',
      equation: '(R)-CH₃CHBrCH₂CH₃ → 次序 ①(-Br) → ②(-C₂H₅) → ③(-CH₃) 顺时针',
      equationNote: '④ -H 置于视线正后方时，① → ② → ③ 顺时针旋转，判定为 R 构型',
      keyframes: buildEnantiomerFrames(true),
    },
    {
      id: 's-2-bromobutane',
      conditionLabel: '(S)-2-溴丁烷 — 逆时针 (Sinister · 镜像对映体)',
      equation: '(S)-CH₃CHBrCH₂CH₃ → 次序 ①(-Br) → ②(-C₂H₅) → ③(-CH₃) 逆时针',
      equationNote: '④ -H 置于视线正后方时，① → ② → ③ 逆时针旋转，判定为 S 构型',
      keyframes: buildEnantiomerFrames(false),
    },
  ],
};
