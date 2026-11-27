import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  GraduationCap,
  Layers,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { BASIC_CURATED_IDS, TEXTBOOK_CHAPTERS } from '../../data/catalog';
import { REACTION_MAP } from '../../data/reactions';
import { CatalogReactionItem, ReactionData } from '../../types/reaction';

export type SidebarViewMode = 'chapter' | 'mechanism' | 'basic';

interface SidebarProps {
  selectedReactionId: string;
  onSelectReaction: (id: string) => void;
  viewMode: SidebarViewMode;
  onChangeViewMode: (mode: SidebarViewMode) => void;
  isOpen?: boolean;
  onClose?: () => void;
  isPresentationMode?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  selectedReactionId,
  onSelectReaction,
  viewMode,
  onChangeViewMode,
  isOpen = false,
  onClose,
  isPresentationMode = false,
}) => {
  // 默认展开全部章节目录树（动态兼容新增跨册拓展章节，杜绝 undefined 分类错误）
  const [expandedChapters, setExpandedChapters] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    TEXTBOOK_CHAPTERS.forEach((ch) => {
      initial[ch.chapter] = true;
    });
    return initial;
  });

  const availableCount = useMemo(
    () =>
      TEXTBOOK_CHAPTERS.reduce(
        (sum, ch) => sum + ch.items.filter((i) => i.available).length,
        0
      ),
    []
  );

  const toggleChapter = (ch: number) => {
    setExpandedChapters((prev) => ({ ...prev, [ch]: !prev[ch] }));
  };

  // 按机理类型分组聚合
  const mechanismGroups = useMemo(() => {
    const map = new Map<string, CatalogReactionItem[]>();
    TEXTBOOK_CHAPTERS.forEach((ch) => {
      ch.items.forEach((item) => {
        const list = map.get(item.mechanismType) ?? [];
        list.push(item);
        map.set(item.mechanismType, list);
      });
    });
    return Array.from(map.entries());
  }, []);

  // 聚合所有配置了 basicTeaching 的基础精选反应（优先按推荐顺序排列）
  const basicReactions = useMemo(() => {
    const ordered: ReactionData[] = [];
    const visited = new Set<string>();

    BASIC_CURATED_IDS.forEach((id) => {
      const r = REACTION_MAP[id];
      if (r && r.basicTeaching) {
        ordered.push(r);
        visited.add(id);
      }
    });

    Object.values(REACTION_MAP).forEach((r) => {
      if (r.basicTeaching && !visited.has(r.id)) {
        ordered.push(r);
        visited.add(r.id);
      }
    });

    return ordered;
  }, []);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-[min(20rem,86vw)] pl-[env(safe-area-inset-left)] shrink-0 h-full bg-[#0b1120] border-r border-slate-800/80 flex flex-col select-none transition-transform duration-300 ease-out ${
        isPresentationMode
          ? 'translate-x-[-100%] pointer-events-none'
          : `${
              isOpen
                ? 'translate-x-0 pointer-events-auto shadow-2xl shadow-black/80'
                : 'translate-x-[-100%] pointer-events-none'
            } lg:pl-0 lg:static lg:z-auto lg:w-80 lg:translate-x-0 lg:pointer-events-auto lg:shadow-none`
      }`}
    >
      {/* 实验室品牌头部 */}
      <div className="p-4 short-landscape:p-2.5 border-b border-slate-800/80 bg-gradient-to-br from-slate-900/90 via-[#0b1120] to-sky-950/20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-lg bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shadow-[0_0_15px_rgba(56,189,248,0.2)]">
              <Atom className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-wide text-slate-100 truncate">
                3D 有机化学反应实验室
              </h1>
              <p className="text-[11px] text-sky-400/80 font-medium truncate">
                王积涛《有机化学》全交互教学库
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0"
              aria-label="关闭目录抽屉"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 紧凑三等分模式切换栏：教材章节 / 机理类型 / 基础精选（单行对齐不换行） */}
        <div className="mt-3.5 grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-950/80 border border-slate-800/90 text-xs">
          <button
            type="button"
            onClick={() => onChangeViewMode('chapter')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              viewMode === 'chapter'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                : 'text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>教材章节</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('mechanism')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              viewMode === 'mechanism'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                : 'text-slate-400 border border-transparent hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>机理类型</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('basic')}
            className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
              viewMode === 'basic'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/55 shadow-sm'
                : 'text-slate-400 border border-transparent hover:text-amber-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span>基础精选</span>
          </button>
        </div>
      </div>

      {/* 目录滚动列表 */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5">
        {viewMode === 'chapter' &&
          TEXTBOOK_CHAPTERS.map((ch) => {
            const isChOpen = !!expandedChapters[ch.chapter];
            const hasAvailable = ch.items.some((i) => i.available);

            return (
              <div
                key={ch.chapter}
                className="rounded-lg border border-slate-800/60 bg-slate-900/35 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleChapter(ch.chapter)}
                  className="w-full px-3 py-2.5 flex items-start gap-2 text-left hover:bg-slate-800/40 transition-colors"
                >
                  <span className="mt-0.5 text-slate-400">
                    {isChOpen ? (
                      <ChevronDown className="w-4 h-4 text-sky-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-slate-200 truncate">
                        {ch.title}
                      </span>
                      {hasAvailable && (
                        <span className="shrink-0 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{ch.subtitle}</p>
                  </div>
                </button>

                {isChOpen && (
                  <div className="px-2 pb-2 pt-0.5 space-y-1 border-t border-slate-800/50">
                    {ch.items.map((item) => (
                      <ReactionItemRow
                        key={item.id}
                        item={item}
                        isSelected={selectedReactionId === item.id}
                        onSelect={onSelectReaction}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

        {viewMode === 'mechanism' &&
          mechanismGroups.map(([mechType, items]) => (
            <div
              key={mechType}
              className="rounded-lg border border-slate-800/60 bg-slate-900/35 overflow-hidden p-2"
            >
              <div className="px-2 py-1 flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-sky-400" />
                  {mechType}
                </span>
                <span className="text-[10px] font-mono text-slate-500">{items.length} 项</span>
              </div>
              <div className="mt-1 space-y-1">
                {items.map((item) => (
                  <ReactionItemRow
                    key={item.id}
                    item={item}
                    isSelected={selectedReactionId === item.id}
                    onSelect={onSelectReaction}
                    showSection
                  />
                ))}
              </div>
            </div>
          ))}

        {viewMode === 'basic' && (
          <div className="space-y-2">
            <div className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200/90 leading-relaxed">
              精选高频必考核心反应，已自动关闭电子云轨道，聚焦<strong className="font-semibold text-amber-100">断键与成键部位</strong>及通俗口诀解说。
            </div>

            {basicReactions.map((rxn) => {
              const isSelected = selectedReactionId === rxn.id;
              const bt = rxn.basicTeaching!;
              const hasIsotope = rxn.atoms.some((a) => Boolean(a.isotopeTag));
              return (
                <button
                  key={rxn.id}
                  type="button"
                  onClick={() => onSelectReaction(rxn.id)}
                  className={`w-full p-2.5 rounded-lg text-left transition-all border ${
                    isSelected
                      ? 'bg-amber-500/18 border-amber-400/60 text-amber-50 shadow-[0_0_14px_rgba(245,158,11,0.18)]'
                      : 'bg-slate-900/60 border-slate-800/75 text-slate-200 hover:bg-slate-800/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-semibold leading-snug break-words whitespace-normal">
                      {bt.title}
                    </div>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        hasIsotope
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                          : isSelected
                          ? 'bg-sky-400/25 text-sky-200 border border-sky-400/50'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {hasIsotope ? '¹⁸O 示踪' : rxn.mechanismType.split(' ')[0]}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {bt.bondHints}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 底部统计栏 */}
      <div className="px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          已上线 {availableCount} 个全交互 3D 剧本
        </span>
        <span className="font-mono text-slate-500">
          {viewMode === 'basic'
            ? `精选 ${basicReactions.length} 项`
            : `共 ${TEXTBOOK_CHAPTERS.length} 组`}
        </span>
      </div>
    </aside>
  );
};

const ReactionItemRow: React.FC<{
  item: CatalogReactionItem;
  isSelected: boolean;
  onSelect: (id: string) => void;
  showSection?: boolean;
}> = ({ item, isSelected, onSelect, showSection }) => {
  if (!item.available) {
    return (
      <div className="px-2.5 py-2 rounded-md bg-slate-950/30 border border-transparent flex items-center justify-between gap-2 opacity-60 cursor-not-allowed">
        <div className="min-w-0">
          <div className="text-xs text-slate-400 truncate">{item.title}</div>
          {showSection && (
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {item.textbookSection}
            </div>
          )}
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800/90 text-slate-400 border border-slate-700/60">
          <Lock className="w-2.5 h-2.5" />
          Coming Soon
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={`w-full px-2.5 py-2 rounded-md text-left transition-all flex items-center justify-between gap-2 ${
        isSelected
          ? 'bg-sky-500/20 border border-sky-400/50 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.18)]'
          : 'bg-slate-900/60 border border-slate-800/70 text-slate-200 hover:bg-slate-800/70 hover:border-slate-700'
      }`}
    >
      <div className="min-w-0">
        <div className="text-xs font-medium truncate">{item.title}</div>
        <div className="text-[10px] text-sky-400/80 font-mono mt-0.5">{item.textbookSection}</div>
      </div>
      <span
        className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
          isSelected
            ? 'bg-sky-400/25 text-sky-200 border border-sky-400/50'
            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
        }`}
      >
        3D 交互
      </span>
    </button>
  );
};
