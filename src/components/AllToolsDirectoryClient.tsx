'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, Star, X } from 'lucide-react';
import { TOOLS } from '@/types/tools';
import { FAVORITES_EVENT, readFavoriteIds } from '@/lib/favorites';
import ShareToolButton from '@/components/ShareToolButton';
import PinToolButton from '@/components/PinToolButton';

export default function AllToolsDirectoryClient() {
  const [query, setQuery] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setFavoriteIds(readFavoriteIds());
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) => {
      if (onlyPinned && !favoriteIds.includes(t.id)) return false;
      if (onlyPopular && !t.isPopular) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q)) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [query, onlyPinned, onlyPopular, favoriteIds]);

  return (
    <div className="space-y-6">
      {/* Compact Filter Bar matching Category Hub UX */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter all ${TOOLS.length} tools by name or keyword...`}
            aria-label="Filter all tools"
            className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyPopular((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              onlyPopular
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
            }`}
          >
            Popular
          </button>
          <button
            type="button"
            onClick={() => setOnlyPinned((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
              onlyPinned
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyPinned || favoriteIds.length > 0 ? 'fill-amber-500 text-amber-500' : 'text-amber-500'}`} />
            <span>Pinned ({favoriteIds.length})</span>
          </button>
          <span className="text-xs font-semibold text-slate-400 px-1">
            {filtered.length} / {TOOLS.length}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-500">No tools matched your filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOnlyPinned(false);
              setOnlyPopular(false);
            }}
            className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
          {filtered.map((tool) => (
            <Link
              key={tool.id}
              href={`/tools/${tool.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                    {tool.badge || tool.category}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <ShareToolButton variant="icon" toolName={tool.name} slug={tool.slug} />
                    <PinToolButton slug={tool.slug} toolName={tool.name} variant="icon" />
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all ml-0.5" />
                  </div>
                </div>
                <h2 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {tool.name}
                </h2>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-3">
                  {tool.description}
                </p>
              </div>
              <span className="text-xs font-bold text-indigo-600">Open Tool →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
