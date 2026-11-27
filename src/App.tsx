import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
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

  // 支持键盘空格键播放/暂停
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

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

  return (
    <div className="w-screen h-screen flex bg-[#070b14] text-slate-100 overflow-hidden">
      {/* 1. 左侧边栏：王积涛《有机化学》目录树 */}
      <Sidebar
        selectedReactionId={selectedReactionId}
        onSelectReaction={(id) => setSelectedReactionId(id)}
      />

      {/* 中间区域（主 3D 交互舞台 + 底部播放控制栏） */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* 2. 中间主画布（3D 交互舞台） */}
        <main className="flex-1 relative min-h-0 overflow-hidden">
          {/* 顶部悬浮工具栏与 Variants 条件切换器 */}
          <div className="absolute top-3.5 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {/* 左侧：快捷图层开关 */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-950/80 border border-slate-800/90 backdrop-blur-md shadow-xl pointer-events-auto">
              <ToggleChip
                active={showOrbitals}
                onClick={() => setShowOrbitals((v) => !v)}
                icon={<Orbit className="w-3.5 h-3.5" />}
                label="显示轨道相位"
                activeClass="bg-sky-500/20 text-sky-200 border-sky-400/50"
              />
              <ToggleChip
                active={showArrows}
                onClick={() => setShowArrows((v) => !v)}
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="显示弯箭头"
                activeClass="bg-amber-500/20 text-amber-200 border-amber-400/50"
              />
              <ToggleChip
                active={showMeasurements}
                onClick={() => setShowMeasurements((v) => !v)}
                icon={<Ruler className="w-3.5 h-3.5" />}
                label="显示键长/键角"
                activeClass="bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
              />
              <div className="w-px h-4 bg-slate-800 mx-0.5" />
              <button
                type="button"
                onClick={() => {
                  setIsHorizontalView(false);
                  setResetCameraCount((c) => c + 1);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
                title="重置 3D 摄像机为初始正面视角 (Y轴向上)"
              >
                <Crosshair className="w-3.5 h-3.5 text-sky-400" />
                <span>重置视角</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsHorizontalView(true);
                  setHorizontalCameraCount((c) => c + 1);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  isHorizontalView
                    ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50'
                    : 'text-slate-300 border-transparent hover:text-white hover:bg-slate-800/80'
                }`}
                title="将相机旋转 90°，使垂直 Y 轴反应转为沿水平 X 轴自左向右推进"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                <span>横置视角</span>
              </button>
            </div>

            {/* 右侧：当反应包含 variants 时自动显示条件切换开关 */}
            {reaction.variants && reaction.variants.length > 0 && (
              <div className="flex items-center gap-1 p-1.5 rounded-xl bg-slate-950/85 border border-amber-500/40 backdrop-blur-md shadow-xl pointer-events-auto">
                <span className="px-2 text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                  <GitBranch className="w-3.5 h-3.5" />
                  反应条件：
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
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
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

          {/* 底部悬浮栏：左侧原子配色与电子符号图例 + 右侧鼠标操作微提示（防重叠弹性布局） */}
          <div className="absolute bottom-3 left-4 right-4 z-10 flex items-end justify-between gap-3 pointer-events-none">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-md text-[11px] text-slate-300 max-w-[72%]">
              {presentElements.map((el) => {
                const vis = ELEMENT_VISUALS[el];
                return (
                  <span key={el} className="inline-flex items-center gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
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
                  <span className="text-sky-300">蓝实心: 2e⁻</span>
                  <span className="text-amber-300">金鱼钩: 1e⁻</span>
                </>
              )}
            </div>

            <div className="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-800/70 text-[10px] text-slate-400">
              左键 360° 旋转 · 滚轮缩放 · 右键平移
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

      {/* 3. 右侧机理与同步势能面面板 */}
      <RightPanel
        reaction={reaction}
        keyframes={activeKeyframes}
        snapshot={snapshot}
        conditionLabel={activeVariant?.conditionLabel}
        equationOverride={activeVariant?.equation}
        equationNoteOverride={activeVariant?.equationNote}
        onSeek={handleSeek}
      />
    </div>
  );
};

const ToggleChip: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  activeClass: string;
}> = ({ active, onClick, icon, label, activeClass }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
      active
        ? activeClass
        : 'bg-slate-900/60 text-slate-400 border-transparent hover:text-slate-200'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

export default App;
