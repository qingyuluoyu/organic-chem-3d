import React from 'react';
import {
  Activity,
  BookMarked,
  Compass,
  FileText,
  Gauge,
  Lightbulb,
  Scissors,
  X,
} from 'lucide-react';
import { Keyframe, ReactionData } from '../../types/reaction';
import { FrameSnapshot } from '../../utils/interpolation';
import { EnergyDiagram } from '../energy/EnergyDiagram';
import { ChemicalEquation } from '../common/ChemicalEquation';

interface RightPanelProps {
  reaction: ReactionData;
  keyframes: Keyframe[];
  snapshot: FrameSnapshot;
  conditionLabel?: string;
  equationOverride?: string;
  equationNoteOverride?: string;
  onSeek: (t: number) => void;
  isOpen?: boolean;
  onClose?: () => void;
  isPresentationMode?: boolean;
  isBasicMode?: boolean;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  reaction,
  keyframes,
  snapshot,
  conditionLabel,
  equationOverride,
  equationNoteOverride,
  onSeek,
  isOpen = false,
  onClose,
  isPresentationMode = false,
  isBasicMode = false,
}) => {
  const activeEquation = equationOverride ?? reaction.equation;
  const activeEquationNote = equationNoteOverride ?? reaction.equationNote;

  const basicInfo = isBasicMode ? reaction.basicTeaching : undefined;
  const simplifiedStepText =
    basicInfo && basicInfo.simplifiedSteps.length > 0
      ? basicInfo.simplifiedSteps[
          Math.min(snapshot.activeKeyframeIndex, basicInfo.simplifiedSteps.length - 1)
        ]
      : undefined;

  return (
    <aside
      className={`fixed inset-y-0 right-0 z-50 w-[min(24rem,92vw)] pr-[env(safe-area-inset-right)] shrink-0 min-w-0 h-full bg-[#0b1120] border-l border-slate-800/80 flex flex-col overflow-x-hidden overflow-y-hidden transition-transform duration-300 ease-out ${
        isPresentationMode
          ? 'translate-x-[100%] pointer-events-none lg:w-96'
          : `${
              isOpen
                ? 'translate-x-0 pointer-events-auto shadow-2xl shadow-black/80'
                : 'translate-x-[100%] pointer-events-none'
            } lg:pr-0 lg:static lg:z-auto lg:w-96 lg:translate-x-0 lg:pointer-events-auto lg:shadow-none`
      }`}
    >
      {/* 窄屏抽屉顶部关闭栏（桌面端隐藏） */}
      <div className="lg:hidden shrink-0 px-4 py-2.5 short-landscape:py-1.5 border-b border-slate-800/80 bg-slate-950/80 flex items-center justify-between">
        <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-rose-400" />
          <span>{basicInfo ? '基础精选断键规律与解析' : '反应机理与势能面解析'}</span>
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="关闭解析抽屉"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 主体内容容器：桌面/竖屏上下分区，矮屏横屏合并为一体顺滑滚动列表 */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden short-landscape:overflow-y-auto short-landscape:overscroll-contain">
        {/* 上半区：教材小节、基础教学核心规律卡片、总反应方程式、当前关键帧机理要点与实时参数 */}
        <div className="flex-1 short-landscape:flex-none min-w-0 overflow-y-auto short-landscape:overflow-visible overflow-x-hidden p-4 short-landscape:p-3 space-y-4 short-landscape:space-y-3">
          {/* 课本小节与机理标签 */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-sky-500/15 text-sky-300 border border-sky-500/30">
                <BookMarked className="w-3.5 h-3.5 shrink-0" />
                <span>{reaction.textbookSection}</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] bg-slate-800/90 text-slate-300 border border-slate-700/70 break-words whitespace-normal">
                {reaction.mechanismType}
              </span>
            </div>

            <h2 className="mt-2.5 text-base font-bold text-slate-100 leading-snug break-words whitespace-normal">
              {basicInfo ? basicInfo.title : reaction.title}
            </h2>

            {conditionLabel && (
              <div className="mt-1.5 text-xs text-amber-300/90 font-medium break-words whitespace-normal">
                当前路径：{conditionLabel}
              </div>
            )}
          </div>

          {/* 基础精选模式专属：顶部醒目「基础教学核心规律与断键提示」卡片 */}
          {basicInfo && (
            <div className="min-w-0 p-3.5 rounded-xl bg-gradient-to-br from-amber-500/15 via-slate-900/95 to-emerald-500/10 border border-amber-400/45 shadow-[0_0_20px_rgba(245,158,11,0.1)] space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                <span>基础教学核心规律与断键提示</span>
              </div>

              <p className="text-xs text-amber-100/95 leading-relaxed select-text break-words whitespace-normal font-medium">
                {basicInfo.ruleSummary}
              </p>

              <div className="p-2.5 rounded-lg bg-slate-950/85 border border-emerald-500/30 flex items-start gap-2">
                <Scissors className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-emerald-200/95 leading-relaxed select-text break-words whitespace-normal">
                  {basicInfo.bondHints}
                </p>
              </div>
            </div>
          )}

          {/* 总反应方程式卡片 */}
          <div className="min-w-0 p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90 shadow-inner">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mb-2">
              总反应方程式 / Overall Equation
            </div>
            <ChemicalEquation equation={activeEquation} note={activeEquationNote} />
          </div>

          {/* 当前关键帧解说卡片（基础精选模式下优先展示通俗易懂的 simplifiedSteps） */}
          <div
            className={`min-w-0 p-3.5 rounded-xl bg-gradient-to-b from-slate-900/90 to-slate-950/80 border ${
              simplifiedStepText ? 'border-amber-500/35' : 'border-sky-500/25'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  simplifiedStepText ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>{simplifiedStepText ? '基础分步通俗图解' : '当前机理阶段解说'}</span>
              </span>
              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                t = {(snapshot.t * 100).toFixed(0)}%
              </span>
            </div>

            <div className="text-sm font-bold text-white mb-2 leading-snug break-words whitespace-normal">
              {snapshot.stageName}
            </div>

            <p className="text-xs text-slate-200 leading-relaxed select-text break-words whitespace-normal">
              {simplifiedStepText ?? snapshot.description}
            </p>
          </div>

          {/* 实时几何结构参数面板 */}
          {snapshot.measurements.length > 0 && (
            <div className="min-w-0 p-3 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-2">
                <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>实时构象几何读数</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {snapshot.measurements.map((m) => (
                  <div
                    key={m.key}
                    className="min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[11px] text-slate-400 break-words whitespace-normal min-w-0">
                      {m.label}
                    </span>
                    <span
                      className={`text-xs font-mono font-semibold shrink-0 ${
                        m.type === 'distance' ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {m.valueText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 下半区：实时联动势能面曲线图 */}
        <div className="shrink-0 min-w-0 px-4 short-landscape:px-3 pt-3.5 short-landscape:pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] short-landscape:pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-800/80 bg-[#080d19]">
          <div className="flex items-center justify-between gap-2 mb-2 short-landscape:mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 min-w-0">
              <Activity className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">势能面曲线 (Potential Energy Surface)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-300 shrink-0">
              <Gauge className="w-3 h-3" />
              E = {snapshot.energy.toFixed(1)}
            </span>
          </div>

          <EnergyDiagram
            keyframes={keyframes}
            progress={snapshot.t}
            currentEnergy={snapshot.energy}
            onSeek={onSeek}
          />
          <p className="mt-1.5 short-landscape:mt-1 text-[10px] text-slate-500 text-center break-words whitespace-normal">
            提示：可直接点击或在势能曲线上拖动以定位过渡态与中间体构象
          </p>
        </div>
      </div>
    </aside>
  );
};
