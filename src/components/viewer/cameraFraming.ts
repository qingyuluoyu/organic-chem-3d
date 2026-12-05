import { Box3, PerspectiveCamera, Vector3 } from 'three';
import type { AtomDef, Keyframe, ReactionData } from '../../types/reaction';
import { ELEMENT_VISUALS } from '../../utils/elements';
import { resolveAnchorPoint } from '../../utils/interpolation';

export function getReactionBounds(
  frames: Keyframe[], atoms: AtomDef[], orbitals: boolean, arrows: boolean
): Box3 {
  const bounds = new Box3();
  const point = new Vector3();
  const radius = new Vector3();
  const atomSizes = new Map(atoms.map(atom => [
    atom.id, (atom.radius ?? ELEMENT_VISUALS[atom.element].radius) * (atom.showHalo || atom.highlightColor ? 1.7 : 1) + (atom.label ? 0.28 : 0.1),
  ]));

  for (const frame of frames) {
    for (const [id, position] of Object.entries(frame.positions)) {
      const atomRadius = atomSizes.get(id);
      if (atomRadius === undefined) continue;
      point.set(...position);
      radius.setScalar(atomRadius);
      bounds.expandByPoint(point.clone().sub(radius));
      bounds.expandByPoint(point.clone().add(radius));
    }
    if (arrows) {
      for (const arrow of frame.arrows ?? []) {
        const start = resolveAnchorPoint(arrow.from, frame.positions);
        const end = resolveAnchorPoint(arrow.to, frame.positions);
        if (!start || !end) continue;
        const midpoint = point.set(...start).lerp(new Vector3(...end), 0.5);
        radius.setScalar((arrow.curveHeight ?? 1.35) * 0.5 + 0.18);
        bounds.expandByPoint(midpoint.clone().sub(radius));
        bounds.expandByPoint(midpoint.clone().add(radius));
      }
    }
    if (!orbitals) continue;
    for (const orbital of frame.orbitals ?? []) {
      const position = frame.positions[orbital.atomId];
      if (!position || orbital.opacity <= 0.02) continue;
      const extent = (orbital.scale ?? 1) * 1.28;
      const axis = new Vector3(...orbital.axis).normalize();
      point.set(...position);
      radius.set(Math.abs(axis.x), Math.abs(axis.y), Math.abs(axis.z)).multiplyScalar(extent).addScalar(0.32);
      bounds.expandByPoint(point.clone().sub(radius));
      bounds.expandByPoint(point.clone().add(radius));
    }
  }
  return bounds;
}

export function getComparisonBounds(reaction: ReactionData, orbitals: boolean, arrows: boolean): Box3 {
  const bounds = new Box3();
  for (const variant of reaction.variants ?? []) {
    bounds.union(getReactionBounds(variant.keyframes, variant.atoms ?? reaction.atoms, orbitals, arrows));
  }
  return bounds;
}

export function frameReaction(
  camera: PerspectiveCamera, target: Vector3, bounds: Box3, width: number, height: number
): number {
  const forward = camera.position.clone().sub(target).normalize();
  const right = camera.up.clone().cross(forward).normalize();
  const up = forward.clone().cross(right).normalize();
  const center = bounds.getCenter(new Vector3());
  const aspect = width / height;
  const halfFov = Math.tan(camera.getEffectiveFOV() * Math.PI / 360);
  const vertical = halfFov * (height > 420 ? 0.80 : 0.72);
  const horizontal = halfFov * aspect * 0.91;
  let distance = 3;

  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const corner = new Vector3(x, y, z).sub(center);
        const depth = corner.dot(forward);
        distance = Math.max(distance, depth + Math.abs(corner.dot(right)) / horizontal, depth + Math.abs(corner.dot(up)) / vertical);
      }
    }
  }

  target.copy(center);
  camera.position.copy(center).addScaledVector(forward, distance);
  camera.lookAt(center);
  return distance;
}
