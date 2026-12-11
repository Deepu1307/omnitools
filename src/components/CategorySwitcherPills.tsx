import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CATEGORY_NAV_ITEMS } from '@/lib/categoryNav';
import { TOOLS } from '@/types/tools';

interface CategorySwitcherPillsProps {
  activeSlug: 'all' | string;
}

export default function CategorySwitcherPills({ activeSlug }: CategorySwitcherPillsProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <Link
        href="/"
        className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-indigo-100/90 hover:bg-indigo-600 text-indigo-800 hover:text-white border border-indigo-300 hover:border-indigo-600 text-xs font-bold shadow-2xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-indigo-700 group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
        <span>Home</span>
      </Link>

      <div className="flex flex-wrap gap-1.5">
        <Link
          href="/tools"
          className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            activeSlug === 'all'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
              : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
          }`}
        >
          All Tools ({TOOLS.length})
        </Link>
        {CATEGORY_NAV_ITEMS.map((c) => (
          <Link
            key={c.slug}
            href={c.href}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              c.slug === activeSlug
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
