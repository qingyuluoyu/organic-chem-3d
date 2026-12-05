import { createElement, type MouseEvent } from 'react';
import {
  getTrackingAtomRadius,
  getTrackingDiagramGraphics,
  TRACKING_DIAGRAM_HEIGHT,
  TRACKING_DIAGRAM_WIDTH,
  type prepareTrackingDiagrams,
} from '../../utils/trackingDiagram';

type Figure = ReturnType<typeof prepareTrackingDiagrams>[number];
type Atom = Figure['atoms'][number];

function hitRadius(atom: Atom) {
  return Math.max(14, getTrackingAtomRadius(atom.label) + 3);
}

function nearestPointerAtom(event: MouseEvent<SVGCircleElement>, atoms: Figure['atoms']) {
  // Assistive technology can activate the focused button without pointer coordinates.
  if (event.detail === 0) return undefined;
  const svg = event.currentTarget.ownerSVGElement;
  const transform = svg?.getScreenCTM();
  if (!svg || !transform) return undefined;
  const pointer = svg.createSVGPoint();
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  const { x, y } = pointer.matrixTransform(transform.inverse());
  let nearest: Atom | undefined;
  let closestDistance = Infinity;
  for (const atom of atoms) {
    const distance = Math.hypot(x - atom.x, y - atom.y);
    if (distance <= hitRadius(atom) && distance < closestDistance) {
      nearest = atom;
      closestDistance = distance;
    }
  }
  return nearest;
}

export function TrackingDiagram({ figure, label, onPickAtom, selectedAtomId }: {
  figure: Figure;
  label?: string;
  onPickAtom?: (atomId: string) => void;
  selectedAtomId?: string;
}) {
  const graphics = getTrackingDiagramGraphics(figure).map(({ tag, attrs, text }, index) =>
    createElement(tag, { key: index, ...attrs }, text),
  );
  const selectedAtom = figure.atoms.find(atom => atom.id === selectedAtomId);
  return (
    <svg className="tracking-diagram" role={onPickAtom ? 'group' : 'img'} aria-label={label ?? figure.title}
      viewBox={`0 0 ${TRACKING_DIAGRAM_WIDTH} ${TRACKING_DIAGRAM_HEIGHT}`}
      style={{ display: 'block', width: '100%', height: 'auto' }}>
      <title>{label ?? figure.title}</title>
      {onPickAtom ? <g aria-hidden="true">{graphics}</g> : graphics}
      {onPickAtom && figure.atoms.map((atom, index) => <circle key={atom.id}
        cx={atom.x} cy={atom.y} r={hitRadius(atom)} fill="transparent" role="button" tabIndex={0}
        aria-label={`原子 ${atom.element} ${index + 1}`} aria-pressed={atom.id === selectedAtomId}
        style={{ cursor: 'pointer' }}
        onClick={event => onPickAtom(nearestPointerAtom(event, figure.atoms)?.id ?? atom.id)}
        onKeyDown={event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          if (!event.repeat) onPickAtom(atom.id);
        }} />)}
      {selectedAtom && <circle aria-hidden="true" pointerEvents="none" cx={selectedAtom.x} cy={selectedAtom.y}
        r={getTrackingAtomRadius(selectedAtom.label) + (selectedAtom.mark ? 8 : 3)}
        fill="none" stroke="#075985" strokeWidth={2.4} strokeDasharray="4 2" />}
    </svg>
  );
}
