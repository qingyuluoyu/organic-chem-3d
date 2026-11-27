import React, { useMemo } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Keyframe } from '../../types/reaction';

interface BottomControlsProps {
  isPlaying: boolean;
  speed: 0.5 | 1 | 2;
  progress: number;
  keyframes: Keyframe[];
  activeKeyframeIndex: number;
  onTogglePlay: () => void;
  onResetProgress: () => void;
  onChangeSpeed: (speed: 0.5 | 1 | 2) => void;
  onSeek: (t: number) => void;
}

const SPEEDS: Array<0.5 | 1 | 2> = [0.5, 1, 2];

export const BottomControls: React.FC<BottomControlsProps> = ({
  isPlaying,
  speed,
  progress,
  keyframes,
  activeKeyframeIndex,
  onTogglePlay,
  onResetProgress,
  onChangeSpeed,
  onSeek,
}) => {
  // 当关键帧较多（> 8 个，如包含中间插值帧）时，自动筛选主里程碑（起点、终点、势能面极值驻点）避免按钮过密
  const milestones = useMemo(() => {
    if (keyframes.length <= 8) {
      return keyframes.map((kf, rawIndex) => ({ kf, rawIndex }));
    }

    const list: Array<{ kf: Keyframe; rawIndex: number }> = [];
    const seenTitles = new Set<string>();

    keyframes.forEach((kf, idx) => {
      const isEndpoint = idx === 0 || idx === keyframes.length - 1;
      let isExtremum = false;
      if (!isEndpoint) {
        const prevE = keyframes[idx - 1].energy;
        const nextE = keyframes[idx + 1].energy;
        isExtremum =
          (kf.energy > prevE && kf.energy >= nextE) ||
          (kf.energy < prevE && kf.energy <= nextE);
      }

      if ((isEndpoint || isExtremum) && !seenTitles.has(kf.stageName)) {
        seenTitles.add(kf.stageName);
        list.push({ kf, rawIndex: idx });
      }
    });

    return list;
  }, [keyframes]);

  // 计算当前进度最接近哪个主里程碑，用于高亮按钮
  const activeMilestonePos = useMemo(() => {
    if (milestones.length === 0) return 0;
    let bestIdx = 0;
    let bestDist = Infinity;
    milestones.forEach((m, pos) => {
      const dist = Math.abs(m.rawIndex - activeKeyframeIndex);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = pos;
      }
    });
    return bestIdx;
  }, [milestones, activeKeyframeIndex]);

  const compactMode = milestones.length >= 6;

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    onChangeSpeed(next);
  };

  return (
    <footer className="shrink-0 bg-[#0b1120] border-t border-slate-800/90 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(1.25rem,env(safe-area-inset-left))] sm:pr-[max(1.25rem,env(safe-area-inset-right))] pt-2.5 short-landscape:pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] short-landscape:pb-[max(0.375rem,env(safe-area-inset-bottom))] flex flex-col gap-2 short-landscape:gap-0 select-none z-20 min-w-0">
      {/* 第一行：播放按钮、倍速切换、时间轴滑块 */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            className="w-9 h-9 short-landscape:w-8 short-landscape:h-8 rounded-full bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 flex items-center justify-center shadow-[0_0_16px_rgba(56,189,248,0.5)] transition-all"
            title={isPlaying ? '暂停 (Space)' : '播放 (Space)'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onResetProgress}
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-95 border border-slate-700/80 text-slate-300 flex items-center justify-center transition-all"
            title="回到起点 (t = 0)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 倍速调节：窄屏使用单键循环切换释放滑块宽度，平板与桌面展开三联按钮 */}
        <button
          type="button"
          onClick={cycleSpeed}
          className="sm:hidden px-2 py-1 rounded-lg bg-slate-950 border border-sky-500/35 text-[11px] font-mono font-semibold text-sky-300 shrink-0 active:scale-95 transition-transform"
          title="点击切换播放倍速"
        >
          {speed}x
        </button>

        <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`px-2 py-1 rounded-md text-xs font-mono font-medium transition-all ${
                speed === s
                  ? 'bg-sky-500/25 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* 平滑时间轴滑块 (0 ~ 1) */}
        <div className="flex-1 h-7 relative flex items-center min-w-[6.5rem] touch-none">
          {/* 轨道背景与渐变高亮条 */}
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden pointer-events-none">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          {/* 仅在主里程碑位置渲染轨道刻度点，避免过密 */}
          {milestones.map(({ kf }, idx) => (
            <div
              key={idx}
              style={{ left: `${kf.t * 100}%` }}
              className="absolute -translate-x-1/2 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-900 border-2 border-slate-400 pointer-events-none"
            />
          ))}

          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={progress}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="lab-slider absolute inset-0 w-full h-full m-0"
          />
        </div>

        {/* 归一化进度读数 */}
        <div className="w-10 sm:w-20 text-right font-mono text-[11px] sm:text-xs text-sky-300 shrink-0">
          <span className="hidden sm:inline">t = </span>
          {progress.toFixed(2)}
        </div>
      </div>

      {/* 第二行：主里程碑快速跳转按钮组（矮屏横屏自动隐藏，仅保留核心播放控制行） */}
      <div className="short-landscape:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 min-w-0">
        <span className="hidden sm:inline text-[11px] text-slate-500 font-medium shrink-0">
          关键帧跳转：
        </span>
        {milestones.map(({ kf }, pos) => {
          const isCurrent = pos === activeMilestonePos;
          const shortTitle = kf.stageName.split('（')[0].split(' (')[0];
          return (
            <button
              key={pos}
              type="button"
              onClick={() => onSeek(kf.t)}
              className={`${
                compactMode ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
              } rounded-md font-medium transition-all shrink-0 flex items-center gap-1 ${
                isCurrent
                  ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50 shadow-sm'
                  : 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span className="font-mono text-[10px] opacity-75">#{pos + 1}</span>
              <span>{shortTitle}</span>
            </button>
          );
        })}
      </div>
    </footer>
  );
};
