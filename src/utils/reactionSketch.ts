import type { Keyframe, ReactionData } from '../types/reaction';
import { atomComposition, MAX_ATOMS, parseEquationSides, resolveStructure, type Edge, type Element, type Molecule, type Species } from './reactionStructure';

type Point = [number, number, number];
type Side = { atoms: Element[]; bonds: Edge[]; positions: Point[]; suggestions: string[] };
export type SketchFailure = 'syntax' | 'size' | 'balance' | 'structure' | 'same';
export type SketchResult = { reaction: ReactionData; suggestions: string[] } | { reason: SketchFailure };

const names = [
  { pattern: /甲烷(完全)?燃烧|天然气的主要成分完全燃烧/, title: '甲烷完全燃烧', equation: 'CH₄ + 2O₂ → CO₂ + 2H₂O' },
  { pattern: /乙烯(的)?(催化)?(加氢|氢化)|氢气与乙烯(加成|反应)/, title: '乙烯加氢', equation: 'C₂H₄ + H₂ → C₂H₆' },
  { pattern: /氢气(在氧气中)?燃烧|氢气(和|与)氧气(化合|生成水)/, title: '氢气与氧气生成水', equation: '2H₂ + O₂ → 2H₂O' },
  { pattern: /过氧化氢(的)?分解|双氧水(的)?分解/, title: '过氧化氢分解', equation: '2H₂O₂ → 2H₂O + O₂' },
  { pattern: /氮气(和|与)氢气(合成|生成)氨|合成氨/, title: '合成氨', equation: 'N₂ + 3H₂ ⇌ 2NH₃' },
];
let reactionSequence = 0;

export function findSketchTopic(topic: string) {
  const key = topic.trim().replace(/\s/g, '').replace(/[。！!？?]+$/, '');
  return names.find(({ pattern }) => {
    const match = pattern.exec(key);
    return match && (match[0] === key || /^(讲解|演示|介绍|观察|展示|演示一下)(这个)?$/.test(key.slice(0, match.index)) && match.index + match[0].length === key.length);
  });
}

function readHints(value: unknown, size: number) {
  return Array.isArray(value) && value.length === size ? value : [];
}

function layoutMolecule({ atoms, bonds }: Molecule) {
  const positions: Point[] = atoms.map((_, index) => {
    const angle = index * 2.39996;
    return [Math.cos(angle), Math.sin(angle), ((index % 3) - 1) * 0.6];
  });
  const edgeLength = (order: number) => 1.45 - (order - 1) * 0.1;
  const anglePairs: Array<[number, number, number]> = [];
  atoms.forEach((element, i) => {
    const attached = bonds.flatMap(([a, b, order]) => a === i ? [{ atom: b, order }] : b === i ? [{ atom: a, order }] : []);
    const linear = element === 'C' && attached.length === 2 && attached[0].order + attached[1].order === 4;
    const cosine = attached.length === 4 ? -1 / 3 : attached.length === 3 ? -0.5 : linear ? -1 : -0.25;
    attached.forEach(({ atom: a, order: first }, j) => {
      for (const { atom: b, order: second } of attached.slice(j + 1)) {
        const ab = edgeLength(first);
        const bc = edgeLength(second);
        anglePairs.push([a, b, Math.sqrt(ab * ab + bc * bc - 2 * ab * bc * cosine)]);
      }
    });
  });
  // Space each atom's neighbors for readability. These distances serve only as layout constraints.
  for (let iteration = 0; iteration < 40; iteration++) {
    for (const [a, b, order] of bonds) movePair(positions[a], positions[b], edgeLength(order), 0.22);
    for (const [a, b, distance] of anglePairs) movePair(positions[a], positions[b], distance, 0.12);
    separate(positions, 1.14, 0.14);
  }
  const min = Math.min(...positions.map(point => point[0]));
  const max = Math.max(...positions.map(point => point[0]));
  return { positions, min, width: max - min };
}

function movePair(a: Point, b: Point, target: number, strength: number, onlySeparate = false) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  if (onlySeparate && length >= target) return;
  if (length < 1e-5) {
    a[2] -= target * strength;
    b[2] += target * strength;
    return;
  }
  const amount = strength * (length - target) / length;
  a[0] += dx * amount; a[1] += dy * amount; a[2] += dz * amount;
  b[0] -= dx * amount; b[1] -= dy * amount; b[2] -= dz * amount;
}

function separate(positions: Point[], target: number, strength: number) {
  positions.forEach((point, i) => {
    for (let j = i + 1; j < positions.length; j++) movePair(point, positions[j], target, strength, true);
  });
}

function makeSide(species: Species[], hints: unknown): Side | undefined {
  const proposals = readHints(hints, species.length);
  const side: Side = { atoms: [], bonds: [], positions: [], suggestions: [] };
  let cursor = 0;
  for (const [i, entry] of species.entries()) {
    const proposal = proposals[i];
    const resolved = resolveStructure(entry, typeof proposal === 'string' ? proposal : undefined);
    if (!resolved) return;
    const { structure, suggested } = resolved;
    if (suggested) side.suggestions.push(entry.formula + ' · ' + suggested);
    const { positions, min, width } = layoutMolecule(structure);
    for (let copy = 0; copy < entry.count; copy++) {
      const offset = side.atoms.length;
      side.atoms.push(...structure.atoms);
      side.bonds.push(...structure.bonds.map(([a, b, order]): Edge => [a + offset, b + offset, order]));
      side.positions.push(...positions.map(([x, y, z]): Point => [x - min + cursor, y, z]));
      cursor += width + 2.15;
    }
  }
  for (const point of side.positions) point[0] -= (cursor - 2.15) / 2;
  return side;
}

function atomMap(left: Side, right: Side) {
  const map = right.atoms.map(() => -1);
  const used = new Set<number>();
  // Anchor heavy atoms first. Prefer a match that keeps their attached heavy atoms and hydrogens.
  const neighbors = (side: Side, i: number) => side.bonds.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : []);
  const leftNeighbors = left.atoms.map((_, i) => neighbors(left, i));
  const rightNeighbors = right.atoms.map((_, i) => neighbors(right, i));
  const matchingOrder = right.atoms.map((_, i) => i).sort((a, b) => Number(right.atoms[a] === 'H') - Number(right.atoms[b] === 'H'));
  for (const i of matchingOrder) {
    let best = -Infinity;
    for (const [j, element] of left.atoms.entries()) {
      if (element !== right.atoms[i] || used.has(j)) continue;
      const preserved = rightNeighbors[i].filter(k => leftNeighbors[j].includes(map[k])).length;
      const signature = leftNeighbors[j].map(k => left.atoms[k]);
      const similar = rightNeighbors[i].filter(k => {
        const index = signature.indexOf(right.atoms[k]);
        if (index < 0) return false;
        signature.splice(index, 1);
        return true;
      }).length;
      const distance = Math.abs(left.positions[j][0] - right.positions[i][0]);
      const score = preserved * 100 + similar * 4 - distance / 10;
      if (score > best) {
        map[i] = j;
        best = score;
      }
    }
    used.add(map[i]);
  }
  return map;
}

function edgeKey(a: number, b: number) {
  return a < b ? a + '/' + b : b + '/' + a;
}

function hasStructureChange(left: Side, right: Side) {
  const edges = (side: Side) => side.bonds.map(([a, b, order]) =>
    [side.atoms[a], side.atoms[b]].sort().join('-') + ':' + order).sort().join(',');
  return edges(left) !== edges(right);
}

function makeFrames(left: Side, right: Side) {
  const map = atomMap(left, right);
  const id = (index: number) => 'atom-' + index;
  const mapped = right.bonds.map(([a, b, order]): Edge => [map[a], map[b], order]);
  const ending: Point[] = [];
  right.positions.forEach((point, i) => { ending[map[i]] = point; });
  const middle = left.positions.map(([x, y, z], i): Point => [
    (x + ending[i][0]) / 2, (y + ending[i][1]) / 2, (z + ending[i][2]) / 2,
  ]);
  for (let i = 0; i < 4; i++) separate(middle, 0.95, 0.25);
  const positions = (points: Point[]) => Object.fromEntries(points.map((point, i) => [id(i), point]));
  function bind([a, b, order]: Edge, changed = false): Keyframe['bonds'][number] {
    return { from: id(Math.min(a, b)), to: id(Math.max(a, b)), order, style: changed ? 'dashed' : 'solid', opacity: changed ? 0.72 : 1 };
  }
  const before = new Map(left.bonds.map(bond => [edgeKey(bond[0], bond[1]), bond]));
  const after = new Map(mapped.map(bond => [edgeKey(bond[0], bond[1]), bond]));
  const comparison = [...new Set([...before.keys(), ...after.keys()])].map(key => {
    const start = before.get(key);
    const end = after.get(key);
    return bind((end ?? start)!, start?.[2] !== end?.[2]);
  });
  const titles = ['观察反应物', '对比成键和断键', '核对生成物'];
  const cues = [
    '在箭头左侧找到每种反应物，转动模型观察原子的连接方式。',
    '虚线标出两端不同的连接或键级。对照前后两帧，指出哪些连接发生了变化。',
    '检查生成物中的连接，再用同色小球逐一核对每种元素的原子总数。',
  ];
  return [left.positions, middle, ending].map((points, i): Keyframe => ({
    t: i / 2, energy: 0, stageName: titles[i], description: cues[i],
    teaching: { title: titles[i], cue: cues[i] },
    positions: positions(points), bonds: [left.bonds.map(bond => bind(bond)), comparison, mapped.map(bond => bind(bond))][i],
  }));
}

export function buildReactionSketch(equation: string, structures?: unknown): SketchResult {
  const sides = parseEquationSides(equation);
  if (!sides) return { reason: 'syntax' };
  const entries = [sides.reactants, sides.products];
  const atomCounts = entries.map(side => side.reduce((sum, { count, atoms }) => sum + count * atoms.length, 0));
  if (atomCounts.some(count => count > MAX_ATOMS) || entries.some(side => side.reduce((sum, entry) => sum + entry.count, 0) > 10)) return { reason: 'size' };
  const charge = (side: Species[]) => side.reduce((sum, entry) => sum + entry.charge * entry.count, 0);
  const composition = (side: Species[]) => atomComposition(side.flatMap(entry => Array.from({ length: entry.count }, () => entry.atoms).flat()));
  if (composition(sides.reactants) !== composition(sides.products) || charge(sides.reactants) !== charge(sides.products)) return { reason: 'balance' };
  const hints = structures && typeof structures === 'object' ? structures as Record<string, unknown> : {};
  const left = makeSide(sides.reactants, hints.reactants);
  const right = makeSide(sides.products, hints.products);
  if (!left || !right) return { reason: 'structure' };
  const keyframes = makeFrames(left, right);
  const speciesKey = (side: Species[]) => side.map(entry => [entry.formula, entry.charge, entry.count].join(':')).sort().join(',');
  if (!hasStructureChange(left, right) && (speciesKey(sides.reactants) === speciesKey(sides.products)
    || keyframes[1].bonds.every(bond => bond.style === 'solid'))) return { reason: 'same' };
  return {
    suggestions: [...new Set([...left.suggestions, ...right.suggestions])],
    reaction: {
      id: 'lesson-sketch-' + ++reactionSequence, chapter: 0, textbookSection: '课堂教案',
      title: '生成的 3D 反应示意', equation, mechanismType: '键连变化示意', schematic: true,
      atoms: left.atoms.map((element, i) => ({ id: 'atom-' + i, element })), keyframes,
    },
  };
}
