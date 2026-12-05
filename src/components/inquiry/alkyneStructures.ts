import { getReactionChallenge } from '../../data/reactionChallenges';
import type { AtomDef, Keyframe, ReactionData } from '../../types/reaction';

export interface InquiryStructure {
  atoms: AtomDef[];
  bonds: Keyframe['bonds'];
  positions: Keyframe['positions'];
}

function isolateSubstrate(frame: Keyframe, atoms: AtomDef[]): InquiryStructure {
  const neighbors = new Map<string, string[]>();
  const bonds = frame.bonds.filter(bond => bond.style === 'solid' && bond.opacity > 0 && frame.positions[bond.from] && frame.positions[bond.to]);
  for (const { from, to } of bonds) {
    neighbors.set(from, [...(neighbors.get(from) ?? []), to]);
    neighbors.set(to, [...(neighbors.get(to) ?? []), from]);
  }

  // Keep the organic fragment, excluding disconnected reagents and byproducts.
  const connected = new Set(['C2']);
  for (const id of connected) {
    for (const neighbor of neighbors.get(id) ?? []) connected.add(neighbor);
  }
  return {
    atoms: atoms.filter(atom => connected.has(atom.id) && frame.positions[atom.id]),
    bonds: bonds.filter(bond => connected.has(bond.from) && connected.has(bond.to)),
    positions: Object.fromEntries(Object.entries(frame.positions).filter(([id]) => connected.has(id))),
  };
}

export function buildAlkyneStructures(reaction: ReactionData): Array<{ before: InquiryStructure; after: InquiryStructure }> {
  const evidence = getReactionChallenge('alkyne')?.evidence;
  if (!evidence || evidence.length !== 2 || evidence.some(item => item.reactionId !== reaction.id)) {
    throw new Error('Missing alkyne inquiry paths');
  }
  return evidence.map(({ variantId, t }) => {
    const variant = reaction.variants?.find(item => item.id === variantId);
    const before = variant?.keyframes[0];
    const after = variant?.keyframes.find(frame => frame.t === t);
    if (!before || !after || !variant) throw new Error('Missing alkyne inquiry endpoints');
    const atoms = variant.atoms ?? reaction.atoms;
    return { before: isolateSubstrate(before, atoms), after: isolateSubstrate(after, atoms) };
  });
}

export function projectInquiryPoint([x, y, z]: [number, number, number], angle: number) {
  const radians = angle * Math.PI / 180;
  const sine = Math.sin(radians);
  const cosine = Math.cos(radians);
  return { x: 140 + (x * cosine + z * sine) * 40, y: 91 - y * 37, depth: z * cosine - x * sine };
}
