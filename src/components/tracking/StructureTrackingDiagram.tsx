import { createElement } from 'react';
import {
  getTrackingDiagramGraphics,
  TRACKING_DIAGRAM_HEIGHT,
  TRACKING_DIAGRAM_WIDTH,
  type prepareTrackingDiagrams,
} from '../../utils/trackingDiagram';

export function TrackingDiagram({ figure, label }: {
  figure: ReturnType<typeof prepareTrackingDiagrams>[number];
  label?: string;
}) {
  return (
    <svg className="tracking-diagram" role="img" aria-label={label ?? figure.title}
      viewBox={`0 0 ${TRACKING_DIAGRAM_WIDTH} ${TRACKING_DIAGRAM_HEIGHT}`}
      style={{ display: 'block', width: '100%', height: 'auto' }}>
      <title>{label ?? figure.title}</title>
      {getTrackingDiagramGraphics(figure).map(({ tag, attrs, text }, index) =>
        createElement(tag, { key: index, ...attrs }, text),
      )}
    </svg>
  );
}
