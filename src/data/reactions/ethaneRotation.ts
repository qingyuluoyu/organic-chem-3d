import { Keyframe, ReactionData } from '../../types/reaction';

/**
 * 第2章 2.4节：乙烷构象旋转（交叉式 Staggered ⇄ 重叠式 Eclipsed）
 * 利用精确三角函数生成绕 C-C 轴（Z 轴）0° -> 180° 三周期能垒旋转剧本
 */
function buildEthaneKeyframes(): Keyframe[] {
  // 前碳 C1 在 z = +0.77，后碳 C2 在 z = -0.77；H 投影半径 r = 1.02，轴向偏移 dz = 0.36
  const r = 1.02;
  const z1 = 0.77;
  const z2 = -0.77;
  const dz = 0.36;

  // 前碳 C1 固定三个 H 在 90°, 210°, 330°
  const frontAngles = [90, 210, 330].map((deg) => (deg * Math.PI) / 180);

  // 后碳 C2 从交叉式（偏转 60°）开始旋转 180°（经历 60°交叉 -> 120°重叠 -> 180°交叉 -> 240°重叠 -> 300°交叉）
  const stages: Array<Pick<Keyframe, 't' | 'energy' | 'stageName' | 'description' | 'teaching'> & { twistDeg: number }> = [
    {
      t: 0,
      twistDeg: 60,
      energy: 12,
      teaching: { title: '起始交叉式', cue: '沿 C–C 键轴观察，找出后方三个氢怎样穿插在前方三个氢之间。' },
      stageName: '交叉式构象 Staggered (二面角 θ = 60°)',
      description:
        '前后两个碳原子上的 C-H 键互相错开 60°（纽曼投影二面角 θ = 60°）。此时成键电子对之间的排斥最小，且前碳 C-H σ 键与后碳反平行的 C-H σ* 反键轨道发生有利的超共轭稳定作用，处于势能最低谷。',
    },
    {
      t: 0.25,
      twistDeg: 120,
      energy: 78,
      teaching: { title: '首次重叠式 ‡', cue: '保持视角沿键轴，确认前后 C–H 投影重合，并定位第一座能量峰。', kind: 'transition' },
      stageName: '重叠式构象 Eclipsed (二面角 θ = 0°)',
      description:
        '后碳绕 C-C σ 键旋转 60° 到达重叠式构象！前后三对 C-H 键两两对齐重叠，产生约 12.1 kJ/mol (2.9 kcal/mol) 的扭转张力（Torsional Strain），空间 H···H 距离缩短至约 2.29 Å，处于势能最高峰（构象过渡态）。',
    },
    {
      t: 0.5,
      twistDeg: 180,
      energy: 12,
      teaching: { title: '再次交叉', cue: '找出后方氢再次错开的排列，比较该点与起始点的相对能量。' },
      stageName: '交叉式构象 Staggered (二面角 θ = 60°)',
      description:
        '继续旋转 60°，再次落入能量最低的交叉式构象凹谷！室温下热运动能量足以每秒越过 12.1 kJ/mol 能垒约 10¹¹ 次，因此常温下无法分离单一构象异构体。',
    },
    {
      t: 0.75,
      twistDeg: 240,
      energy: 78,
      teaching: { title: '再次重叠 ‡', cue: '跟踪同一个后方氢，观察它这次与哪一根前方 C–H 投影重合。', kind: 'transition' },
      stageName: '重叠式构象 Eclipsed (二面角 θ = 0°)',
      description:
        '第二个扭转能垒峰顶：C-H 键再次发生完全重叠，超共轭稳定化消失且电子云排斥最大。可将视角旋转至沿 C-C 键轴方向，直观观察经典的纽曼投影式（Newman Projection）！',
    },
    {
      t: 1,
      twistDeg: 300,
      energy: 12,
      teaching: { title: '等价交叉式', cue: '对照第一步和最后一步，比较投影排列及 C–C 键长。' },
      stageName: '交叉式构象 Staggered (二面角 θ = 60°)',
      description:
        '完成 240° 构象扫描，回到等价的交叉式低能构象。观察右侧周期性正弦势能面曲线，直观理解烷烃单键旋转能垒的周期对称性。',
    },
  ];

  return stages.map((st) => {
    const radOffset = (st.twistDeg * Math.PI) / 180;
    const b1 = frontAngles[0] + radOffset;
    const b2 = frontAngles[1] + radOffset;
    const b3 = frontAngles[2] + radOffset;

    const isEclipsed = st.energy > 50;

    return {
      t: st.t,
      stageName: st.stageName,
      teaching: st.teaching,
      description: st.description,
      energy: st.energy,
      positions: {
        C1: [0, 0, z1],
        C2: [0, 0, z2],
        H1a: [r * Math.cos(frontAngles[0]), r * Math.sin(frontAngles[0]), z1 + dz],
        H1b: [r * Math.cos(frontAngles[1]), r * Math.sin(frontAngles[1]), z1 + dz],
        H1c: [r * Math.cos(frontAngles[2]), r * Math.sin(frontAngles[2]), z1 + dz],
        H2a: [r * Math.cos(b1), r * Math.sin(b1), z2 - dz],
        H2b: [r * Math.cos(b2), r * Math.sin(b2), z2 - dz],
        H2c: [r * Math.cos(b3), r * Math.sin(b3), z2 - dz],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C1', to: 'H1c', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2a', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2b', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'H2c', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [
        {
          atomId: 'C1',
          type: 'sp3',
          axis: [Math.cos(frontAngles[0]), Math.sin(frontAngles[0]), 0.35],
          invertPhase: false,
          scale: 0.92,
          opacity: isEclipsed ? 0.38 : 0.65,
        },
        {
          atomId: 'C2',
          type: 'sp3',
          axis: [Math.cos(b2), Math.sin(b2), -0.35],
          invertPhase: false,
          scale: 0.92,
          opacity: isEclipsed ? 0.38 : 0.65,
        },
      ],
      measurements: [
        { type: 'distance', atomIds: ['H1a', 'H2c'], label: '邻位 H···H 距离' },
        { type: 'distance', atomIds: ['C1', 'C2'], label: 'C-C σ 键长' },
        { type: 'angle', atomIds: ['H1a', 'C1', 'C2'], label: '∠H-C1-C2' },
      ],
    };
  });
}

export const ethaneRotationReaction: ReactionData = {
  id: 'ch2-ethane-conformation',
  chapter: 2,
  textbookSection: '第2章 2.4节',
  title: '乙烷构象旋转（交叉式与重叠式）',
  equation: 'CH₃-CH₃ (交叉式 Staggered) ⇄ CH₃-CH₃ (重叠式 Eclipsed, ΔE‡ = 12.1 kJ/mol)',
  equationNote: '交叉式乙烷（最低能量稳态） ⇌ 重叠式乙烷（扭转张力过渡态）',
  mechanismType: '构象异构',
  atoms: [
    { id: 'C1', element: 'C', label: 'C1 (前碳)' },
    { id: 'C2', element: 'C', label: 'C2 (后碳)' },
    { id: 'H1a', element: 'H', label: 'Hₐ (前)' },
    { id: 'H1b', element: 'H', label: 'H_b' },
    { id: 'H1c', element: 'H', label: 'H_c' },
    { id: 'H2a', element: 'H', label: 'H′' },
    { id: 'H2b', element: 'H', label: 'H″' },
    { id: 'H2c', element: 'H', label: 'H‴ (后)' },
  ],
  keyframes: buildEthaneKeyframes(),
};
