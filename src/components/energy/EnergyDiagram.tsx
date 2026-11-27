import React, { useMemo, useRef } from 'react';
import { Keyframe } from '../../types/reaction';
import { evaluateEnergyAt } from '../../utils/interpolation';

interface EnergyDiagramProps {
  keyframes: Keyframe[];
  progress: number;
  currentEnergy: number;
  onSeek: (t: number) => void;
}

const WIDTH = 340;
const HEIGHT = 195;
const PAD_LEFT = 36;
const PAD_RIGHT = 18;
const PAD_TOP = 26;
const PAD_BOTTOM = 28;

export const EnergyDiagram: React.FC<EnergyDiagramProps> = ({
  keyframes,
  progress,
  currentEnergy,
  onSeek,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const plotW = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const toX = (t: number) => PAD_LEFT + t * plotW;
  const toY = (energy: number) => PAD_TOP + plotH - (energy / 100) * plotH;

  const { linePath, areaPath, stationMarkers } = useMemo(() => {
    const samples = 144;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= samples; i++) {
      const s = i / samples;
      const e = evaluateEnergyAt(keyframes, s);
      pts.push([toX(s), toY(e)]);
    }

    const dLine = pts
      .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(' ');

    const baselineY = PAD_TOP + plotH;
    const dArea = `${dLine} L ${toX(1).toFixed(1)} ${baselineY} L ${toX(0).toFixed(1)} ${baselineY} Z`;

    // 仅识别并渲染真正的势能面驻点：起点、终点、局部极大值(TS‡)、局部极小值(中间体)
    const markers: Array<{
      t: number;
      x: number;
      y: number;
      energy: number;
      tag: string;
      badgeColor: string;
    }> = [];

    keyframes.forEach((kf, idx) => {
      let tag = '';
      let badgeColor = '';
      const isLast = idx === keyframes.length - 1 && Math.abs(kf.t - 1) < 1e-4;
      if (idx === 0) {
        tag = '反应物';
        badgeColor = '#38bdf8';
      } else if (isLast) {
        // 严格限定只有最后一个关键帧 (t === 1) 才能标注为「产物」
        tag = '产物';
        badgeColor = '#34d399';
      } else if (idx > 0 && idx < keyframes.length - 1) {
        const prevE = keyframes[idx - 1].energy;
        const nextE = keyframes[idx + 1].energy;
        if (kf.energy > prevE && kf.energy >= nextE) {
          tag = 'TS‡';
          badgeColor = '#fb7185';
        } else if (
          (kf.energy < prevE && kf.energy <= nextE) ||
          (kf.energy <= prevE && kf.energy < nextE)
        ) {
          // 中间过程出现的任何局部能量波谷一律标注为「中间体」
          tag = '中间体';
          badgeColor = '#fbbf24';
        }
      }

      // 若关键帧数 <= 6 且无拐点（如早期接近帧），保留淡灰小圆点；若关键帧数较多（如 13 帧），仅渲染驻点
      if (tag || keyframes.length <= 6) {
        markers.push({
          t: kf.t,
          x: toX(kf.t),
          y: toY(kf.energy),
          energy: kf.energy,
          tag,
          badgeColor: badgeColor || '#94a3b8',
        });
      }
    });

    return { linePath: dLine, areaPath: dArea, stationMarkers: markers };
  }, [keyframes]);

  const curX = toX(progress);
  const curY = toY(currentEnergy);

  const handlePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    if (e.type === 'pointermove' && e.buttons !== 1) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const nextT = Math.max(0, Math.min(1, (relX - PAD_LEFT) / plotW));
    onSeek(nextT);
  };

  return (
    <div className="w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full short-landscape:w-auto short-landscape:mx-auto h-auto short-landscape:h-36 cursor-crosshair select-none touch-none rounded-lg bg-slate-950/75 border border-slate-800/80"
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
      >
        <defs>
          <linearGradient id="energyAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="energyStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <filter id="glowDot" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 背景水平等势能参考线 */}
        {[25, 50, 75].map((val) => {
          const y = toY(val);
          return (
            <line
              key={val}
              x1={PAD_LEFT}
              y1={y}
              x2={WIDTH - PAD_RIGHT}
              y2={y}
              stroke="#1e293b"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {/* 坐标轴 */}
        <line
          x1={PAD_LEFT}
          y1={PAD_TOP}
          x2={PAD_LEFT}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="#475569"
          strokeWidth="1.2"
        />
        <line
          x1={PAD_LEFT}
          y1={HEIGHT - PAD_BOTTOM}
          x2={WIDTH - PAD_RIGHT}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="#475569"
          strokeWidth="1.2"
        />

        {/* 轴标题 */}
        <text
          x={14}
          y={HEIGHT / 2}
          fill="#94a3b8"
          fontSize="10"
          textAnchor="middle"
          transform={`rotate(-90, 14, ${HEIGHT / 2})`}
        >
          相对势能 E
        </text>
        <text
          x={PAD_LEFT + plotW / 2}
          y={HEIGHT - 7}
          fill="#94a3b8"
          fontSize="10"
          textAnchor="middle"
        >
          反应坐标 (Reaction Coordinate) →
        </text>

        {/* 曲线下渐变填充与势能主曲线 */}
        <path d={areaPath} fill="url(#energyAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#energyStrokeGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* 关键驻点标注（反应物、TS‡、中间体、产物） */}
        {stationMarkers.map((m, idx) => (
          <g key={idx}>
            <circle
              cx={m.x}
              cy={m.y}
              r={3.5}
              fill="#0f172a"
              stroke={m.badgeColor}
              strokeWidth="2"
            />
            {m.tag && (
              <text
                x={
                  idx === 0
                    ? m.x + 12
                    : idx === stationMarkers.length - 1
                    ? m.x - 10
                    : m.x
                }
                y={m.tag === '中间体' ? m.y + 14 : m.y - 9}
                fill={m.badgeColor}
                fontSize="9.5"
                fontWeight="600"
                textAnchor="middle"
              >
                {m.tag}
              </text>
            )}
          </g>
        ))}

        {/* 实时同步十字虚线与发光能量指示点 */}
        <line
          x1={curX}
          y1={curY}
          x2={curX}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="#38bdf8"
          strokeDasharray="2 2"
          strokeOpacity="0.65"
        />
        <circle
          cx={curX}
          cy={curY}
          r={6}
          fill="#38bdf8"
          stroke="#f8fafc"
          strokeWidth="2"
          filter="url(#glowDot)"
        />
      </svg>
    </div>
  );
};
