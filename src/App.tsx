import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BookOpen,
  Crosshair,
  GitBranch,
  Orbit,
  Ruler,
  Sparkles,
} from 'lucide-react';
import { DEFAULT_REACTION_ID, REACTION_MAP } from './data/reactions';
import { interpolateReactionFrame } from './utils/interpolation';
import { Sidebar } from './components/layout/Sidebar';
import { RightPanel } from './components/layout/RightPanel';
import { BottomControls } from './components/layout/BottomControls';
import { ReactionPlayer } from './components/viewer/ReactionPlayer';
import { ELEMENT_VISUALS } from './utils/elements';

export const App: React.FC = () => {
  const [selectedReactionId, setSelectedReactionId] = useState<string>(DEFAULT_REACTION_ID);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);

  // 舞台顶部快捷视图开关
  const [showOrbitals, setShowOrbitals] = useState<boolean>(true);
  const [showArrows, setShowArrows] = useState<boolean>(true);
  const [showMeasurements, setShowMeasurements] = useState<boolean>(true);
  const [resetCameraCount, setResetCameraCount] = useState<number>(0);
  const [horizontalCameraCount, setHorizontalCameraCount] = useState<number>(0);
  const [isHorizontalView, setIsHorizontalView] = useState<boolean>(false);

  // 窄屏 (< 1024px) 左右滑出抽屉状态，进入页面默认收起
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState<boolean>(false);
  const [isRightDrawerOpen, setIsRightDrawerOpen] = useState<boolean>(false);

  const reaction = REACTION_MAP[selectedReactionId] ?? REACTION_MAP[DEFAULT_REACTION_ID];

  // 当切换反应时，初始化对应的默认 variant 与播放状态
  useEffect(() => {
    if (reaction.variants && reaction.variants.length > 0) {
      setSelectedVariantId(reaction.variants[0].id);
    } else {
      setSelectedVariantId('');
    }
    setProgress(0);
    setIsPlaying(false);
    setIsHorizontalView(false);
  }, [reaction]);

  const activeVariant = useMemo(() => {
    if (!reaction.variants || reaction.variants.length === 0) return undefined;
    return (
      reaction.variants.find((v) => v.id === selectedVariantId) ?? reaction.variants[0]
    );
  }, [reaction, selectedVariantId]);

  const activeAtoms = useMemo(() => {
    return activeVariant?.atoms ?? reaction.atoms;
  }, [activeVariant, reaction]);

  const activeKeyframes = useMemo(() => {
    return activeVariant ? activeVariant.keyframes : reaction.keyframes ?? [];
  }, [activeVariant, reaction]);

  // 实时插值快照
  const snapshot = useMemo(
    () => interpolateReactionFrame(activeKeyframes, progress),
    [activeKeyframes, progress]
  );

  // RAF 动画循环驱动平滑播放（1x 速度全程约 7.5 秒）
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      setProgress((prev) => {
        const next = prev + dt * 0.135 * speed;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && progress >= 0.999) {
        setProgress(0);
      }
      return !prev;
    });
  }, [progress]);

  // 支持键盘空格键播放/暂停与 Esc 关闭移动端抽屉
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'Escape') {
        setIsLeftDrawerOpen(false);
        setIsRightDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const handleSelectReaction = useCallback((id: string) => {
    setSelectedReactionId(id);
    // 在 < 1024px 窄屏下，点击目录选中反应后自动收起左侧抽屉
    setIsLeftDrawerOpen(false);
  }, []);

  const handleSeek = useCallback((t: number) => {
    setIsPlaying(false);
    setProgress(Math.max(0, Math.min(1, t)));
  }, []);

  // 当前反应快照中实际渲染的原子种类（用于左下角动态生成 CPK 元素图例）
  const presentElements = useMemo(() => {
    const activeIds = new Set(Object.keys(snapshot.positions));
    const set = new Set(
      activeAtoms.filter((a) => activeIds.has(a.id)).map((a) => a.element)
    );
    return Array.from(set);
  }, [activeAtoms, snapshot.positions]);

  const hasOpenDrawer = isLeftDrawerOpen || isRightDrawerOpen;

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex bg-[#070b14] text-slate-100 relative">
      {/* 窄屏 (< 1024px) 抽屉半透明背景遮罩：严格设为 z-40 */}
      <div
        onClick={() => {
          setIsLeftDrawerOpen(false);
          setIsRightDrawerOpen(false);
        }}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          hasOpenDrawer ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* 1. 左侧边栏：王积涛《有机化学》目录树（桌面常驻，窄屏 z-50 滑出抽屉） */}
      <Sidebar
        selectedReactionId={selectedReactionId}
        onSelectReaction={handleSelectReaction}
        isOpen={isLeftDrawerOpen}
        onClose={() => setIsLeftDrawerOpen(false)}
      />

      {/* 中间区域（窄屏顶部导航 + 主 3D 交互舞台 + 底部播放控制栏） */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* 窄屏 (< 1024px) 顶部紧凑抽屉切换栏：左「目录」、中单行截断标题、右「机理/能量」，避开横屏左右灵动岛安全区 */}
        <header className="lg:hidden shrink-0 min-h-[2.75rem] short-landscape:min-h-[2.25rem] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-1.5 short-landscape:py-1 pt-[max(0.375rem,env(safe-area-inset-top))] bg-[#0b1120]/95 border-b border-slate-800/90 backdrop-blur-md flex items-center justify-between gap-2 z-30 select-none">
          <button
            type="button"
            onClick={() => {
              setIsRightDrawerOpen(false);
              setIsLeftDrawerOpen((v) => !v);
            }}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isLeftDrawerOpen
                ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                : 'bg-slate-900/90 text-slate-200 border-slate-700/80 active:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            <span>目录</span>
          </button>

          <h1
            className="flex-1 min-w-0 text-center text-xs sm:text-sm font-semibold text-slate-100 truncate px-1"
            title={reaction.title}
          >
            {reaction.title}
          </h1>

          <button
            type="button"
            onClick={() => {
              setIsLeftDrawerOpen(false);
              setIsRightDrawerOpen((v) => !v);
            }}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isRightDrawerOpen
                ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                : 'bg-slate-900/90 text-slate-200 border-slate-700/80 active:bg-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-rose-400" />
            <span>机理/能量</span>
          </button>
        </header>

        {/* 2. 中间主画布（3D 交互舞台）：严格限制在 z-10 层叠上下文以内，防止 3D 标签穿透 z-40/z-50 */}
        <main className="flex-1 relative z-10 isolate min-h-0 overflow-hidden">
          {/* 顶部悬浮工具栏与 Variants 条件切换器（左右适配横屏灵动岛安全区） */}
          <div className="absolute top-2.5 short-landscape:top-1.5 left-0 right-0 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:top-3.5 lg:pl-4 lg:pr-4 z-10 flex flex-wrap items-center justify-between gap-1.5 lg:gap-2 pointer-events-none">
            {/* 左侧：快捷图层开关（375px 窄屏自动紧凑短标签单行排布，桌面端完整展示） */}
            <div className="max-w-full overflow-x-auto no-scrollbar flex items-center gap-1 lg:gap-1.5 p-1 lg:p-1.5 rounded-xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-md shadow-xl pointer-events-auto">
              <ToggleChip
                active={showOrbitals}
                onClick={() => setShowOrbitals((v) => !v)}
                icon={<Orbit className="w-3.5 h-3.5 shrink-0" />}
                label="显示轨道相位"
                shortLabel="轨道"
                activeClass="bg-sky-500/20 text-sky-200 border-sky-400/50"
              />
              <ToggleChip
                active={showArrows}
                onClick={() => setShowArrows((v) => !v)}
                icon={<Sparkles className="w-3.5 h-3.5 shrink-0" />}
                label="显示弯箭头"
                shortLabel="弯箭头"
                activeClass="bg-amber-500/20 text-amber-200 border-amber-400/50"
              />
              <ToggleChip
                active={showMeasurements}
                onClick={() => setShowMeasurements((v) => !v)}
                icon={<Ruler className="w-3.5 h-3.5 shrink-0" />}
                label="显示键长/键角"
                shortLabel="键角"
                activeClass="bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
              />
              <div className="w-px h-4 bg-slate-800 mx-0.5 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  setIsHorizontalView(false);
                  setResetCameraCount((c) => c + 1);
                }}
                className="shrink-0 inline-flex items-center gap-1 lg:gap-1.5 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-lg text-[11px] lg:text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
                title="重置 3D 摄像机为初始正面视角 (Y轴向上)"
              >
                <Crosshair className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="lg:hidden">重置</span>
                <span className="hidden lg:inline">重置视角</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsHorizontalView(true);
                  setHorizontalCameraCount((c) => c + 1);
                }}
                className={`shrink-0 inline-flex items-center gap-1 lg:gap-1.5 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-lg text-[11px] lg:text-xs font-medium border transition-all ${
                  isHorizontalView
                    ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50'
                    : 'text-slate-300 border-transparent hover:text-white hover:bg-slate-800/80'
                }`}
                title="将相机旋转 90°，使垂直 Y 轴反应转为沿水平 X 轴自左向右推进"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span className="lg:hidden">横置</span>
                <span className="hidden lg:inline">横置视角</span>
              </button>
            </div>

            {/* 右侧：当反应包含 variants 时自动显示条件切换开关 */}
            {reaction.variants && reaction.variants.length > 0 && (
              <div className="max-w-full overflow-x-auto no-scrollbar flex items-center gap-1 p-1 lg:p-1.5 rounded-xl bg-slate-950/85 border border-amber-500/40 backdrop-blur-md shadow-xl pointer-events-auto">
                <span className="px-1.5 lg:px-2 text-[11px] font-semibold text-amber-300 flex items-center gap-1 shrink-0">
                  <GitBranch className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">反应条件：</span>
                </span>
                {reaction.variants.map((variant) => {
                  const isActive = activeVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setIsPlaying(false);
                        setProgress(0);
                      }}
                      className={`shrink-0 px-2 lg:px-2.5 py-1 rounded-lg text-[11px] lg:text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {variant.conditionLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 通用 3D 反应播放器核心画布 */}
          <ReactionPlayer
            reaction={reaction}
            atoms={activeAtoms}
            snapshot={snapshot}
            showOrbitals={showOrbitals}
            showArrows={showArrows}
            showMeasurements={showMeasurements}
            resetCameraCount={resetCameraCount}
            horizontalCameraCount={horizontalCameraCount}
          />

          {/* 底部悬浮栏：左侧原子配色与电子符号图例 + 右侧操作微提示（矮屏横屏自动隐藏释放画布高度） */}
          <div className="short-landscape:hidden absolute bottom-2 left-0 right-0 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:bottom-3 lg:pl-4 lg:pr-4 z-10 flex items-end justify-between gap-2 lg:gap-3 pointer-events-none">
            <div className="flex flex-wrap items-center gap-x-2 lg:gap-x-2.5 gap-y-1 px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-md text-[10px] lg:text-[11px] text-slate-300 max-w-full lg:max-w-[72%]">
              {presentElements.map((el) => {
                const vis = ELEMENT_VISUALS[el];
                return (
                  <span key={el} className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: vis.color }}
                    />
                    <span className="font-mono">{el}</span>
                    <span className="text-slate-500">{vis.nameZh}</span>
                  </span>
                );
              })}
              {showOrbitals && (
                <>
                  <span className="text-slate-700">|</span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    ψ(+)
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    ψ(−)
                  </span>
                </>
              )}
              {showArrows && (
                <>
                  <span className="text-slate-700">|</span>
                  <span className="text-sky-300">
                    <span className="hidden sm:inline">蓝实心: </span>2e⁻
                  </span>
                  <span className="text-amber-300">
                    <span className="hidden sm:inline">金鱼钩: </span>1e⁻
                  </span>
                </>
              )}
            </div>

            <div className="hidden md:block shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-800/70 text-[10px] text-slate-400">
              <span className="lg:hidden">单指旋转 · 双指缩放/平移</span>
              <span className="hidden lg:inline">左键 360° 旋转 · 滚轮缩放 · 右键平移</span>
            </div>
          </div>
        </main>

        {/* 4. 底部播放控制栏 */}
        <BottomControls
          isPlaying={isPlaying}
          speed={speed}
          progress={progress}
          keyframes={activeKeyframes}
          activeKeyframeIndex={snapshot.activeKeyframeIndex}
          onTogglePlay={handleTogglePlay}
          onResetProgress={() => handleSeek(0)}
          onChangeSpeed={setSpeed}
          onSeek={handleSeek}
        />
      </div>

      {/* 3. 右侧机理与同步势能面面板（桌面常驻，窄屏 z-50 滑出抽屉） */}
      <RightPanel
        reaction={reaction}
        keyframes={activeKeyframes}
        snapshot={snapshot}
        conditionLabel={activeVariant?.conditionLabel}
        equationOverride={activeVariant?.equation}
        equationNoteOverride={activeVariant?.equationNote}
        onSeek={handleSeek}
        isOpen={isRightDrawerOpen}
        onClose={() => setIsRightDrawerOpen(false)}
      />
    </div>
  );
};

const ToggleChip: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  shortLabel: string;
  activeClass: string;
}> = ({ active, onClick, icon, label, shortLabel, activeClass }) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 inline-flex items-center gap-1 lg:gap-1.5 px-2 lg:px-2.5 py-1 lg:py-1.5 rounded-lg text-[11px] lg:text-xs font-medium border transition-all ${
      active
        ? activeClass
        : 'bg-slate-900/60 text-slate-400 border-transparent hover:text-slate-200'
    }`}
  >
    {icon}
    <span className="lg:hidden">{shortLabel}</span>
    <span className="hidden lg:inline">{label}</span>
  </button>
);

export default App;
