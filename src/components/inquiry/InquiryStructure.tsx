import { useId } from 'react';
import { projectInquiryPoint, type InquiryStructure } from './alkyneStructures';

export function StructureDiagram({ structure, angle, group, caption, description, selected, onMark }: {
  structure: InquiryStructure;
  angle: number;
  group: 'A' | 'B';
  caption: string;
  description?: string;
  selected: string | null;
  onMark?: (id: string) => void;
}) {
  const carbon = useId();
  const hydrogen = useId();
  const descriptionId = useId();
  const points = Object.fromEntries(structure.atoms.map(atom => [atom.id, projectInquiryPoint(structure.positions[atom.id], angle)]));
  const atoms = [...structure.atoms].sort((a, b) => points[a.id].depth - points[b.id].depth);
  const methyl = points.C1;
  const center = { x: (points.C2.x + points.C3.x) / 2, y: (points.C2.y + points.C3.y) / 2 };

  return (
    <div className="ri-structure">
      <svg viewBox="0 0 280 184" role="img" aria-label={`${group} 组 ${caption}球棍结构`} aria-describedby={description ? descriptionId : undefined}>
        {description && <desc id={descriptionId}>{description}</desc>}
        <defs>
          <radialGradient id={carbon} cx="33%" cy="24%" r="79%">
            <stop stopColor="#527286" /><stop offset=".54" stopColor="#263f54" /><stop offset="1" stopColor="#102638" />
          </radialGradient>
          <radialGradient id={hydrogen} cx="33%" cy="25%" r="78%">
            <stop stopColor="#fff" /><stop offset=".78" stopColor="#e1ebf4" /><stop offset="1" stopColor="#afc6dc" />
          </radialGradient>
        </defs>
        <ellipse cx="140" cy="164" rx="91" ry="12" fill="#314f6e" opacity=".08" />
        <line x1="20" y1={center.y} x2="260" y2={center.y} stroke="#b6cadd" />
        {structure.bonds.map(bond => {
          const from = points[bond.from];
          const to = points[bond.to];
          const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
          const offsets = bond.order === 1 ? [0] : bond.order === 2 ? [-4, 4] : [-6, 0, 6];
          const terminal = bond.from === 'C1' && bond.to === 'C2' || bond.from === 'C3' && bond.to === 'C4';
          const thick = terminal && selected === 'substituents' || bond.order > 1 && selected === 'bond';
          return offsets.map(offset => {
            const dx = -(to.y - from.y) * offset / length;
            const dy = (to.x - from.x) * offset / length;
            return <line key={`${bond.from}-${bond.to}-${offset}`} x1={from.x + dx} y1={from.y + dy}
              x2={to.x + dx} y2={to.y + dy} stroke={thick ? '#2564de' : '#607e93'}
              strokeWidth={terminal ? 5 : bond.order > 1 ? 3.5 : 3} strokeLinecap="round" />;
          });
        })}
        {atoms.map(atom => {
          const point = points[atom.id];
          const isCarbon = atom.element === 'C';
          return <circle key={atom.id} cx={point.x} cy={point.y} r={isCarbon ? 14 : 6.5} fill={`url(#${isCarbon ? carbon : hydrogen})`} />;
        })}
        {selected === 'substituents' && [points.C1, points.C4].map((point, index) => (
          <circle key={index} cx={point.x} cy={point.y} r="20" fill="none" stroke="#2564de" strokeWidth="2" strokeDasharray="4 3" />
        ))}
      </svg>
      {onMark && [
        { id: 'substituents', label: '甲基位置', ...methyl },
        { id: 'bond', label: '中央碳键', ...center },
      ].map(mark => (
        <button key={mark.id} className="ri-hotspot" type="button" aria-label={`${group} 组${mark.label}`}
          aria-pressed={selected === mark.id} style={{ left: `${mark.x / 2.8}%`, top: `${mark.y / 1.84}%` }}
          onClick={() => onMark(mark.id)} />
      ))}
    </div>
  );
}
