import { Keyframe, ReactionData } from '../../types/reaction';

type Point = [number, number, number];
type Bond = Keyframe['bonds'][number];

const single = (from: string, to: string): Bond => ({ from, to, order: 1, style: 'solid', opacity: 1 });
const partial = (from: string, to: string, opacity: number): Bond => ({ from, to, order: 1, style: 'dashed', opacity });
const carbonSingle = single('Cb', 'Ca');
const carbonDouble: Bond = { ...carbonSingle, order: 2 };
const retainedBonds = [
  single('Cb', 'Hb2'), single('Cb', 'Hb3'),
  single('Ca', 'Ha1'), single('Ca', 'Ha2'),
  single('O', 'Ho'),
];
const reactantBonds = [...retainedBonds, carbonSingle, single('Cb', 'Hb'), single('Ca', 'Br')];
const productBonds = [...retainedBonds, carbonDouble, single('O', 'Hb')];
const initialBetaAngle = Math.PI / 3;
const antiBetaAngle = Math.PI;

function betaHydrogens(angle: number): [Point, Point, Point] {
  const position = (offset: number): Point => [
    -1.13, 1.02 * Math.cos(angle + offset), 1.02 * Math.sin(angle + offset),
  ];
  return [position(0), position(-2 * Math.PI / 3), position(2 * Math.PI / 3)];
}

function hydroxide([x, y, z]: Point) {
  const O: Point = [x, y, z];
  const Ho: Point = [x - 0.62, y - 0.74, z];
  return { O, Ho };
}

function substrate(angle: number): Keyframe['positions'] {
  const [Hb, Hb2, Hb3] = betaHydrogens(angle);
  return {
    Ca: [0.77, 0, 0], Cb: [-0.77, 0, 0],
    Br: [1.42, 1.85, 0], Ha1: [1.13, -0.51, 0.88], Ha2: [1.13, -0.51, -0.88],
    Hb, Hb2, Hb3,
  };
}

const antiperiplanar: NonNullable<Keyframe['measurements']>[number] = {
  type: 'dihedral', atomIds: ['Hb', 'Cb', 'Ca', 'Br'], label: 'β-H–Cβ–Cα–Br 二面角',
  activeRange: [0, 0.71], labelOffset: [0, 0.58, 0],
};
const bondLengths: NonNullable<Keyframe['measurements']> = [
  { type: 'distance', atomIds: ['Cb', 'Hb'], label: 'Cβ–Hβ 距离', activeRange: [0, 0.71], labelOffset: [-0.5, 0.03, 0] },
  { type: 'distance', atomIds: ['Ca', 'Br'], label: 'Cα–Br 距离', activeRange: [0, 0.71], labelOffset: [0.50, 0.02, 0] },
  { type: 'distance', atomIds: ['Cb', 'Ca'], label: 'Cβ–Cα 距离', labelOffset: [0, -0.30, 0] },
];
const waterLengths: NonNullable<Keyframe['measurements']> = [
  { type: 'distance', atomIds: ['O', 'Hb'], label: '新 O–H 键长', labelOffset: [0, -0.28, 0] },
  { type: 'distance', atomIds: ['Cb', 'Ca'], label: 'C=C 键长', labelOffset: [0, -0.29, 0] },
];
const electronFlow: NonNullable<Keyframe['arrows']> = [
  { from: 'O', to: 'Hb', type: 'double', activeRange: [0.28, 0.70], curveHeight: 0.56, arcNormal: [-1, 0, 0] },
  { from: ['Cb', 'Hb'], to: ['Cb', 'Ca'], type: 'double', activeRange: [0.28, 0.70], curveHeight: 0.54, arcNormal: [0, 0, 1] },
  { from: ['Ca', 'Br'], to: 'Br', type: 'double', activeRange: [0.28, 0.70], curveHeight: 0.46, arcNormal: [1, 0, 0] },
];

export const e2Reaction: ReactionData = {
  id: 'ch8-e2',
  chapter: 8,
  textbookSection: '第8章 · 消去反应专题',
  title: 'E2 双分子消去（溴乙烷 → 乙烯）',
  equation: 'CH₃CH₂Br + OH⁻ → CH₂=CH₂ + H₂O + Br⁻',
  equationNote: '溴乙烷与氢氧根的 E2 路径示意。α 碳直接连溴，邻位为 β 碳。势能与几何为教学模型。',
  mechanismType: '亲核取代与消除',
  atoms: [
    { id: 'Ca', element: 'C', label: 'Cα' },
    { id: 'Cb', element: 'C', label: 'Cβ' },
    { id: 'Br', element: 'Br', label: 'Br' },
    { id: 'Hb', element: 'H', label: 'β-H', color: '#f3d681' },
    { id: 'Hb2', element: 'H' },
    { id: 'Hb3', element: 'H' },
    { id: 'Ha1', element: 'H' },
    { id: 'Ha2', element: 'H' },
    { id: 'O', element: 'O', label: 'O' },
    { id: 'Ho', element: 'H' },
  ],
  keyframes: [
    {
      t: 0,
      stageName: '确定 α-碳与 β-氢',
      teaching: { title: '识别 β-H', cue: '找出与 Br 相连的 Cα 和隔一个碳的高亮 β-H，查看两根键之间的二面角。' },
      description: '溴乙烷的 Cα–Cβ 单键可以旋转。模型先选一个与 C–Br 相差 60° 的 β-H。旋转时追踪同一颗氢，便于比较反式共平面的位置。',
      energy: 17,
      rotationToNext: {
        axisAtomIds: ['Cb', 'Ca'],
        atomIds: ['Hb', 'Hb2', 'Hb3'],
        angleRadians: antiBetaAngle - initialBetaAngle,
        teaching: { title: '绕 Cα–Cβ 单键旋转', cue: '追踪同一颗 β-H，观察它与 C–Br 之间的二面角如何从 60° 转向 180°。' },
      },
      positions: { ...substrate(initialBetaAngle), ...hydroxide([-2.72, -2.58, 0]) },
      bonds: reactantBonds,
      measurements: [antiperiplanar, ...bondLengths],
    },
    {
      t: 0.24,
      stageName: '反式共平面预组织',
      teaching: { title: '对准 180°', cue: '确认读数为 180°，观察 β-H 与 Br 位于 Cβ–Cα 轴的两侧。' },
      description: 'Hβ、Cβ、Cα 和 Br 位于同一平面，Cβ–Hβ 与 Cα–Br 的二面角为 180°。碱的氧朝向 β-H，两根待断裂的键仍完整。这个视图展示反应物构象。',
      energy: 38,
      positions: { ...substrate(antiBetaAngle), ...hydroxide([-2.05, -2.58, 0]) },
      bonds: reactantBonds,
      measurements: [antiperiplanar, ...bondLengths],
    },
    {
      t: 0.52,
      stageName: '协同消去过渡态',
      teaching: { title: '协同消去 ‡', cue: '沿三条电子箭头同时看夺氢、C=C 开始形成和 Br 离去。' , kind: 'transition' },
      description: '氧的孤对电子指向 β-H，Cβ–Hβ 键的电子对移向两碳之间，Cα–Br 键的电子对移向溴。三项变化在同一个基本步骤中发生，曲线示意只有一座反应能垒。',
      energy: 89,
      positions: {
        Ca: [0.71, 0, 0], Cb: [-0.71, 0, 0],
        Br: [1.43, 2.08, 0], Hb: [-1.22, -1.31, 0],
        Ha1: [1.20, -0.30, 0.93], Ha2: [1.20, -0.30, -0.93],
        Hb2: [-1.20, 0.30, 0.93], Hb3: [-1.20, 0.30, -0.93],
        ...hydroxide([-1.84, -2.35, 0]),
      },
      bonds: [...retainedBonds, carbonSingle, partial('Ca', 'Br', 0.64),
        partial('Cb', 'Hb', 0.52), partial('O', 'Hb', 0.64)],
      arrows: electronFlow,
      orbitals: [
        { atomId: 'Ca', type: 'p', axis: [0, 1, 0], opacity: 0.62, scale: 0.9 },
        { atomId: 'Cb', type: 'p', axis: [0, 1, 0], opacity: 0.62, scale: 0.9 },
      ],
      measurements: [antiperiplanar, ...bondLengths],
    },
    {
      t: 0.78,
      stageName: '生成乙烯和水',
      teaching: { title: '形成 C=C', cue: '找出两碳间已成形的双键，并确认高亮的 β-H 现在连在水的氧上。' },
      description: '新形成的乙烯和水已经具有各自的连接关系，携带原成键电子对的溴离子离开。',
      energy: 31,
      positions: {
        Ca: [0.67, 0, 0], Cb: [-0.67, 0, 0],
        Br: [2.49, 2.14, 0], Hb: [-1.08, -2.41, 0],
        Ha1: [1.21, 0.40, 0.84], Ha2: [1.21, -0.40, -0.84],
        Hb2: [-1.21, 0.40, 0.84], Hb3: [-1.21, -0.40, -0.84],
        ...hydroxide([-1.95, -2.00, 0]),
      },
      bonds: productBonds,
      measurements: waterLengths,
    },
    {
      t: 1,
      stageName: '乙烯、水和溴离子分离',
      teaching: { title: '辨认三种产物', cue: '旋转乙烯，检查两碳与四颗氢是否共面，再辨认 Br⁻ 和水。' },
      description: '乙烯中的碳为近似平面的 sp² 几何。一次 E2 消去生成乙烯、水和溴离子。将曲线拖回峰顶，可以重新定位三组协同变化。',
      energy: 16,
      positions: {
        Ca: [0.67, 0, 0], Cb: [-0.67, 0, 0],
        Br: [3.40, 1.58, 0], Hb: [-1.56, -2.61, 0],
        Ha1: [1.21, 0.64, 0.68], Ha2: [1.21, -0.64, -0.68],
        Hb2: [-1.21, 0.64, 0.68], Hb3: [-1.21, -0.64, -0.68],
        ...hydroxide([-2.43, -2.20, 0]),
      },
      bonds: productBonds,
      measurements: waterLengths,
    },
  ],
};
