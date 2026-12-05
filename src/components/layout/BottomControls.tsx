import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { TeachingStep } from '../../utils/teachingSteps';

interface BottomControlsProps {
  isPlaying: boolean;
  speed: 0.5 | 1 | 2;
  progress: number;
  steps: TeachingStep[];
  stepIndex: number;
  currentLabel?: string;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: 0.5 | 1 | 2) => void;
  onSeek: (t: number) => void;
}

export function BottomControls({ isPlaying, speed, progress, steps, stepIndex, currentLabel, onTogglePlay, onChangeSpeed, onSeek }: BottomControlsProps) {
  const step = steps[stepIndex];
  const title = currentLabel ?? step?.title;
  const positionLabel = '第 ' + (stepIndex + 1) + '/' + steps.length + ' 步';
  const previous = steps[stepIndex - 1];
  const next = steps[stepIndex + 1];
  const list = useRef<HTMLDivElement>(null);
  const activeChip = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!list.current || !activeChip.current) return;
    const viewport = list.current.getBoundingClientRect();
    const chip = activeChip.current.getBoundingClientRect();
    if (chip.right > viewport.right) list.current.scrollLeft += chip.right - viewport.right + 2;
    if (chip.left < viewport.left) list.current.scrollLeft -= viewport.left - chip.left + 2;
  }, [step, stepIndex]);

  return (
    <footer className="lab-transport" aria-label="反应播放">
      <div className="transport-main">
        <div className="transport-buttons">
          <button className="workspace-button transport-icon reset-progress" type="button" title="返回第一步" aria-label="返回第一步" onClick={() => onSeek(0)}><RotateCcw size={17} /></button>
          <button className="workspace-button transport-icon" type="button" aria-label="上一步" title="上一步" disabled={!previous} onClick={() => previous && onSeek(previous.frame.t)}><ChevronLeft size={20} /></button>
          <button className="workspace-button transport-play" type="button" aria-label={isPlaying ? '暂停' : '播放'} title={isPlaying ? '暂停' : '播放'} onClick={onTogglePlay}>
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button className="workspace-button transport-icon" type="button" aria-label="下一步" title="下一步" disabled={!next} onClick={() => next && onSeek(next.frame.t)}><ChevronRight size={20} /></button>
        </div>
        <div className="transport-status">
          <div className="transport-label">
            <strong title={title}>{title}</strong><span>{step ? positionLabel : ''}</span>
          </div>
          <input
            type="range"
            className="lab-slider"
            min={0}
            max={1}
            step={0.001}
            value={progress}
            style={{ backgroundSize: (progress * 100) + '% 5px, 100% 5px' }}
            aria-label="反应进度"
            aria-valuetext={step ? positionLabel + '，' + title + '，' + Math.round(progress * 100) + '%' : undefined}
            onChange={event => onSeek(Number(event.target.value))}
          />
        </div>
        <label className="speed-select"><span className="sr-only">播放速度</span>
          <select value={speed} onChange={event => onChangeSpeed(Number(event.currentTarget.value) as 0.5 | 1 | 2)}>
            <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
          </select>
        </label>
      </div>
      <div className="transport-steps" aria-label="教学步骤" ref={list}>
        {steps.map((item, index) => (
          <button
            className="step-chip"
            type="button"
            key={item.frameIndex}
            data-step-index={index}
            ref={index === stepIndex ? activeChip : undefined}
            aria-current={index === stepIndex ? 'step' : undefined}
            onClick={() => onSeek(item.frame.t)}
            title={item.title}
          >
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{item.title}</strong>
          </button>
        ))}
      </div>
    </footer>
  );
}
