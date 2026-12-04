import { useId, useMemo, useRef } from 'react';
import { Keyframe } from '../../types/reaction';
import { evaluateEnergyAt } from '../../utils/interpolation';
import { TeachingStep } from '../../utils/teachingSteps';

interface EnergyDiagramProps {
  keyframes: Keyframe[];
  steps: TeachingStep[];
  activeStep?: TeachingStep;
  progress: number;
  currentEnergy: number;
  onSeek: (t: number) => void;
}

const WIDTH = 310;
const HEIGHT = 148;
const LEFT = 30;
const RIGHT = 13;
const TOP = 18;
const BASE = HEIGHT - 26;
const PLOT = WIDTH - LEFT - RIGHT;
const toX = (t: number) => LEFT + t * PLOT;
const toY = (energy: number) => BASE - (energy / 100) * (BASE - TOP);
const XY = (t: number, energy: number) => toX(t).toFixed(1) + ' ' + toY(energy).toFixed(1);

export function EnergyDiagram({ keyframes, steps, activeStep, progress, currentEnergy, onSeek }: EnergyDiagramProps) {
  const gradientId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const pointerId = useRef<number | null>(null);
  const { line, area } = useMemo(() => {
    const samples = [...new Set([...keyframes.map(frame => frame.t), ...Array.from({ length: 121 }, (_, index) => index / 120)])].sort((a, b) => a - b);
    const d = samples.map((t, index) => (index === 0 ? 'M' : 'L') + XY(t, evaluateEnergyAt(keyframes, t))).join(' ');
    return { line: d, area: d + ' L' + toX(1) + ' ' + BASE + ' L' + LEFT + ' ' + BASE + ' Z' };
  }, [keyframes]);

  function seekAt(clientX: number, clientY: number) {
    const transform = svgRef.current?.getScreenCTM();
    if (!transform) return;
    const point = new DOMPoint(clientX, clientY).matrixTransform(transform.inverse());
    onSeek(Math.max(0, Math.min(1, (point.x - LEFT) / PLOT)));
  }

  return (
    <svg
      ref={svgRef}
      className="energy-plot"
      viewBox={'0 0 ' + WIDTH + ' ' + HEIGHT}
      role="img"
      aria-label={'相对势能示意，当前步骤为' + (activeStep?.title ?? '未标记') + '。可用下方反应进度调整。'}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        pointerId.current = event.pointerId;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        seekAt(event.clientX, event.clientY);
      }}
      onPointerMove={event => {
        if (pointerId.current === event.pointerId) seekAt(event.clientX, event.clientY);
      }}
      onPointerUp={() => { pointerId.current = null; }}
      onLostPointerCapture={() => { pointerId.current = null; }}
      onPointerCancel={() => { pointerId.current = null; }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#5c82dd" stopOpacity=".24" />
          <stop offset="100%" stopColor="#5c82dd" stopOpacity=".035" />
        </linearGradient>
      </defs>
      {[0, 50, 100].map(value => (
        <g key={value}>
          <text x={LEFT - 7} y={toY(value) + 3} textAnchor="end" className="plot-axis-text">{value}</text>
          <path d={'M' + LEFT + ' ' + toY(value) + 'H' + (WIDTH - RIGHT)} className="plot-grid" />
        </g>
      ))}
      <path d={area} fill={'url(#' + gradientId + ')'} />
      <path d={line} fill="none" stroke="#2d56c7" strokeWidth="2.1" />
      {steps.map(step => {
        const active = step === activeStep;
        const x = toX(step.frame.t);
        const y = toY(step.frame.energy);
        return (
          <g key={step.frameIndex} data-kind={step.kind} className="plot-step" data-current={active}>
            <title>{step.title}</title>
            <circle cx={x} cy={y} r={active ? 4.25 : 2.7} strokeWidth="1.45" />
            {step.kind === 'transition' && <text x={x} y={y - 7} textAnchor="middle">‡</text>}
            {step.kind === 'intermediate' && <text x={x} y={y + (y < BASE - 10 ? 13 : -7)} textAnchor="middle">中间体</text>}
          </g>
        );
      })}
      <path d={'M' + toX(progress) + ' ' + BASE + 'V' + toY(currentEnergy)} stroke="#2d56c7" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx={toX(progress)} cy={toY(currentEnergy)} r="4.3" fill="#2d56c7" stroke="white" strokeWidth="1.65" />
      <text x={WIDTH - RIGHT} y={HEIGHT - 8} textAnchor="end" className="plot-axis-text">反应坐标 →</text>
    </svg>
  );
}
