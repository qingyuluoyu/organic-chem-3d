import { AnchorPoint, Keyframe, KeyframeRotation, MeasurementType, TeachingNote } from '../types/reaction';

export interface InterpolatedBond {
  key: string;
  from: string;
  to: string;
  order: 1 | 2 | 3;
  secondaryOpacity: number; // 多重键副键透明度过渡
  style: 'solid' | 'dashed';
  dashFactor: number; // 0 = 实线, 1 = 虚线
  opacity: number;
}

export interface InterpolatedOrbital {
  atomId: string;
  type: 'p' | 'sp3' | 'sp2' | 'pi';
  axis: [number, number, number];
  invertPhase: boolean;
  scale: number;
  opacity: number;
}

export interface InterpolatedArrow {
  key: string;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  type: 'double' | 'fishhook';
  activeRange: [number, number];
  intensity: number; // 0 ~ 1 发光强度
  flowProgress: number; // 在 activeRange 内的归一化进度 0 ~ 1
  curveHeight?: number;
  arcNormal?: [number, number, number];
}

export interface ComputedMeasurement {
  key: string;
  type: MeasurementType;
  atomIds: string[];
  label: string;
  valueText: string;
  points: [number, number, number][];
  labelOffset?: [number, number, number];
}

export interface FrameSnapshot {
  t: number;
  activeKeyframeIndex: number;
  stageName: string;
  description: string;
  motionTeaching?: TeachingNote;
  energy: number;
  positions: Record<string, [number, number, number]>;
  bonds: InterpolatedBond[];
  orbitals: InterpolatedOrbital[];
  arrows: InterpolatedArrow[];
  measurements: ComputedMeasurement[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Hermite 平滑步进函数：让关键帧（尤其是过渡态 TS）附近的能量峰谷和几何构象自然平滑无折角
 */
export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function normalizeVec3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len < 1e-6) return [0, 1, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

type Point3 = [number, number, number];

function applyAxisRotation(
  positions: Keyframe['positions'],
  startPositions: Keyframe['positions'],
  rotation: KeyframeRotation,
  progress: number,
) {
  const [originId, tipId] = rotation.axisAtomIds;
  const origin = startPositions[originId];
  const tip = startPositions[tipId];
  if (!origin || !tip) return;

  const axis: Point3 = [tip[0] - origin[0], tip[1] - origin[1], tip[2] - origin[2]];
  const length = Math.hypot(...axis);
  if (length < 1e-6) return;
  const [x, y, z] = axis.map(component => component / length);
  const angle = rotation.angleRadians * progress;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);

  for (const id of rotation.atomIds) {
    const point = startPositions[id];
    if (!point) continue;
    const [dx, dy, dz] = point.map((coordinate, axisIndex) => coordinate - origin[axisIndex]);
    // 罗德里格斯旋转公式保留键长和绕轴转动的一组原子之间的距离。
    const axialWeight = (x * dx + y * dy + z * dz) * (1 - cosine);
    positions[id] = [
      origin[0] + dx * cosine + (y * dz - z * dy) * sine + x * axialWeight,
      origin[1] + dy * cosine + (z * dx - x * dz) * sine + y * axialWeight,
      origin[2] + dz * cosine + (x * dy - y * dx) * sine + z * axialWeight,
    ];
  }
}

function dihedralDegrees(a: Point3, b: Point3, c: Point3, d: Point3): number | undefined {
  const axis: Point3 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
  const length = Math.hypot(...axis);
  if (length < 1e-6) return undefined;
  const [x, y, z] = axis.map(component => component / length);

  function project(outer: Point3, inner: Point3): Point3 {
    const [dx, dy, dz] = outer.map((component, index) => component - inner[index]);
    const axial = dx * x + dy * y + dz * z;
    return [dx - axial * x, dy - axial * y, dz - axial * z];
  }

  const p = project(a, b);
  const q = project(d, c);
  const lengthProduct = Math.hypot(...p) * Math.hypot(...q);
  if (lengthProduct < 1e-8) return undefined;
  const cosine = (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / lengthProduct;
  return Math.acos(clamp(cosine, -1, 1)) * 180 / Math.PI;
}

/**
 * 解析锚点（单原子 ID 或两原子连线中点）的实时 3D 坐标
 */
export function resolveAnchorPoint(
  anchor: AnchorPoint,
  positions: Record<string, [number, number, number]>
): [number, number, number] | null {
  if (typeof anchor === 'string') {
    return positions[anchor] ?? null;
  }
  const p1 = positions[anchor[0]];
  const p2 = positions[anchor[1]];
  if (!p1 || !p2) return null;
  return [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, (p1[2] + p2[2]) * 0.5];
}

/**
 * 计算任意归一化时间点 t (0~1) 的平滑势能值，确保 2D 势能曲线与 3D 构象严格一致
 */
export function evaluateEnergyAt(keyframes: Keyframe[], rawT: number): number {
  if (keyframes.length === 0) return 0;
  if (keyframes.length === 1) return keyframes[0].energy;

  const t = clamp(rawT, 0, 1);
  if (t <= keyframes[0].t) return keyframes[0].energy;
  if (t >= keyframes[keyframes.length - 1].t) return keyframes[keyframes.length - 1].energy;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (t >= k0.t && t <= k1.t) {
      const span = Math.max(1e-6, k1.t - k0.t);
      const localT = smoothstep((t - k0.t) / span);
      return lerp(k0.energy, k1.energy, localT);
    }
  }
  return keyframes[keyframes.length - 1].energy;
}

/**
 * 核心剧本插值函数：根据 keyframes 与当前 progress (0~1) 生成完整 3D 渲染快照
 */
export function interpolateReactionFrame(
  keyframes: Keyframe[],
  rawProgress: number
): FrameSnapshot {
  const t = clamp(rawProgress, 0, 1);
  if (keyframes.length === 0) {
    return {
      t,
      activeKeyframeIndex: 0,
      stageName: '',
      description: '',
      energy: 0,
      positions: {},
      bonds: [],
      orbitals: [],
      arrows: [],
      measurements: [],
    };
  }

  // 查找当前所处的区间 [kfA, kfB]
  let idxA = 0;
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (t >= keyframes[i].t && t <= keyframes[i + 1].t) {
      idxA = i;
      break;
    }
    if (t > keyframes[i + 1].t) {
      idxA = i + 1;
    }
  }
  const idxB = Math.min(keyframes.length - 1, idxA + 1);
  const kfA = keyframes[idxA];
  const kfB = keyframes[idxB];

  const span = Math.max(1e-6, kfB.t - kfA.t);
  const rawLocal = idxA === idxB ? 0 : clamp((t - kfA.t) / span, 0, 1);
  const alpha = smoothstep(rawLocal);
  const rotation = t > kfA.t && t < kfB.t ? kfA.rotationToNext : undefined;
  const motionTeaching = rotation?.teaching;

  // 找到离当前 t 最近的关键帧用于高亮阶段标题与解说文案
  let nearestIdx = 0;
  let minDiff = Infinity;
  keyframes.forEach((kf, idx) => {
    const diff = Math.abs(kf.t - t);
    if (diff < minDiff) {
      minDiff = diff;
      nearestIdx = idx;
    }
  });
  const activeKeyframeIndex = motionTeaching ? idxA : nearestIdx;
  const activeKf = keyframes[activeKeyframeIndex];

  // 1. 原子坐标平滑插值
  const positions: Record<string, [number, number, number]> = {};
  const allAtomIds = new Set([...Object.keys(kfA.positions), ...Object.keys(kfB.positions)]);
  allAtomIds.forEach((atomId) => {
    const pA = kfA.positions[atomId] ?? kfB.positions[atomId] ?? [0, 0, 0];
    const pB = kfB.positions[atomId] ?? kfA.positions[atomId] ?? [0, 0, 0];
    positions[atomId] = lerpVec3(pA, pB, alpha);
  });
  if (rotation) applyAxisRotation(positions, kfA.positions, rotation, alpha);

  // 2. 化学键动态演变插值（单/双/三键、虚实线渐变、透明度过渡）
  const bondKey = (from: string, to: string) =>
    from < to ? `${from}__${to}` : `${to}__${from}`;

  const mapA = new Map(kfA.bonds.map((b) => [bondKey(b.from, b.to), b]));
  const mapB = new Map(kfB.bonds.map((b) => [bondKey(b.from, b.to), b]));
  const allBondKeys = new Set([...mapA.keys(), ...mapB.keys()]);

  const bonds: InterpolatedBond[] = [];
  allBondKeys.forEach((key) => {
    const bA = mapA.get(key);
    const bB = mapB.get(key);
    const sample = bA ?? bB!;

    const opA = bA ? bA.opacity : 0;
    const opB = bB ? bB.opacity : 0;
    const opacity = lerp(opA, opB, alpha);
    if (opacity <= 0.02) return;

    const orderA = bA ? bA.order : 1;
    const orderB = bB ? bB.order : 1;
    const maxOrder = Math.max(orderA, orderB) as 1 | 2 | 3;
    const orderLerp = lerp(orderA, orderB, alpha);
    const secondaryOpacity = maxOrder > 1 ? clamp(orderLerp - 1, 0, 1) * opacity : 0;

    const dashA = !bA || bA.style === 'dashed' ? 1 : 0;
    const dashB = !bB || bB.style === 'dashed' ? 1 : 0;
    const dashFactor = lerp(dashA, dashB, alpha);

    bonds.push({
      key,
      from: sample.from,
      to: sample.to,
      order: maxOrder,
      secondaryOpacity,
      style: dashFactor >= 0.45 ? 'dashed' : 'solid',
      dashFactor,
      opacity,
    });
  });

  // 3. 原子/分子轨道平滑插值
  const orbMapA = new Map((kfA.orbitals ?? []).map((o) => [o.atomId, o]));
  const orbMapB = new Map((kfB.orbitals ?? []).map((o) => [o.atomId, o]));
  const allOrbAtoms = new Set([...orbMapA.keys(), ...orbMapB.keys()]);

  const orbitals: InterpolatedOrbital[] = [];
  allOrbAtoms.forEach((atomId) => {
    const oA = orbMapA.get(atomId);
    const oB = orbMapB.get(atomId);
    const ref = alpha < 0.5 ? oA ?? oB! : oB ?? oA!;

    const opA = oA ? oA.opacity : 0;
    const opB = oB ? oB.opacity : 0;
    const opacity = lerp(opA, opB, alpha);
    if (opacity <= 0.02) return;

    const scA = oA?.scale ?? 0.6;
    const scB = oB?.scale ?? 0.6;
    const scale = lerp(scA, scB, alpha);

    const axA = oA?.axis ?? oB?.axis ?? [0, 1, 0];
    const axB = oB?.axis ?? oA?.axis ?? [0, 1, 0];
    // 防止反平行向量线性插值过零点坍缩：若点积接近 -1，加入微小正交偏移保证平滑旋转
    const dot = axA[0] * axB[0] + axA[1] * axB[1] + axA[2] * axB[2];
    let blendedAxis = lerpVec3(axA, axB, alpha);
    if (dot < -0.95 && alpha > 0.1 && alpha < 0.9) {
      blendedAxis = [
        blendedAxis[0],
        blendedAxis[1] + Math.sin(alpha * Math.PI) * 0.35,
        blendedAxis[2],
      ];
    }

    orbitals.push({
      atomId,
      type: ref.type,
      axis: normalizeVec3(blendedAxis),
      invertPhase: ref.invertPhase ?? false,
      scale,
      opacity,
    });
  });

  // 4. 3D 弯箭头收集与激活计算（合并全局所有关键帧定义的箭头并去重）
  const uniqueArrows = new Map<
    string,
    NonNullable<Keyframe['arrows']>[number]
  >();
  keyframes.forEach((kf) => {
    (kf.arrows ?? []).forEach((arr) => {
      const fKey = Array.isArray(arr.from) ? arr.from.join('+') : arr.from;
      const tKey = Array.isArray(arr.to) ? arr.to.join('+') : arr.to;
      const uKey = `${fKey}->${tKey}:${arr.type}:${arr.activeRange[0]}-${arr.activeRange[1]}`;
      if (!uniqueArrows.has(uKey)) {
        uniqueArrows.set(uKey, arr);
      }
    });
  });

  const arrows: InterpolatedArrow[] = [];
  uniqueArrows.forEach((arr, uKey) => {
    const [rStart, rEnd] = arr.activeRange;
    const fadeMargin = 0.05;
    if (t < rStart - fadeMargin || t > rEnd + fadeMargin) return;
    // 在 t=0 起点或 t=1 产物终点处，已结束的过程箭头完全隐藏，不留残影
    if ((t >= 0.995 && rEnd < 0.995) || (t <= 0.005 && rStart > 0.005)) return;

    const fromPos = resolveAnchorPoint(arr.from, positions);
    const toPos = resolveAnchorPoint(arr.to, positions);
    if (!fromPos || !toPos) return;

    let intensity = 1;
    if (t < rStart) {
      intensity = clamp(1 - (rStart - t) / fadeMargin, 0, 1);
    } else if (t > rEnd) {
      intensity = clamp(1 - (t - rEnd) / fadeMargin, 0, 1);
    }

    const flowProgress = clamp((t - rStart) / Math.max(1e-5, rEnd - rStart), 0, 1);
    arrows.push({
      key: uKey,
      fromPos,
      toPos,
      type: arr.type,
      activeRange: arr.activeRange,
      intensity,
      flowProgress,
      curveHeight: arr.curveHeight,
      arcNormal: arr.arcNormal,
    });
  });

  // 5. 实时键长（Å）、键角与二面角（°）
  const rawMeasurements = activeKf.measurements ?? kfA.measurements ?? [];
  const measurements: ComputedMeasurement[] = [];

  rawMeasurements.forEach((m, idx) => {
    if (m.activeRange && (t < m.activeRange[0] || t > m.activeRange[1])) {
      return;
    }
    if (m.type === 'distance' && m.atomIds.length >= 2) {
      const p1 = positions[m.atomIds[0]];
      const p2 = positions[m.atomIds[1]];
      if (!p1 || !p2) return;
      const dist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
      measurements.push({
        key: `dist-${idx}-${m.atomIds.join('-')}`,
        type: 'distance',
        atomIds: m.atomIds,
        label: m.label ?? `${m.atomIds[0]}-${m.atomIds[1]}`,
        valueText: `${dist.toFixed(2)} Å`,
        points: [p1, p2],
        labelOffset: m.labelOffset,
      });
    } else if (m.type === 'dihedral' && m.atomIds.length === 4) {
      const [a, b, c, d] = m.atomIds.map(id => positions[id]);
      if (!a || !b || !c || !d) return;
      const degrees = dihedralDegrees(a, b, c, d);
      if (degrees === undefined) return;
      measurements.push({
        key: `dihedral-${idx}-${m.atomIds.join('-')}`,
        type: 'dihedral',
        atomIds: m.atomIds,
        label: m.label ?? m.atomIds.join('–'),
        valueText: `${degrees.toFixed(1)}°`,
        points: [a, b, c, d],
        labelOffset: m.labelOffset,
      });
    } else if (m.type === 'angle' && m.atomIds.length >= 3) {
      const pA = positions[m.atomIds[0]];
      const pVertex = positions[m.atomIds[1]];
      const pC = positions[m.atomIds[2]];
      if (!pA || !pVertex || !pC) return;

      const v1 = [pA[0] - pVertex[0], pA[1] - pVertex[1], pA[2] - pVertex[2]];
      const v2 = [pC[0] - pVertex[0], pC[1] - pVertex[1], pC[2] - pVertex[2]];
      const len1 = Math.hypot(v1[0], v1[1], v1[2]);
      const len2 = Math.hypot(v2[0], v2[1], v2[2]);
      if (len1 < 1e-5 || len2 < 1e-5) return;

      const cosTheta = clamp(
        (v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]) / (len1 * len2),
        -1,
        1
      );
      const deg = (Math.acos(cosTheta) * 180) / Math.PI;
      measurements.push({
        key: `angle-${idx}-${m.atomIds.join('-')}`,
        type: 'angle',
        atomIds: m.atomIds,
        label: m.label ?? `∠${m.atomIds.join('-')}`,
        valueText: `${deg.toFixed(1)}°`,
        points: [pA, pVertex, pC],
        labelOffset: m.labelOffset,
      });
    }
  });

  return {
    t,
    activeKeyframeIndex,
    stageName: motionTeaching?.title ?? activeKf.stageName,
    description: motionTeaching?.cue ?? activeKf.description,
    motionTeaching,
    energy: evaluateEnergyAt(keyframes, t),
    positions,
    bonds,
    orbitals,
    arrows,
    measurements,
  };
}
