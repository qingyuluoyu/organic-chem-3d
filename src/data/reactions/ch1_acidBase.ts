import { ReactionData } from '../../types/reaction';

/**
 * 第1章 1.4节：Lewis 酸碱电子转移配位反应（BF3 + :NH3 -> F3B⁻-⁺NH3）
 * 展示有机化学最本质的电子流动规律：富电子亲核试剂/Lewis碱 (:NH3 HOMO) 填入缺电子亲电试剂/Lewis酸 (BF3 空 2p LUMO)
 */
export const ch1AcidBase: ReactionData = {
  id: 'ch1-acid-base',
  chapter: 1,
  textbookSection: '第1章 1.4节',
  title: 'Lewis 酸碱电子转移与配位共价键形成',
  equation: 'BF₃ + :NH₃ → F₃B⁻-⁺NH₃',
  equationNote: '三氟化硼（缺电子 Lewis 酸） + 氨（富电子 Lewis 碱） ──▶ 三氟化硼-氨络合物',
  mechanismType: '酸碱反应',
  atoms: [
    { id: 'B1', element: 'B', label: 'B (Lewis 酸)' },
    { id: 'F1', element: 'F', label: 'F' },
    { id: 'F2', element: 'F' },
    { id: 'F3', element: 'F' },
    { id: 'N1', element: 'N', label: ':NH₃ (Lewis 碱)' },
    { id: 'H1', element: 'H' },
    { id: 'H2', element: 'H' },
    { id: 'H3', element: 'H' },
  ],
  keyframes: [
    {
      t: 0.0,
      teaching: { title: '找电子对', cue: '比较平面的 BF₃ 和三角锥形的 NH₃，找出供电子的氮与接受电子的硼。' },
      stageName: '反应物靠近：平面 sp² 缺电子 BF₃ 与三角锥 :NH₃',
      description:
        '有机反应中绝大多数极性反应的本质都是广义的 Lewis 酸碱相互作用！三氟化硼（BF₃）中心硼原子外层仅有 6 个价电子，呈 120.0° 平面三角形（sp² 杂化），拥有垂直朝向右侧的空 2p 轨道（LUMO，电子对受体）；氨（:NH₃）氮原子拥有一对 sp³ 孤对电子（HOMO，电子对给予体）。',
      energy: 56,
      positions: {
        B1: [-1.15, 0, 0],
        // YZ 平面精确 120.0° 平面三角形 (B-F = 1.32 Å)
        F1: [-1.15, 1.32, 0],
        F2: [-1.15, -0.66, 1.143],
        F3: [-1.15, -0.66, -1.143],

        N1: [1.65, 0, 0],
        H1: [2.02, 0.96, 0],
        H2: [2.02, -0.48, 0.83],
        H3: [2.02, -0.48, -0.83],
      },
      bonds: [
        { from: 'B1', to: 'F1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F3', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [{ from: 'N1', to: 'B1', type: 'double', activeRange: [0.05, 0.82] }],
      orbitals: [
        { atomId: 'B1', type: 'p', axis: [1, 0, 0], invertPhase: false, scale: 1.18, opacity: 0.75 },
        { atomId: 'N1', type: 'sp3', axis: [-1, 0, 0], invertPhase: false, scale: 1.05, opacity: 0.68 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['F1', 'B1', 'F2'], label: 'BF₃(sp²) ∠F-B-F' },
        { type: 'distance', atomIds: ['B1', 'N1'], label: 'B···N 距离' },
      ],
    },
    {
      t: 0.5,
      teaching: { title: '形成 B–N 键 ‡', cue: '打开轨道图层，观察氮孤对电子所在方向怎样对准硼的空轨道。', kind: 'transition' },
      stageName: 'HOMO–LUMO 前线轨道同相重叠过渡态 TS‡',
      description:
        ':NH₃ 的最高占有孤对轨道（HOMO）向 BF₃ 的最低未占空 2p 轨道（LUMO）给出一对电子（双电子弯箭头 N → B），硼原子开始由 sp² 平面向左折叠向 sp³ 四面体转变。',
      energy: 64,
      positions: {
        B1: [-0.88, 0, 0],
        F1: [-1.12, 1.32, 0],
        F2: [-1.12, -0.66, 1.14],
        F3: [-1.12, -0.66, -1.14],

        N1: [1.05, 0, 0],
        H1: [1.42, 0.96, 0],
        H2: [1.42, -0.48, 0.83],
        H3: [1.42, -0.48, -0.83],
      },
      bonds: [
        { from: 'B1', to: 'F1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F3', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'N1', order: 1, style: 'dashed', opacity: 0.68 },
        { from: 'N1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
      ],
      arrows: [{ from: 'N1', to: 'B1', type: 'double', activeRange: [0.05, 0.82] }],
      orbitals: [
        { atomId: 'B1', type: 'sp3', axis: [1, 0, 0], invertPhase: false, scale: 1.0, opacity: 0.6 },
        { atomId: 'N1', type: 'sp3', axis: [-1, 0, 0], invertPhase: false, scale: 0.95, opacity: 0.58 },
      ],
      measurements: [
        { type: 'angle', atomIds: ['F1', 'B1', 'F2'], label: '∠F-B-F 重杂化' },
        { type: 'distance', atomIds: ['B1', 'N1'], label: 'B···N 成键' },
      ],
    },
    {
      t: 1.0,
      teaching: { title: '配位产物', cue: '观察硼从近似平面变成四面体，并在模型中找出新增的 B–N 键。' },
      stageName: '产物态：偶极配位化合物 F₃B⁻–⁺NH₃（满足八隅体）',
      description:
        '配位共价键形成，反应显著放热！硼原子达到稳定的 8 电子八隅体结构并重杂化为 109.5° 正四面体构型（带形式负电荷 B⁻），氮原子带形式正电荷（N⁺），两端基团采取交叉式排布。',
      energy: 14,
      positions: {
        B1: [-0.8, 0, 0],
        // B1 标准 109.5° 四面体 (B-F = 1.38 Å: dx = -0.46, r = 1.30)
        F1: [-1.26, 1.3, 0],
        F2: [-1.26, -0.65, 1.126],
        F3: [-1.26, -0.65, -1.126],

        N1: [0.8, 0, 0],
        // 与左侧氟原子严格错开 60° 形成交叉式构象
        H1: [1.14, -0.96, 0],
        H2: [1.14, 0.48, 0.83],
        H3: [1.14, 0.48, -0.83],
      },
      bonds: [
        { from: 'B1', to: 'F1', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F2', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'F3', order: 1, style: 'solid', opacity: 1 },
        { from: 'B1', to: 'N1', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H1', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H2', order: 1, style: 'solid', opacity: 1 },
        { from: 'N1', to: 'H3', order: 1, style: 'solid', opacity: 1 },
      ],
      orbitals: [],
      measurements: [
        { type: 'angle', atomIds: ['F1', 'B1', 'F2'], label: 'B⁻(sp³) ∠F-B-F' },
        { type: 'distance', atomIds: ['B1', 'N1'], label: 'B⁻-N⁺ 配位键' },
      ],
    },
  ],
};
