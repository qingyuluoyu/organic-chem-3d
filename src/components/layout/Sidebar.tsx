import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, ChevronRight, GraduationCap, Search, X } from 'lucide-react';
import moleculeMark from '../../assets/molecule-mark.svg';
import { BASIC_CURATED_IDS, TEXTBOOK_CHAPTERS } from '../../data/catalog';
import type { CatalogReactionItem, MechanismType } from '../../types/reaction';

export type SidebarViewMode = 'chapter' | 'mechanism' | 'basic';

interface SidebarProps {
  selectedReactionId: string;
  activeChapter: number;
  activeMechanism: MechanismType;
  onSelectReaction: (id: string) => void;
  viewMode: SidebarViewMode;
  onChangeViewMode: (mode: SidebarViewMode) => void;
  isOpen: boolean;
  onClose: () => void;
}

const catalogItems = TEXTBOOK_CHAPTERS.flatMap(chapter => chapter.items);
const availableItems = catalogItems.filter(item => item.available);
const groups = Array.from(new Set(catalogItems.map(item => item.mechanismType)));
const curated = BASIC_CURATED_IDS.flatMap(id => {
  const item = availableItems.find(entry => entry.id === id);
  return item ? [item] : [];
});
const normalizeQuery = (value: string) => value.normalize('NFKC').trim().toLowerCase();

export function Sidebar({ selectedReactionId, activeChapter, activeMechanism, onSelectReaction, viewMode, onChangeViewMode, isOpen, onClose }: SidebarProps) {
  const activeGroup = viewMode === 'mechanism' ? activeMechanism : String(activeChapter);
  const [expanded, setExpanded] = useState<{ context: string; group: string }>({ context: '', group: '' });
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const search = normalizeQuery(query);
  const result = useMemo(() => {
    if (!search) return [];
    return availableItems.filter(item =>
      normalizeQuery([item.id, item.title, item.mechanismType, item.textbookSection].join(' ')).includes(search));
  }, [search]);

  useEffect(() => {
    if (isOpen && !window.matchMedia('(pointer: coarse)').matches) searchRef.current?.focus();
  }, [isOpen]);

  const groupKey = viewMode + ':' + activeGroup;
  const openGroup = expanded.context === groupKey ? expanded.group : activeGroup;
  const toggleGroup = (id: string) => setExpanded({ context: groupKey, group: openGroup === id ? '' : id });

  function renderItem(item: CatalogReactionItem) {
    const selected = selectedReactionId === item.id;
    return (
      <button
        type="button"
        key={item.id}
        className="reaction-link"
        aria-current={selected ? 'true' : undefined}
        disabled={!item.available}
        onClick={() => onSelectReaction(item.id)}
      >
        <span>{item.title}</span>
        {selected && <ChevronRight size={15} />}
        {!item.available && <small>待开放</small>}
      </button>
    );
  }

  function renderGroup(id: string, title: string, items: CatalogReactionItem[], chapter?: number) {
    const open = openGroup === id;
    const count = items.filter(item => item.available).length;
    return (
      <section className="catalog-group" key={id}>
        <button className="catalog-group-toggle" type="button" onClick={() => toggleGroup(id)} aria-expanded={open}>
          {chapter && <span className="chapter-number">{String(chapter).padStart(2, '0')}</span>}
          <span className="catalog-group-title">{title}</span>
          <span className="chapter-count">{count}</span>
          <ChevronRight size={15} className="group-chevron" />
        </button>
        {open && <div className="catalog-items">{items.map(renderItem)}</div>}
      </section>
    );
  }

  function changeMode(mode: SidebarViewMode) {
    setQuery('');
    onChangeViewMode(mode);
  }

  return (
    <aside id="reaction-directory" aria-label="反应目录" className="lab-sidebar" data-open={isOpen}>
      <div className="sidebar-brand">
        <img className="brand-mark" src={moleculeMark} alt="" width={42} height={42} />
        <div><strong>分子反应课堂</strong><p>有机化学 3D 教学</p></div>
        <button className="workspace-button mobile-entry" aria-label="关闭目录" onClick={onClose} type="button"><X size={17} /></button>
      </div>

      <div className="sidebar-tools">
        <label className="catalog-search">
          <Search size={16} aria-hidden="true" />
          <input ref={searchRef} type="search" aria-label="搜索反应" placeholder="搜索反应，例如 SN2" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="catalog-feature" type="button" aria-pressed={viewMode === 'basic'} onClick={() => changeMode(viewMode === 'basic' ? 'chapter' : 'basic')}>
          <span className="feature-icon"><GraduationCap size={17} /></span>
          <span><strong>基础精选</strong><small>从典型反应开始</small></span>
          <ArrowUpRight size={16} />
        </button>
        <div className="catalog-modes" aria-label="目录分类">
          <button type="button" aria-pressed={viewMode === 'chapter'} onClick={() => changeMode('chapter')}>按章节</button>
          <button type="button" aria-pressed={viewMode === 'mechanism'} onClick={() => changeMode('mechanism')}>按机理</button>
        </div>
      </div>

      <nav className="catalog-scroll" aria-label="反应列表">
        {search ? (
          result.length ? <div className="catalog-items">{result.map(renderItem)}</div>
            : <p className="catalog-empty" role="status">没有匹配的反应</p>
        ) : viewMode === 'basic' ? (
          <div className="catalog-items">{curated.map(renderItem)}</div>
        ) : viewMode === 'chapter' ? (
          TEXTBOOK_CHAPTERS.map(chapter => renderGroup(String(chapter.chapter), chapter.title.replace(/^第[一二三四五六七八九十\d]+章\s*/, ''), chapter.items, chapter.chapter))
        ) : (
          groups.map(group => renderGroup(group, group, catalogItems.filter(item => item.mechanismType === group)))
        )}
      </nav>

      <div className="sidebar-foot"><BookOpen size={15} /><span>{availableItems.length} 个交互反应</span></div>
    </aside>
  );
}
