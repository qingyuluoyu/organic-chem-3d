import { Keyframe, ReactionData } from '../../types/reaction';

/**
 * 第5章 5.8节：1,3-丁二烯的亲电加成 — 1,2-加成 vs 1,4-加成（王积涛教材第 141-143 页图 5-4）
 * CH2=CH-CH=CH2 + HBr -> CH3CHBr-CH=CH2 (-80℃ 动力学控制 81%) / CH3CH=CH-CH2Br (40℃ 热力学控制 80%)
 */

const DIENE_CH_BONDS = [
  { from: 'C1', to: 'H1a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C1', to: 'H1b', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C2', to: 'H2', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C3', to: 'H3', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4a', order: 1 as const, style: 'solid' as const, opacity: 1 },
  { from: 'C4', to: 'H4b', order: 1 as const, style: 'solid' as const, opacity: 1 },
];

// 共用前半程关键帧 (t = 0.00 -> 0.24 -> 0.48)
function buildSharedPrefix(is14: boolean): Keyframe[] {
  const secondStepArrows: NonNullable<Keyframe['arrows']> = is14
    ? [
        { from: 'Brx', to: 'C4', type: 'double', activeRange: [0.52, 0.94] },
        { from: ['C3', 'C4'], to: ['C2', 'C3'], type: 'double', activeRange: [0.54, 0.94] },
      ]
    : [{ from: 'Brx', to: 'C2', type: 'double', activeRange: [0.52, 0.94] }];

  return [
    {
      t: 0.0,
      teaching: { title: '共轭二烯靠近', cue: '沿碳链标出两根双键和中间单键，辨认 HBr 朝向的端碳。' },
      stageName: '反应物靠近：s-trans 1,3-丁二烯与 HBr',
      description:
        '1,3-丁二烯四个 sp² 碳共平面，π 电子离域共轭。HBr 接近端基碳 C1（质子只有加在端碳 C1 上才能形成稳定的共轭烯丙型碳正离子，若加在 C2 则只能形成孤立伯碳正离子）。',
      energy: 44,
      positions: {
        C1: [-1.86, 0, -0.22],
        C2: [-0.62, 0, 0.34],
        C3: [0.62, 0, -0.34],
        C4: [1.86, 0, 0.22],

        H1a: [-2.76, 0, 0.36],
        H1b: [-1.96, 0, -1.29],
        H2: [-0.52, 0, 1.42],
        H3: [0.52, 0, -1.42],
        H4a: [2.76, 0, -0.36],
        H4b: [1.96, 0, 1.29],

        Hx: [-1.72, 1.85, -0.15],
        Brx: [-0.62, 2.85, 0.05],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 2, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
        { from: 'C3', to: 'C4', order: 2, style: 'solid', opacity: 1 },
        ...DIENE_CH_BONDS,
        { from: 'Hx', to: 'Brx', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Hx', type: 'double', activeRange: [0.03, 0.42] },
        { from: ['Hx', 'Brx'], to: 'Brx', type: 'double', activeRange: [0.05, 0.42] },
        ...secondStepArrows,
      ],
      orbitals: [
        { atomId: 'C1', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
        { atomId: 'C2', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
        { atomId: 'C3', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
        { atomId: 'C4', type: 'pi', axis: [0, 1, 0], invertPhase: false, scale: 0.88, opacity: 0.5 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'C2'], label: 'C1=C2 键长' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2-C3 共轭单键' },
      ],
    },
    {
      t: 0.24,
      teaching: { title: '共用质子化 ‡', cue: '跟随双电子箭头，观察 H–Br 键断裂时哪一个端碳得到氢。', kind: 'transition' },
      stageName: '决速步质子化过渡态 TS1（全过程最高能垒）',
      description:
        '端基 C1=C2 π 电子进攻质子 H⁺，H-Br 键异裂。此步破坏了二烯共轭体系并产生高能碳正离子，是两条路径共同经历的最高活化能决速步（E = 86）。',
      energy: 86,
      positions: {
        C1: [-1.9, 0, -0.24],
        C2: [-0.62, 0, 0.34],
        C3: [0.62, 0, -0.34],
        C4: [1.88, 0, 0.22],

        H1a: [-2.74, -0.32, 0.36],
        H1b: [-1.96, -0.32, -1.28],
        H2: [-0.52, 0, 1.42],
        H3: [0.52, 0, -1.42],
        H4a: [2.78, 0, -0.36],
        H4b: [1.98, 0, 1.29],

        Hx: [-1.82, 1.28, -0.18],
        Brx: [-0.25, 2.88, 0.05],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'dashed', opacity: 0.7 },
        { from: 'C3', to: 'C4', order: 2, style: 'dashed', opacity: 0.85 },
        ...DIENE_CH_BONDS,
        { from: 'C1', to: 'Hx', order: 1, style: 'dashed', opacity: 0.65 },
        { from: 'Hx', to: 'Brx', order: 1, style: 'dashed', opacity: 0.5 },
      ],
      arrows: [
        { from: ['C1', 'C2'], to: 'Hx', type: 'double', activeRange: [0.03, 0.42] },
        { from: ['Hx', 'Brx'], to: 'Brx', type: 'double', activeRange: [0.05, 0.42] },
        ...secondStepArrows,
      ],
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.02, opacity: 0.62 },
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.52 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 0.92, opacity: 0.52 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C1', 'Hx'], label: 'C1···H 半键' },
        { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2···C3 键长' },
      ],
    },
    {
      t: 0.48,
      teaching: { title: '烯丙型正离子', cue: '找出三个相邻的共轭碳，再切换两种条件确认这一步仍相同。', kind: 'intermediate' },
      stageName: '共轭烯丙型碳正离子中间体 (Allylic Carbocation)',
      description:
        'H 加成到 C1 形成甲基，而 C2-C3-C4 三个 sp² 碳的平行 2p 轨道构成三中心二电子离域 π 体系：[CH₃-C⁺H-CH=CH₂ ↔ CH₃-CH=CH-C⁺H₂]！正电荷分散在仲碳 C2（因甲基给电子诱导，正电荷密度略高）与端基伯碳 C4 上。',
      energy: 56,
      positions: {
        C1: [-1.96, 0, -0.28],
        C2: [-0.62, 0, 0.34],
        C3: [0.62, 0, -0.34],
        C4: [1.9, 0, 0.24],

        H1a: [-2.78, -0.52, 0.22],
        H1b: [-1.98, -0.45, -1.28],
        Hx: [-2.12, 1.02, -0.58],
        H2: [-0.52, 0, 1.42],
        H3: [0.52, 0, -1.42],
        H4a: [2.8, 0, -0.34],
        H4b: [2.0, 0, 1.31],

        Brx: [0.35, 2.75, 0.12],
      },
      bonds: [
        { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
        { from: 'C2', to: 'C3', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C3', to: 'C4', order: 2, style: 'dashed', opacity: 0.78 },
        { from: 'C1', to: 'Hx', order: 1, style: 'solid', opacity: 1 },
        ...DIENE_CH_BONDS,
      ],
      arrows: secondStepArrows,
      orbitals: [
        { atomId: 'C2', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.18, opacity: 0.76 },
        { atomId: 'C3', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.02, opacity: 0.62 },
        { atomId: 'C4', type: 'p', axis: [0, 1, 0], invertPhase: false, scale: 1.12, opacity: 0.72 },
      ],
      measurements: [
        { type: 'distance', atomIds: ['C2', 'Brx'], label: 'Br⁻···C2 距离' },
        { type: 'distance', atomIds: ['C4', 'Brx'], label: 'Br⁻···C4 距离' },
      ],
    },
  ];
}

export const ch5DieneAddition: ReactionData = {
  id: 'ch5-conjugate-addition',
  chapter: 5,
  textbookSection: '第5章 5.8节',
  title: '1,3-丁二烯的亲电加成（1,2-加成 vs 1,4-共轭加成）',
  equation: 'CH₂=CH-CH=CH₂ + HBr → CH₃CHBr-CH=CH₂ (1,2-产物) + CH₃CH=CH-CH₂Br (1,4-产物)',
  equationNote: '1,3-丁二烯 + 溴化氢 ──▶ 3-溴-1-丁烯（1,2-加成） + 1-溴-2-丁烯（1,4-共轭加成）',
  mechanismType: '亲电加成',
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2' },
    { id: 'C3', element: 'C', label: 'C3' },
    { id: 'C4', element: 'C', label: 'C4' },
    { id: 'H1a', element: 'H' },
    { id: 'H1b', element: 'H' },
    { id: 'H2', element: 'H' },
    { id: 'H3', element: 'H' },
    { id: 'H4a', element: 'H' },
    { id: 'H4b', element: 'H' },
    { id: 'Hx', element: 'H', label: 'H (HBr)' },
    { id: 'Brx', element: 'Br', label: 'Br⁻' },
  ],
  variants: [
    {
      id: 'kinetic-12',
      conditionLabel: '低温（-80℃）— 动力学控制（1,2-加成主产物 81%）',
      equation: 'CH₂=CH-CH=CH₂ + HBr --(-80℃)--> CH₃CHBr-CH=CH₂ (1,2-主产物 81%) + CH₃CH=CH-CH₂Br (19%)',
      equationNote: '1,3-丁二烯 + 溴化氢 ──▶ 3-溴-1-丁烯（动力学控制主产物，端烯）',
      keyframes: [
        ...buildSharedPrefix(false),
        {
          t: 0.74,
          teaching: { title: '邻位捕获 ‡', cue: '追踪附近 Br⁻ 对 C2 的进攻，留意另一端双键的位置。', kind: 'transition' },
          stageName: '1,2-亲核进攻过渡态 TS2（低能垒 · 邻近离子对效应）',
          description:
            '在 -80℃ 低温下反应不可逆，产物比例由生成速率决定（动力学控制）！由于仲碳 C2 上的正电荷密度高于伯碳 C4，且刚解离出的 Br⁻ 距离 C2 更近（紧密离子对效应），Br⁻ 进攻 C2 的活化能更低（E = 68 < 76），反应速率更快！',
          energy: 68,
          positions: {
            C1: [-1.98, -0.15, -0.28],
            C2: [-0.62, 0.08, 0.34],
            C3: [0.64, 0, -0.34],
            C4: [1.9, 0, 0.24],

            H1a: [-2.8, -0.68, 0.22],
            H1b: [-2.0, -0.6, -1.28],
            Hx: [-2.14, 0.88, -0.58],
            H2: [-0.52, -0.28, 1.38],
            H3: [0.54, 0, -1.42],
            H4a: [2.8, 0, -0.34],
            H4b: [2.0, 0, 1.31],

            Brx: [-0.58, 2.25, 0.34],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C4', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'Hx', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'Brx', order: 1, style: 'dashed', opacity: 0.68 },
            ...DIENE_CH_BONDS,
          ],
          arrows: [{ from: 'Brx', to: 'C2', type: 'double', activeRange: [0.52, 0.94] }],
          orbitals: [
            { atomId: 'C2', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'Brx'], label: 'C2···Br 成键' },
            { type: 'distance', atomIds: ['C3', 'C4'], label: 'C3=C4 端双键' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '1,2-加成产物', cue: '定位碳骨架上新增的 H 和 Br，检查它们落在原二烯相邻的碳上。' },
          stageName: '动力学控制主产物：3-溴-1-丁烯 (1,2-加成, 81%)',
          description:
            '得到 1,2-加成主产物 3-溴-1-丁烯（单取代端基烯烃，E = 24）。虽然该产物生成最快，但单取代双键的热力学稳定性不如双取代内烯烃；若升温至 40℃，该产物可重新电离越过能垒转化为更稳定的 1,4-加成产物。',
          energy: 24,
          positions: {
            C1: [-2.0, -0.28, -0.28],
            C2: [-0.62, 0.12, 0.34],
            C3: [0.66, -0.08, -0.34],
            C4: [1.9, -0.08, 0.24],

            H1a: [-2.82, -0.8, 0.22],
            H1b: [-2.02, -0.72, -1.28],
            Hx: [-2.16, 0.76, -0.58],
            H2: [-0.52, -0.42, 1.32],
            H3: [0.56, -0.08, -1.42],
            H4a: [2.8, -0.08, -0.34],
            H4b: [2.0, -0.08, 1.31],

            Brx: [-0.65, 2.04, 0.45],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C4', order: 2, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'Hx', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'Brx', order: 1, style: 'solid', opacity: 1 },
            ...DIENE_CH_BONDS,
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C2', 'Brx'], label: 'C2-Br 键长' },
            { type: 'distance', atomIds: ['C3', 'C4'], label: 'C3=C4 双键' },
          ],
        },
      ],
    },
    {
      id: 'thermodynamic-14',
      conditionLabel: '升温（40℃）— 热力学控制（1,4-加成主产物 80%）',
      equation: 'CH₂=CH-CH=CH₂ + HBr --(40℃)--> CH₃CH=CH-CH₂Br (1,4-主产物 80%) + CH₃CHBr-CH=CH₂ (20%)',
      equationNote: '1,3-丁二烯 + 溴化氢 ──▶ 反-1-溴-2-丁烯（热力学控制主产物，更稳定内烯）',
      keyframes: [
        ...buildSharedPrefix(true),
        {
          t: 0.74,
          teaching: { title: '远端捕获 ‡', cue: '追踪 Br⁻ 对远端碳的进攻，同时观察哪一对内侧碳形成双键。', kind: 'transition' },
          stageName: '1,4-共轭进攻过渡态 TS2（双键内移协同过渡）',
          description:
            '在 40℃ 较高温度下，1,2-加成可逆解离回到烯丙型碳正离子，体系达到热力学平衡！Br⁻ 越过稍高能垒（E = 76）进攻空间位阻更小的端碳 C4，同时离域 π 电子向中间集中形成更稳定的 C2=C3 内双键。',
          energy: 76,
          positions: {
            C1: [-1.96, 0, -0.28],
            C2: [-0.64, 0, 0.34],
            C3: [0.64, 0, -0.34],
            C4: [1.92, 0.08, 0.24],

            H1a: [-2.78, -0.52, 0.22],
            H1b: [-1.98, -0.45, -1.28],
            Hx: [-2.12, 1.02, -0.58],
            H2: [-0.54, 0, 1.42],
            H3: [0.54, 0, -1.42],
            H4a: [2.8, -0.28, -0.32],
            H4b: [2.02, -0.28, 1.28],

            Brx: [1.88, 2.25, 0.28],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'Hx', order: 1, style: 'solid', opacity: 1 },
            { from: 'C4', to: 'Brx', order: 1, style: 'dashed', opacity: 0.68 },
            ...DIENE_CH_BONDS,
          ],
          arrows: [
            { from: 'Brx', to: 'C4', type: 'double', activeRange: [0.52, 0.94] },
            { from: ['C3', 'C4'], to: ['C2', 'C3'], type: 'double', activeRange: [0.54, 0.94] },
          ],
          orbitals: [
            { atomId: 'C4', type: 'sp3', axis: [0, 1, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
          ],
          measurements: [
            { type: 'distance', atomIds: ['C4', 'Brx'], label: 'C4···Br 成键' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 内双键' },
          ],
        },
        {
          t: 1.0,
          teaching: { title: '1,4-加成产物', cue: '定位端位溴与内移后的双键，和 1,2-路径的剩余双键对照。' },
          stageName: '热力学控制主产物：反-1-溴-2-丁烯 (1,4-加成, 80%)',
          description:
            '生成全过程能量最低（E = 12）的反-1-溴-2-丁烯！因为 C2=C3 为二取代内双键（两侧共有更多超共轭 C-H/C-C 键稳定双键），热力学稳定性显著高于单取代端烯 3-溴-1-丁烯，因此在平衡条件下占绝对优势（80%）。',
          energy: 12,
          positions: {
            C1: [-1.96, 0, -0.28],
            C2: [-0.66, 0, 0.34],
            C3: [0.66, 0, -0.34],
            C4: [1.96, 0.12, 0.24],

            H1a: [-2.78, -0.52, 0.22],
            H1b: [-1.98, -0.45, -1.28],
            Hx: [-2.12, 1.02, -0.58],
            H2: [-0.56, 0, 1.42],
            H3: [0.56, 0, -1.42],
            H4a: [2.82, -0.42, -0.28],
            H4b: [2.04, -0.42, 1.22],

            Brx: [1.98, 2.04, 0.38],
          },
          bonds: [
            { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
            { from: 'C2', to: 'C3', order: 2, style: 'solid', opacity: 1 },
            { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
            { from: 'C1', to: 'Hx', order: 1, style: 'solid', opacity: 1 },
            { from: 'C4', to: 'Brx', order: 1, style: 'solid', opacity: 1 },
            ...DIENE_CH_BONDS,
          ],
          orbitals: [],
          measurements: [
            { type: 'distance', atomIds: ['C4', 'Brx'], label: 'C4-Br 键长' },
            { type: 'distance', atomIds: ['C2', 'C3'], label: 'C2=C3 内双键' },
          ],
        },
      ],
    },
  ],
};
