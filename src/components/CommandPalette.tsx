'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, X, Star, Clock, Trash2, FolderOpen } from 'lucide-react';
import { TOOLS, CATEGORY_HUBS } from '@/types/tools';
import { FAVORITES_EVENT, readFavoriteIds, toggleFavoriteId } from '@/lib/favorites';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

type PaletteFilter = 'all' | 'pinned' | 'recent' | 'pdf' | 'calculator' | 'media' | 'india';

interface PaletteItem {
  key: string;
  href: string;
  title: string;
  subtitle: string;
  badge?: string;
  section: string;
  toolId?: string;
  slug?: string;
  isCategory?: boolean;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<PaletteFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const router = useRouter();

  // Reset search text, tab, selection & reload favorites/recent on every reopen
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveTab('all');
    setSelectedIndex(0);
    setFavoriteIds(readFavoriteIds());
    try {
      const recRaw = localStorage.getItem('localkit_recent_tools');
      setRecentSlugs(recRaw ? JSON.parse(recRaw) : []);
    } catch {
      setRecentSlugs([]);
    }
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    const syncFavs = () => setFavoriteIds(readFavoriteIds());
    window.addEventListener(FAVORITES_EVENT, syncFavs);
    return () => window.removeEventListener(FAVORITES_EVENT, syncFavs);
  }, []);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchesTool = (t: (typeof TOOLS)[number]) => {
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q)) ||
        t.category.toLowerCase().includes(q)
      );
    };

    const toToolItem = (t: (typeof TOOLS)[number], section: string): PaletteItem => ({
      key: `${section}-${t.id}`,
      href: `/tools/${t.slug}`,
      title: t.name,
      subtitle: t.description,
      badge: t.badge,
      section,
      toolId: t.id,
      slug: t.slug,
    });

    if (activeTab === 'pinned') {
      return TOOLS.filter((t) => favoriteIds.includes(t.id) && matchesTool(t)).map((t) =>
        toToolItem(t, 'Pinned')
      );
    }

    if (activeTab === 'recent') {
      return recentSlugs
        .map((s) => TOOLS.find((t) => t.slug === s))
        .filter((t): t is (typeof TOOLS)[number] => Boolean(t && matchesTool(t)))
        .map((t) => toToolItem(t, 'Recent'));
    }

    if (activeTab === 'pdf') {
      return TOOLS.filter((t) => (t.category === 'pdf' || t.id === 'unlock-pdf') && matchesTool(t)).map(
        (t) => toToolItem(t, 'PDF Tools')
      );
    }

    if (activeTab === 'calculator') {
      return TOOLS.filter((t) => t.category === 'calculator' && matchesTool(t)).map((t) =>
        toToolItem(t, 'Finance & Calc')
      );
    }

    if (activeTab === 'media') {
      return TOOLS.filter((t) => t.category === 'media' && matchesTool(t)).map((t) =>
        toToolItem(t, 'Image & Video')
      );
    }

    if (activeTab === 'india') {
      const indiaHub = CATEGORY_HUBS.find((h) => h.slug === 'india-tools');
      return TOOLS.filter((t) => (indiaHub ? indiaHub.filter(t) : false) && matchesTool(t)).map((t) =>
        toToolItem(t, 'India Suite')
      );
    }

    // Default 'all' view
    if (!q) {
      const seen = new Set<string>();
      const out: PaletteItem[] = [];

      for (const t of TOOLS) {
        if (favoriteIds.includes(t.id)) {
          seen.add(t.slug);
          out.push(toToolItem(t, 'Pinned Favorites'));
        }
      }
      for (const slug of recentSlugs) {
        if (seen.has(slug)) continue;
        const t = TOOLS.find((x) => x.slug === slug);
        if (t) {
          seen.add(t.slug);
          out.push(toToolItem(t, 'Recently Used'));
        }
      }
      for (const t of TOOLS) {
        if (seen.has(t.slug)) continue;
        out.push(toToolItem(t, 'All Tools'));
      }
      return out;
    }

    const matchingHubs: PaletteItem[] = CATEGORY_HUBS.filter(
      (h) => h.title.toLowerCase().includes(q) || h.description.toLowerCase().includes(q)
    ).map((h) => ({
      key: `cat-${h.slug}`,
      href: `/category/${h.slug}`,
      title: h.title,
      subtitle: h.description,
      badge: 'Category Hub',
      section: 'Category Hubs',
      isCategory: true,
    }));

    const matchingTools = TOOLS.filter(matchesTool).map((t) => toToolItem(t, 'Tools'));
    return [...matchingTools, ...matchingHubs];
  }, [query, activeTab, favoriteIds, recentSlugs]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeTab, items.length]);

  useEffect(() => {
    const el = itemRefs.current[selectedIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleSelect = (item: PaletteItem) => {
    onClose();
    router.push(item.href);
  };

  const handleClearSearch = () => {
    setQuery('');
    setActiveTab('all');
    setSelectedIndex(0);
    inputRef.current?.focus();
  };

  const handleClearRecent = () => {
    setRecentSlugs([]);
    try {
      localStorage.removeItem('localkit_recent_tools');
    } catch {}
    if (activeTab === 'recent') setActiveTab('all');
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || (e.ctrlKey && e.key.toLowerCase() === 'n')) {
      e.preventDefault();
      if (items.length === 0) return;
      setSelectedIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
      e.preventDefault();
      if (items.length === 0) return;
      setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSelectedIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      if (items.length > 0) setSelectedIndex(items.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = items[selectedIndex] || items[0];
      if (target) handleSelect(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick search tools"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-2 px-4 py-3.5 border-b border-slate-100">
          <Search className="w-5 h-5 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            id="command-palette-search"
            name="command-search"
            aria-label="Search tools or commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search 48 tools & hubs (↑↓ navigate, ↵ open)..."
            autoFocus
            className="w-full text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {(query !== '' || activeTab !== 'all') && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold transition-colors shrink-0"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Filter Chips */}
        <div className="px-3 py-2 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${TOOLS.length})` },
                { id: 'pinned', label: `★ Pinned (${favoriteIds.length})` },
                { id: 'recent', label: `Recent (${recentSlugs.length})` },
                { id: 'pdf', label: 'PDF' },
                { id: 'calculator', label: 'Finance' },
                { id: 'media', label: 'Media' },
                { id: 'india', label: 'India' },
              ] as { id: PaletteFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {recentSlugs.length > 0 && (
            <button
              type="button"
              onClick={handleClearRecent}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600 shrink-0 transition-colors"
              title="Clear recent tools history"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear recent</span>
            </button>
          )}
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs font-medium text-slate-500">
                {activeTab === 'pinned'
                  ? 'No pinned tools yet — click the ★ icon on any tool to pin it.'
                  : activeTab === 'recent'
                  ? 'No recent tools recorded yet.'
                  : `No matching tools found for "${query}"`}
              </p>
              {(query !== '' || activeTab !== 'all') && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            items.map((item, index) => {
              const isSelected = index === selectedIndex;
              const isPinned = item.toolId ? favoriteIds.includes(item.toolId) : false;
              const prevSection = index > 0 ? items[index - 1].section : null;
              const showSectionHeader = item.section !== prevSection && item.section !== 'Tools';

              return (
                <React.Fragment key={item.key}>
                  {showSectionHeader && (
                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      {item.section === 'Pinned Favorites' && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                      {item.section === 'Recently Used' && <Clock className="w-3 h-3 text-indigo-500" />}
                      {item.section === 'Category Hubs' && <FolderOpen className="w-3 h-3 text-emerald-500" />}
                      <span>{item.section}</span>
                    </div>
                  )}
                  <div
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    role="option"
                    aria-selected={isSelected}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-950 border border-indigo-200'
                        : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm truncate">{item.title}</span>
                        {item.badge && (
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                              item.isCategory
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.slug && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const { nextIds } = toggleFavoriteId(item.slug!);
                            setFavoriteIds(nextIds);
                          }}
                          title={isPinned ? 'Unpin tool' : 'Pin tool to favorites'}
                          aria-label={isPinned ? 'Unpin tool' : 'Pin tool to favorites'}
                          className={`p-1 rounded-lg transition-colors ${
                            isPinned ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500' : ''}`} />
                        </button>
                      )}
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected ? 'text-indigo-600 translate-x-0.5' : 'text-slate-400 opacity-60'
                        }`}
                      />
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">↑↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">↵</kbd>
              <span>Open</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]">ESC</kbd>
            <span>Close</span>
          </span>
        </div>
      </div>
    </div>
  );
}
