import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { TEXTBOOK_CHAPTERS } from '../../data/catalog';
import { CatalogReactionItem } from '../../types/reaction';

interface SidebarProps {
  selectedReactionId: string;
  onSelectReaction: (id: string) => void;
}

type ViewMode = 'chapter' | 'mechanism';

export const Sidebar: React.FC<SidebarProps> = ({ selectedReactionId, onSelectReaction }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('chapter');
  // 默认展开全部 11 章完整目录树
  const [expandedChapters, setExpandedChapters] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
    7: true,
    8: true,
    9: true,
    10: true,
    11: true,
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

  return (
    <aside className="w-80 shrink-0 h-full bg-[#0b1120] border-r border-slate-800/80 flex flex-col select-none">
      {/* 实验室品牌头部 */}
      <div className="p-4 border-b border-slate-800/80 bg-gradient-to-br from-slate-900/90 via-[#0b1120] to-sky-950/20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shadow-[0_0_15px_rgba(56,189,248,0.2)]">
            <Atom className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wide text-slate-100">
              3D 有机化学反应实验室
            </h1>
            <p className="text-[11px] text-sky-400/80 font-medium">
              王积涛《有机化学 第三版 上册》
            </p>
          </div>
        </div>

        {/* 视图切换双按钮 */}
        <div className="mt-3.5 grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-950/80 border border-slate-800/90">
          <button
            type="button"
            onClick={() => setViewMode('chapter')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
              viewMode === 'chapter'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>按教材章节</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mechanism')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-all ${
              viewMode === 'mechanism'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>按机理类型</span>
          </button>
        </div>
      </div>

      {/* 目录滚动列表 */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5">
        {viewMode === 'chapter'
          ? TEXTBOOK_CHAPTERS.map((ch) => {
              const isOpen = !!expandedChapters[ch.chapter];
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
                      {isOpen ? (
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

                  {isOpen && (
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
            })
          : mechanismGroups.map(([mechType, items]) => (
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
      </div>

      {/* 底部统计栏 */}
      <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          已上线 {availableCount} 个全交互 3D 剧本
        </span>
        <span className="font-mono text-slate-500">共 11 章</span>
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
