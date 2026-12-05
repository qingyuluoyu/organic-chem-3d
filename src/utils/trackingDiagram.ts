import type { AtomDef } from '../types/reaction';
import { ELEMENT_VISUALS } from './elements';
import type { FrameSnapshot, InterpolatedBond } from './interpolation';

export interface TrackingDiagramFrame {
  title: string;
  atoms: readonly AtomDef[];
  snapshot: FrameSnapshot;
  markedAtomId?: string;
  markedBond?: readonly [string, string];
  focusAtomIds?: readonly string[];
  showAllAtoms?: boolean;
}

type Vec3 = readonly [number, number, number];
type Point = { x: number; y: number };
type Plane = { origin: Vec3; horizontal: Vec3; vertical: Vec3 };
type AtomMark = 'atom' | 'endpoint';
type DiagramAtom = Point & { id: string; element: AtomDef['element']; label: string; mark?: AtomMark };
type DiagramBond = Pick<InterpolatedBond, 'key' | 'order' | 'style' | 'opacity'> & {
  from: DiagramAtom;
  to: DiagramAtom;
  marked: boolean;
};
type TrackingDiagramFigure = {
  title: string;
  annotation: string;
  atoms: DiagramAtom[];
  bonds: DiagramBond[];
};

export const TRACKING_DIAGRAM_WIDTH = 352;
export const TRACKING_DIAGRAM_HEIGHT = 232;
const minBondOpacity = 0.02;
const font = 'Arial, Microsoft YaHei, PingFang SC, sans-serif';
const textColor = '#17243a';
const markColor = '#4c1d95';

export function getTrackingAtomName(atom: AtomDef) {
  return atom.isotopeTag ?? atom.label ?? (/^[A-Z][a-z]?\d+$/.test(atom.id) ? atom.id : atom.element);
}

const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const multiply = (a: Vec3, scale: number): Vec3 => [a[0] * scale, a[1] * scale, a[2] * scale];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normalize = (a: Vec3) => multiply(a, 1 / Math.hypot(...a));

function alignPlane(positions: FrameSnapshot['positions'], [start, end, reference]: readonly string[]): Plane | undefined {
  const a = positions[start];
  const b = positions[end];
  const c = positions[reference];
  if (!a?.every(Number.isFinite) || !b?.every(Number.isFinite) || !c?.every(Number.isFinite)) return;

  const axis = subtract(b, a);
  if (Math.hypot(...axis) < 1e-6) return;
  const horizontal = normalize(axis);
  const referenceVector = subtract(c, a);
  const perpendicular = subtract(referenceVector, multiply(horizontal, dot(referenceVector, horizontal)));
  if (Math.hypot(...perpendicular) < 1e-6) return;

  return {
    origin: [a[0] + axis[0] / 2, a[1] + axis[1] / 2, a[2] + axis[2] / 2],
    horizontal,
    vertical: normalize(perpendicular),
  };
}

const commonPlanes: Plane[] = [
  { origin: [0, 0, 0], horizontal: [1, 0, 0], vertical: [0, 1, 0] },
  { origin: [0, 0, 0], horizontal: [1, 0, 0], vertical: [0, 0, 1] },
  { origin: [0, 0, 0], horizontal: [0, 1, 0], vertical: [0, 0, 1] },
  { origin: [0, 0, 0], horizontal: normalize([3, 0, -1]), vertical: normalize([1, 10, 3]) },
  { origin: [0, 0, 0], horizontal: normalize([3, 0, 1]), vertical: normalize([-1, 10, 3]) },
];

function project(position: Vec3, plane: Plane): Point {
  const offset = subtract(position, plane.origin);
  return { x: dot(offset, plane.horizontal), y: -dot(offset, plane.vertical) };
}

function visibleBonds(frame: TrackingDiagramFrame) {
  return frame.snapshot.bonds.filter(bond => bond.opacity > minBondOpacity);
}

function getOrdinaryCarbonHydrogens(frame: TrackingDiagramFrame) {
  const elements = new Map(frame.atoms.map(atom => [atom.id, atom.element]));
  const bonds = visibleBonds(frame);
  const attached = new Map<string, string>();
  for (const atom of frame.atoms) {
    if (atom.element !== 'H' || atom.isotopeTag || !frame.snapshot.positions[atom.id]) continue;
    const incident = bonds.filter(bond => bond.from === atom.id || bond.to === atom.id);
    if (incident.length !== 1) continue;
    const [bond] = incident;
    const partner = bond.from === atom.id ? bond.to : bond.from;
    if (elements.get(partner) === 'C' && bond.style === 'solid' && bond.order === 1 && bond.opacity >= 0.99) {
      attached.set(atom.id, partner);
    }
  }
  return attached;
}

function visibleAtoms(frame: TrackingDiagramFrame, ordinaryHydrogens: Map<string, string>, allHydrogens: Map<string, string>[]) {
  const focus = frame.focusAtomIds?.length ? new Set(frame.focusAtomIds) : undefined;
  return frame.atoms.filter(atom => {
    if (!frame.snapshot.positions[atom.id]?.every(Number.isFinite)) return false;
    if (frame.showAllAtoms) return true;
    if (frame.markedAtomId === atom.id || frame.markedBond?.includes(atom.id)) return true;
    if (focus) return focus.has(atom.id);
    const carbon = ordinaryHydrogens.get(atom.id);
    return carbon === undefined || allHydrogens.some(others => others.get(atom.id) !== carbon);
  });
}

function chooseCommonPlane(frames: readonly TrackingDiagramFrame[], atomsByFrame: AtomDef[][]): Plane {
  let best = commonPlanes[0];
  let bestCost = Infinity;
  // Use one view for every frame, with a bias toward the authored XY view when it is readable.
  for (const [index, plane] of commonPlanes.entries()) {
    let cost = index * 0.007;
    for (const [frameIndex, frame] of frames.entries()) {
      const points = atomsByFrame[frameIndex].map(atom => project(frame.snapshot.positions[atom.id], plane));
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          cost += Math.max(0, 0.7 - distance) ** 2;
        }
      }
    }
    if (cost < bestCost) {
      best = plane;
      bestCost = cost;
    }
  }
  return best;
}

function sameBond(a: string, b: string, pair: readonly [string, string] | undefined) {
  return pair && (a === pair[0] && b === pair[1] || a === pair[1] && b === pair[0]);
}

function formatCoordinate(value: number) {
  return Math.round(value * 1000) / 1000;
}

function plotLayout(projected: Point[][]) {
  const points = projected.flat();
  const bounds = {
    left: points.length ? Math.min(...points.map(point => point.x)) : 0,
    right: points.length ? Math.max(...points.map(point => point.x)) : 0,
    top: points.length ? Math.min(...points.map(point => point.y)) : 0,
    bottom: points.length ? Math.max(...points.map(point => point.y)) : 0,
  };
  const scale = Math.min(76,
    (TRACKING_DIAGRAM_WIDTH - 64) / (bounds.right - bounds.left || 1),
    (TRACKING_DIAGRAM_HEIGHT - 109) / (bounds.bottom - bounds.top || 1),
  );
  return { scale, centerX: (bounds.left + bounds.right) / 2, centerY: (bounds.top + bounds.bottom) / 2 };
}

function tiltPlane(plane: Plane, axis: 'horizontal' | 'vertical', angle: number): Plane {
  const [hx, hy, hz] = plane.horizontal;
  const [vx, vy, vz] = plane.vertical;
  const normal: Vec3 = [hy * vz - hz * vy, hz * vx - hx * vz, hx * vy - hy * vx];
  const [x, y, z] = plane[axis];
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const tilted: Vec3 = [x * cosine + normal[0] * sine, y * cosine + normal[1] * sine, z * cosine + normal[2] * sine];
  return { ...plane, [axis]: tilted };
}

const pickingTilts = [Math.PI / 12, -Math.PI / 12, Math.PI / 6, -Math.PI / 6];
const commonPickingPlanes = commonPlanes.flatMap(plane => [plane, ...pickingTilts.flatMap(angle => [
  tiltPlane(plane, 'vertical', angle), tiltPlane(plane, 'horizontal', angle),
])]);

function minimumPickingSeparation(frames: readonly TrackingDiagramFrame[], projected: Point[][]) {
  let minimumSquared = Infinity;
  for (const [index, points] of projected.entries()) {
    if (!frames[index].showAllAtoms) continue;
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const dx = points[i].x - points[j].x;
        const dy = points[i].y - points[j].y;
        minimumSquared = Math.min(minimumSquared, dx * dx + dy * dy);
      }
    }
  }
  return Math.sqrt(minimumSquared) * plotLayout(projected).scale;
}

function projectFrames(frames: readonly TrackingDiagramFrame[], atomsByFrame: AtomDef[][], aligned?: Plane[]) {
  const projectOn = (planes: Plane[]) => frames.map((frame, index) => atomsByFrame[index].map(atom =>
    project(frame.snapshot.positions[atom.id], planes[index]),
  ));
  const shared = (plane: Plane) => frames.map(() => plane);
  const original = projectOn(aligned ?? shared(chooseCommonPlane(frames, atomsByFrame)));
  if (!frames.some(frame => frame.showAllAtoms)) return original;
  let bestSeparation = minimumPickingSeparation(frames, original);
  // Keep the existing view when the closest atom centers are already easy to distinguish.
  if (bestSeparation >= 14) return original;

  // Aligned frames share a tilt around their respective horizontal axes.
  const alternatives = aligned
    ? pickingTilts.map(angle => aligned.map(plane => tiltPlane(plane, 'vertical', angle)))
    : commonPickingPlanes.map(shared);
  let best = original;
  for (const planes of alternatives) {
    const candidate = projectOn(planes);
    const separation = minimumPickingSeparation(frames, candidate);
    if (separation > bestSeparation) {
      best = candidate;
      bestSeparation = separation;
    }
  }
  return best;
}

export function prepareTrackingDiagrams(frames: readonly TrackingDiagramFrame[], alignAtomIds?: readonly string[]): TrackingDiagramFigure[] {
  if (!frames.length) return [];
  const hydrogenByFrame = frames.map(getOrdinaryCarbonHydrogens);
  const atomsByFrame = frames.map((frame, index) => visibleAtoms(frame, hydrogenByFrame[index], hydrogenByFrame));
  const aligned = alignAtomIds?.length === 3 ? frames.map(frame => alignPlane(frame.snapshot.positions, alignAtomIds)) : undefined;
  const projection = aligned?.every((plane): plane is Plane => plane !== undefined) ? aligned : undefined;
  const projected = projectFrames(frames, atomsByFrame, projection);
  const { scale, centerX, centerY } = plotLayout(projected);

  return frames.map((frame, index) => {
    const atoms: DiagramAtom[] = atomsByFrame[index].map((atom, atomIndex) => {
      const point = projected[index][atomIndex];
      const mark = atom.id === frame.markedAtomId ? 'atom' : frame.markedBond?.includes(atom.id) ? 'endpoint' : undefined;
      return {
        id: atom.id,
        element: atom.element,
        label: mark ? getTrackingAtomName(atom) : atom.isotopeTag ?? (/^[A-Z][a-z]?H[₀-₉]+$/.test(atom.label ?? '') ? atom.label! : atom.element),
        mark,
        x: formatCoordinate((point.x - centerX) * scale + TRACKING_DIAGRAM_WIDTH / 2),
        y: formatCoordinate((point.y - centerY) * scale + (TRACKING_DIAGRAM_HEIGHT + 59) / 2),
      };
    });
    const byId = new Map(atoms.map(atom => [atom.id, atom]));
    const bonds = visibleBonds(frame).flatMap<DiagramBond>(bond => {
      const from = byId.get(bond.from);
      const to = byId.get(bond.to);
      if (!from || !to) return [];
      return [{
        key: bond.key, from, to, style: bond.style, opacity: bond.opacity,
        order: bond.secondaryOpacity > minBondOpacity ? bond.order : 1,
        marked: Boolean(sameBond(bond.from, bond.to, frame.markedBond)),
      }];
    });
    const atomName = (id: string) => byId.get(id)?.label ?? frame.atoms.find(atom => atom.id === id)?.element ?? id;
    const annotation = [
      frame.markedAtomId && `原子 ${atomName(frame.markedAtomId)}`,
      frame.markedBond && `键 ${frame.markedBond.map(atomName).join('–')}${bonds.some(bond => bond.marked) ? '' : '（未成键）'}`,
    ].filter(Boolean).join(' · ');
    return { title: frame.title, annotation, atoms, bonds };
  });
}

type Graphic = {
  tag: 'rect' | 'line' | 'circle' | 'text';
  attrs: Record<string, string | number | undefined>;
  text?: string;
};

function textLines(label: string, width: number): string[] {
  const rows: string[] = [];
  let line = '';
  let used = 0;
  for (const character of label) {
    const advance = /[\u2e80-\uffff]/u.test(character) ? 1 : 0.6;
    if (line && (used + advance > width || character === '\n')) {
      rows.push(line.trim());
      line = '';
      used = 0;
    }
    if (character !== '\n') {
      line += character;
      used += advance;
    }
  }
  if (line) rows.push(line.trim());
  return rows;
}

function textGraphic(text: string, x: number, y: number, fontSize: number, attrs: Graphic['attrs'] = {}): Graphic {
  return { tag: 'text', text, attrs: { x, y, fontSize, fontFamily: font, fill: textColor, ...attrs } };
}

function bondGraphics(bond: DiagramBond): Graphic[] {
  const { from, to } = bond;
  const horizontal = to.x - from.x;
  const vertical = to.y - from.y;
  const length = Math.hypot(horizontal, vertical);
  if (length < 0.001) return [];
  const offsets = bond.order === 1 ? [0] : bond.order === 2 ? [-3.1, 3.1] : [-5.8, 0, 5.8];
  return offsets.map(offset => {
    const dx = -vertical * offset / length;
    const dy = horizontal * offset / length;
    return { tag: 'line', attrs: {
      x1: formatCoordinate(from.x + dx), y1: formatCoordinate(from.y + dy),
      x2: formatCoordinate(to.x + dx), y2: formatCoordinate(to.y + dy),
      stroke: bond.marked ? markColor : '#4d6177', strokeWidth: bond.marked ? 3.8 : 2.2,
      strokeLinecap: 'round', strokeDasharray: bond.style === 'dashed' ? '5 4' : undefined,
      opacity: bond.opacity,
    } };
  });
}

export function getTrackingAtomRadius(label: string) {
  return Math.min(22, Math.max(label === 'H' ? 8 : 10.5, label.length * 3.4 + 3));
}

function atomGraphics(atom: DiagramAtom): Graphic[] {
  const { x, y, mark } = atom;
  const radius = getTrackingAtomRadius(atom.label);
  const fontSize = Math.min(10.5, (radius - 3) * 2 / (Math.max(1, atom.label.length) * 0.58));
  const elementColor = ELEMENT_VISUALS[atom.element].color;
  const ring: Graphic[] = mark ? [{ tag: 'circle', attrs: {
    cx: x, cy: y, r: radius + 4.5, fill: 'none', stroke: markColor, strokeWidth: 1.8,
    strokeDasharray: mark === 'endpoint' ? '2 3' : undefined,
  } }] : [];
  return [
    ...ring,
    { tag: 'circle', attrs: { cx: x, cy: y, r: radius, fill: '#fff' } },
    { tag: 'circle', attrs: { cx: x, cy: y, r: radius, fill: elementColor, fillOpacity: 0.19,
      stroke: mark ? markColor : '#64758a', strokeWidth: mark ? 1.7 : 1.05 } },
    textGraphic(atom.label, x, y + fontSize * 0.35, fontSize, { textAnchor: 'middle', fontWeight: 700 }),
  ];
}

export function getTrackingDiagramGraphics(figure: TrackingDiagramFigure): Graphic[] {
  const title = textLines(figure.title, (TRACKING_DIAGRAM_WIDTH - 34) / 13);
  const visibleTitle = title.length > 2 ? [title[0], `${title[1].slice(0, -1)}…`] : title;
  return [
    { tag: 'rect', attrs: { x: 0.5, y: 0.5, width: TRACKING_DIAGRAM_WIDTH - 1,
      height: TRACKING_DIAGRAM_HEIGHT - 1, rx: 12, fill: '#f8fbff', stroke: '#dce5f1' } },
    ...visibleTitle.map((line, index) => textGraphic(line, 15, 21 + index * 15, 13, { fontWeight: 700 })),
    ...(figure.annotation ? [textGraphic(figure.annotation, 15, visibleTitle.length > 1 ? 51 : 39, 11, { fill: markColor })] : []),
    ...figure.bonds.filter(bond => !bond.marked).flatMap(bondGraphics),
    ...figure.bonds.filter(bond => bond.marked).flatMap(bondGraphics),
    ...figure.atoms.filter(atom => !atom.mark).flatMap(atomGraphics),
    ...figure.atoms.filter(atom => atom.mark).flatMap(atomGraphics),
    ...(figure.atoms.length ? [] : [textGraphic('该快照中无可显示的原子', TRACKING_DIAGRAM_WIDTH / 2,
      (TRACKING_DIAGRAM_HEIGHT + 59) / 2, 13, { textAnchor: 'middle' })]),
  ];
}

function escapeXml(value: string | number) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character]!);
}

function serializeGraphic({ tag, attrs, text }: Graphic) {
  const attributes = Object.entries(attrs).flatMap(([key, value]) => value === undefined ? [] : [
    `${key.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)}="${escapeXml(value)}"`,
  ]).join(' ');
  return text === undefined ? `<${tag} ${attributes}/>` : `<${tag} ${attributes}>${escapeXml(text)}</${tag}>`;
}

export function createTrackingDiagramsSvg(figures: readonly TrackingDiagramFigure[], title: string) {
  const gap = 12;
  const width = (TRACKING_DIAGRAM_WIDTH + gap) * Math.max(1, figures.length) + gap;
  const heading = textLines(title, (width - gap * 2) / 16);
  const top = heading.length * 21 + gap;
  const height = TRACKING_DIAGRAM_HEIGHT + top + gap;
  const panels = figures.map((figure, index) => {
    const x = gap + index * (TRACKING_DIAGRAM_WIDTH + gap);
    return `<g transform="translate(${x} ${top})"><title>${escapeXml(figure.title)}</title>${getTrackingDiagramGraphics(figure).map(serializeGraphic).join('')}</g>`;
  }).join('');
  const header = heading.map((line, index) => serializeGraphic(textGraphic(line, gap + 3, 21 + index * 21, 16, { fontWeight: 700 }))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`
    + `<title>${escapeXml(title)}</title>${header}${panels}</svg>`;
}

export function exportTrackingDiagrams(figures: ReturnType<typeof prepareTrackingDiagrams>, title: string): void {
  if (!figures.length) return;
  const blob = new Blob([createTrackingDiagramsSvg(figures, title)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim().slice(0, 100) || '结构追踪'}.svg`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
