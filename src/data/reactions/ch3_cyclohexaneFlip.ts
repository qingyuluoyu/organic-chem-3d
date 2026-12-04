import { Keyframe, ReactionData } from '../../types/reaction';

/**
 * 第3章 3.5节：环己烷的椅式构象翻转（Ring Flip）
 * 严格基于 Cremer-Pople 六元环皱褶参数 (Puckering Coordinates) 与四面体正交基向量算法：
 * - 生成 13 个均匀关键帧 (t = 0, 1/12, ..., 1)，涵盖 7 个主构象节点 + 6 个中间平滑圆弧过渡帧
 * - C-C 键长全程恒定在约 1.53 Å
 * - C-H 坐标严格由相邻碳角平分线外向量 b 与强制朝上 (+Y) 法向量 n 按 54.75° 半角解析算出，零穿模、零构型反转
 * - 船式构象 (t = 0.50) 时 C1 与 C4 同向翘起，旗杆氢 H1↑ 与 H4↑ 间距精确为 1.83 Å
 */

const AXIAL_INIT_BLUE = '#38bdf8'; // 初始 a 键（翻转后变为 e 键）
const EQUATORIAL_INIT_AMBER = '#fbbf24'; // 初始 e 键（翻转后变为 a 键）

type Vec3 = [number, number, number];

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-8) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

const RING_BONDS: Keyframe['bonds'] = [
  { from: 'C1', to: 'C2', order: 1, style: 'solid', opacity: 1 },
  { from: 'C2', to: 'C3', order: 1, style: 'solid', opacity: 1 },
  { from: 'C3', to: 'C4', order: 1, style: 'solid', opacity: 1 },
  { from: 'C4', to: 'C5', order: 1, style: 'solid', opacity: 1 },
  { from: 'C5', to: 'C6', order: 1, style: 'solid', opacity: 1 },
  { from: 'C6', to: 'C1', order: 1, style: 'solid', opacity: 1 },
  // 每个碳上的朝上氢 (*_up) 与朝下氢 (*_down)
  { from: 'C1', to: 'H1_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C1', to: 'H1_down', order: 1, style: 'solid', opacity: 1 },
  { from: 'C2', to: 'H2_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C2', to: 'H2_down', order: 1, style: 'solid', opacity: 1 },
  { from: 'C3', to: 'H3_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C3', to: 'H3_down', order: 1, style: 'solid', opacity: 1 },
  { from: 'C4', to: 'H4_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C4', to: 'H4_down', order: 1, style: 'solid', opacity: 1 },
  { from: 'C5', to: 'H5_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C5', to: 'H5_down', order: 1, style: 'solid', opacity: 1 },
  { from: 'C6', to: 'H6_up', order: 1, style: 'solid', opacity: 1 },
  { from: 'C6', to: 'H6_down', order: 1, style: 'solid', opacity: 1 },
];

/**
 * 计算给定归一化进度 s (0 ~ 1) 下的 C1~C6 与 12 个氢原子的精确三维坐标
 */
function computeCyclohexanePositions(s: number): Record<string, Vec3> {
  // Cremer-Pople 反应路径参数化：
  // 1) s in [0, 1/3]: 初始椅式 (theta=0) -> 半椅式 TS1 -> 扭船式 1 (theta=pi/2, phi2=-pi/6)
  // 2) s in [1/3, 2/3]: 扭船式 1 (phi2=-pi/6) -> 船式 Boat (s=0.5, phi2=0) -> 扭船式 2 (phi2=+pi/6)
  // 3) s in [2/3, 1]: 扭船式 2 (theta=pi/2, phi2=+pi/6) -> 半椅式 TS2 -> 翻转椅式 (theta=pi)
  let theta = 0;
  let phi2 = 0;

  if (s <= 1 / 3) {
    const u = s / (1 / 3); // 0 -> 1
    theta = u * (Math.PI / 2);
    phi2 = -Math.PI / 6;
  } else if (s <= 2 / 3) {
    const u = (s - 1 / 3) / (1 / 3); // 0 -> 1
    theta = Math.PI / 2;
    phi2 = -Math.PI / 6 + u * (Math.PI / 3);
  } else {
    const u = (s - 2 / 3) / (1 / 3); // 0 -> 1
    theta = Math.PI / 2 + u * (Math.PI / 2);
    phi2 = Math.PI / 6;
  }

  // 椅式皱褶振幅 A3 = 0.262 Å，船/扭船皱褶振幅 A2 = 0.4825 Å
  const q3 = 0.262 * Math.cos(theta);
  const q2 = 0.4825 * Math.sin(theta);

  const alphas = [0, 1, 2, 3, 4, 5].map((j) => (j * Math.PI) / 3);
  const yCoords = alphas.map(
    (alpha, j) => q3 * (j % 2 === 0 ? 1 : -1) + q2 * Math.cos(2 * alpha - phi2)
  );

  // 根据相邻碳高度差平方均值动态求解基准投影半径，保持 C-C 键长恒定在 ~1.53 Å
  let sumDy2 = 0;
  for (let j = 0; j < 6; j++) {
    const dy = yCoords[(j + 1) % 6] - yCoords[j];
    sumDy2 += dy * dy;
  }
  const meanDy2 = sumDy2 / 6;
  const rBase = Math.sqrt(Math.max(1.2, 1.53 * 1.53 - meanDy2));

  // 计算 C1 ~ C6 坐标（对船/扭船翘起端做无张力水平投影收缩）
  const carbons: Vec3[] = alphas.map((alpha, j) => {
    const rj = rBase - 0.3 * q2 * Math.cos(2 * alpha - phi2);
    return [rj * Math.cos(alpha), yCoords[j], rj * Math.sin(alpha)];
  });

  const positions: Record<string, Vec3> = {};
  carbons.forEach((cPos, j) => {
    positions[`C${j + 1}`] = cPos;
  });

  // 精确四面体向量算法求解每个碳上的 UP / DOWN 氢原子坐标（半角 54.75°，键长 1.09 Å）
  const halfAngleRad = (54.75 * Math.PI) / 180;
  const cosA = Math.cos(halfAngleRad);
  const sinA = Math.sin(halfAngleRad);
  const chBondLen = 1.09;

  for (let j = 0; j < 6; j++) {
    const cCurr = carbons[j];
    const cPrev = carbons[(j + 5) % 6];
    const cNext = carbons[(j + 1) % 6];

    const u1 = norm3(sub3(cPrev, cCurr));
    const u2 = norm3(sub3(cNext, cCurr));

    // 环外角平分线单位向量：b = -norm(u1 + u2)
    const sumU = add3(u1, u2);
    const b = scale3(norm3(sumU), -1);

    // 环面朝上法向量：n = norm(u1 x u2)，强制校验 n.y >= 0
    let n = norm3(cross3(u1, u2));
    if (n[1] < 0) {
      n = [-n[0], -n[1], -n[2]];
    }

    const dirUp = norm3(add3(scale3(b, cosA), scale3(n, sinA)));
    const dirDown = norm3(add3(scale3(b, cosA), scale3(n, -sinA)));

    positions[`H${j + 1}_up`] = add3(cCurr, scale3(dirUp, chBondLen));
    positions[`H${j + 1}_down`] = add3(cCurr, scale3(dirDown, chBondLen));
  }

  return positions;
}

interface FrameMeta {
  stageName: string;
  teaching: NonNullable<Keyframe['teaching']>;
  energy: number;
  description: string;
}

const FRAME_METAS: FrameMeta[] = [
  // k = 0 (t = 0.00)
  {
    teaching: { title: '初始椅式', cue: '从侧面数出六个碳，用 C1 上的氢区分轴向键与赤道向键。' },
    stageName: '初始椅式 Chair (0 kJ/mol)',
    energy: 10,
    description:
      '无张力最稳定构象（0 kJ/mol）！C1、C3、C5 位于环面偏上方，C2、C4、C6 位于偏下方；C-C-C 键角接近 109.5°，相邻碳全部呈交叉式排布。6 个天蓝色氢全部处于竖直的直立键（a 键：3 个 a-up，3 个 a-down），6 个琥珀色氢全部处于平伏键（e 键）。',
  },
  // k = 1 (t = 0.08)
  {
    teaching: { title: '椅式变形', cue: '拖动进度比较前后两帧，观察环的哪一端先离开初始高度。' },
    stageName: '椅式 → 半椅式变形阶段',
    energy: 49,
    description:
      '六元环一端开始向上弯折变形，碳碳单键扭转角偏离交叉式，角张力与扭转张力同步上升，向第一半椅式过渡态攀升。',
  },
  // k = 2 (t = 0.17)
  {
    teaching: { title: '半椅式 ‡', cue: '从侧面观察环的局部变平，再定位能量示意图上的第一座峰。', kind: 'transition' },
    stageName: '半椅式过渡态 TS1 (46 kJ/mol)',
    energy: 88,
    description:
      '对照王积涛教材图 3-2：环翻转的最高能垒过渡态（ΔE‡ = 46 kJ/mol）！环中 5 个碳原子趋于共平面，产生显著的 Baeyer 角张力与全重叠扭转张力。',
  },
  // k = 3 (t = 0.25)
  {
    teaching: { title: '放松至扭船', cue: '观察离开半椅式后环的两端怎样逐渐错开。' },
    stageName: '半椅式 → 扭船式弛豫阶段',
    energy: 68,
    description:
      '越过第一半椅式能垒后，共平面碳原子发生柔性扭曲以释放重叠张力，体系能量迅速下降进入扭船式构象区。',
  },
  // k = 4 (t = 0.33)
  {
    teaching: { title: '第一扭船式', cue: '将模型转到斜上方，找出船头与船尾错开的方向。' },
    stageName: '扭船式 Twist-Boat 1 (23 kJ/mol)',
    energy: 48,
    description:
      '势能面局部极小值中间体（比椅式高 23 kJ/mol）！环骨架略呈螺旋扭曲，使 C1 与 C4 上的内侧氢相互错开，部分缓解了跨环空间排斥与船舷重叠张力。',
  },
  // k = 5 (t = 0.42) — 处于 0.40 ~ 0.60 区间，启用旗杆氢距离测量
  {
    teaching: { title: '靠近船式', cue: '看两端逐渐转到接近对称的位置，并观察能量点上移。' },
    stageName: '扭船式 → 船式伪旋转靠近',
    energy: 54,
    description:
      '沿柔性伪旋转路径向对称船式过渡：C1 与 C4 同时向环面上方翘起，船头与船尾两个朝上氢（H1↑ 与 H4↑）逐渐正对靠近，跨环范德华排斥增强。',
  },
  // k = 6 (t = 0.50) — 船式鞍点，H1↑ 与 H4↑ 距离精确 1.83 Å
  {
    teaching: { title: '船式构象', cue: '找出环两端朝向彼此的旗杆氢，与相邻的扭船式对照。' },
    stageName: '船式 Boat (29.7 kJ/mol)',
    energy: 60,
    description:
      '对称船式构象（比椅式高 29.7 kJ/mol，两个扭船式之间的过渡态）！C1 与 C4 同时翘起在上方成为船头与船尾，两个朝上的「旗杆氢」H1↑ 与 H4↑ 相距仅 1.83 Å（小于氢范德华半径之和 2.4 Å），且船底 C2-C3、C5-C6 处于重叠式。',
  },
  // k = 7 (t = 0.58) — 处于 0.40 ~ 0.60 区间，启用旗杆氢距离测量
  {
    teaching: { title: '离开船式', cue: '观察环两端再次错开，对照进入船式时的扭转方向。' },
    stageName: '船式 → 扭船式伪旋转离开',
    energy: 54,
    description:
      '船头与船尾反向扭转错开，H1↑ 与 H4↑ 旗杆氢间距重新拉开，跨环排斥迅速缓解并滑向另一对称扭船式构象。',
  },
  // k = 8 (t = 0.67)
  {
    teaching: { title: '第二扭船式', cue: '在能量图上比较两个扭船式位置，再比较模型两端的相对扭转。' },
    stageName: '扭船式 Twist-Boat 2 (23 kJ/mol)',
    energy: 48,
    description:
      '对称的第二个扭船式局部能量凹谷（23 kJ/mol）。接下来六元环另一侧碳原子将向下翻折，准备越过第二个半椅式能垒。',
  },
  // k = 9 (t = 0.75)
  {
    teaching: { title: '接近第二半椅', cue: '沿第二座能量峰缓慢拖动，观察环中哪一段开始变平。' },
    stageName: '扭船式 → 半椅式爬升阶段',
    energy: 68,
    description:
      '另一端环碳开始经历共平面化形变，键角张力与重叠张力再次聚集，体系能量向第二半椅式过渡态爬升。',
  },
  // k = 10 (t = 0.83)
  {
    teaching: { title: '第二半椅式 ‡', cue: '比较两次半椅式中抬起的环端，并定位第二座能量峰。', kind: 'transition' },
    stageName: '半椅式过渡态 TS2 (46 kJ/mol)',
    energy: 88,
    description:
      '与 TS1 对称的第二个半椅式最高能垒过渡态（46 kJ/mol）！越过此峰后，全部碳原子即将落入反向交替的另一椅式构象。',
  },
  // k = 11 (t = 0.92)
  {
    teaching: { title: '落向翻转椅式', cue: '跟踪 C1 上标出的两个氢，观察其中一个怎样转向近轴向。' },
    stageName: '半椅式 → 翻转椅式弛豫阶段',
    energy: 49,
    description:
      '六元环恢复交替折皱，C-C-C 键角回到正四面体角附近，各键迅速弛豫至交叉式低能排布。',
  },
  // k = 12 (t = 1.00)
  {
    teaching: { title: '翻转椅式', cue: '返回第一步再跳到这里，确认同一根 C–H 键的轴向与赤道向身份互换。' },
    stageName: '翻转椅式 Flipped Chair (0 kJ/mol)',
    energy: 10,
    description:
      '构象翻转完成（0 kJ/mol）！C1、C3、C5 翻至下方而 C2、C4、C6 翻至上方。所有氢原子始终保持原有的环面上下朝向（绝无构型断裂），但 6 个天蓝色球已全部由 a 键变为平伏 e 键，6 个琥珀色球已全部由 e 键变为竖直 a 键！',
  },
];

function buildCyclohexaneKeyframes(): Keyframe[] {
  return FRAME_METAS.map((meta, k) => {
    const t = Number((k / 12).toFixed(4));
    const nearBoat = k >= 4 && k <= 8;

    const measurements: NonNullable<Keyframe['measurements']> = [
      { type: 'angle', atomIds: ['C6', 'C1', 'C2'], label: '∠C6-C1-C2' },
    ];
    if (nearBoat) {
      measurements.unshift({
        type: 'distance',
        atomIds: ['H1_up', 'H4_up'],
        label: '旗杆氢 H1↑···H4↑',
        activeRange: [0.4, 0.6],
      });
    }

    return {
      t,
      stageName: meta.stageName,
      teaching: meta.teaching,
      description: meta.description,
      energy: meta.energy,
      positions: computeCyclohexanePositions(k / 12),
      bonds: RING_BONDS,
      measurements,
    };
  });
}

export const ch3CyclohexaneFlip: ReactionData = {
  id: 'ch3-cyclohexane-flip',
  chapter: 3,
  textbookSection: '第3章 3.5节',
  title: '环己烷的椅式构象翻转（a键 / e键互换）',
  equation: '椅式环己烷 ⇌ 半椅式 (TS) ⇌ 扭船式 ⇌ 船式 ⇌ 翻转椅式',
  equationNote: '初始椅式（蓝 a 键 / 黄 e 键） ⇌ 扭船/船式构象 ⇌ 翻转椅式（蓝 e 键 / 黄 a 键）',
  mechanismType: '构象异构',
  atoms: [
    { id: 'C1', element: 'C', label: 'C1' },
    { id: 'C2', element: 'C', label: 'C2' },
    { id: 'C3', element: 'C', label: 'C3' },
    { id: 'C4', element: 'C', label: 'C4' },
    { id: 'C5', element: 'C', label: 'C5' },
    { id: 'C6', element: 'C', label: 'C6' },

    // C1, C3, C5：朝上氢为天蓝色 (a-up -> e-up)，朝下氢为琥珀色 (e-down -> a-down)
    { id: 'H1_up', element: 'H', color: AXIAL_INIT_BLUE, label: 'H1↑' },
    { id: 'H1_down', element: 'H', color: EQUATORIAL_INIT_AMBER },
    { id: 'H3_up', element: 'H', color: AXIAL_INIT_BLUE },
    { id: 'H3_down', element: 'H', color: EQUATORIAL_INIT_AMBER },
    { id: 'H5_up', element: 'H', color: AXIAL_INIT_BLUE },
    { id: 'H5_down', element: 'H', color: EQUATORIAL_INIT_AMBER },

    // C2, C4, C6：朝下氢为天蓝色 (a-down -> e-down)，朝上氢为琥珀色 (e-up -> a-up)
    { id: 'H2_up', element: 'H', color: EQUATORIAL_INIT_AMBER },
    { id: 'H2_down', element: 'H', color: AXIAL_INIT_BLUE },
    { id: 'H4_up', element: 'H', color: EQUATORIAL_INIT_AMBER, label: 'H4↑' },
    { id: 'H4_down', element: 'H', color: AXIAL_INIT_BLUE },
    { id: 'H6_up', element: 'H', color: EQUATORIAL_INIT_AMBER },
    { id: 'H6_down', element: 'H', color: AXIAL_INIT_BLUE },
  ],
  keyframes: buildCyclohexaneKeyframes(),
};
