'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Search, Sparkles } from 'lucide-react';
import BrandLogo from './BrandLogo';
import CommandPalette from './CommandPalette';
import { CATEGORY_NAV_ITEMS } from '@/lib/categoryNav';

export default function Navbar() {
  const pathname = usePathname();
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [shortcutKey, setShortcutKey] = useState<string>('⌘K');
  const activeCatRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    activeCatRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [pathname]);

  // Detect OS for shortcut key display and listen for Cmd+K / Ctrl+K
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isApple = /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent || navigator.platform);
      setShortcutKey(isApple ? '⌘K' : 'Ctrl K');
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (typeof window !== 'undefined' && window.location.pathname === '/tools/whiteboard') return;
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          Boolean((e.target as HTMLElement | null)?.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          setIsCommandOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navCategories = [
    {
      href: '/tools',
      label: 'All Tools',
      icon: <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />,
    },
    ...CATEGORY_NAV_ITEMS,
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-7xl 2xl:max-w-screen-2xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Main Top Bar */}
          <div className="h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            {/* Unified Brand Logo - Pixel-perfect match with Favicon */}
            <Link 
              href="/" 
              className="group py-1 shrink-0 min-w-0"
              aria-label="LocalKit Home"
            >
              <BrandLogo />
            </Link>

            {/* Quick Search Bar (Cmd+K trigger) */}
            <button
              onClick={() => setIsCommandOpen(true)}
              className="hidden sm:flex flex-1 items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-400 text-xs font-medium transition-all shadow-2xs max-w-[220px] md:max-w-xs min-w-0 group"
            >
              <Search className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />
              <span className="flex-1 text-left text-slate-500 truncate">Quick search tools...</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-500 shadow-2xs shrink-0">
                {shortcutKey}
              </kbd>
            </button>

            {/* Right Action: Support Creator Button & Mobile Search */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                onClick={() => setIsCommandOpen(true)}
                className="sm:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 border border-slate-200 shrink-0"
                aria-label="Search tools"
              >
                <Search className="w-4 h-4" />
              </button>
              <a
                href="https://buymeacoffee.com/deepu1307"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 rounded-xl transition-all shadow-2xs whitespace-nowrap group hover:scale-[1.02]"
              >
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="sm:hidden">Support</span>
                <span className="hidden sm:inline">Support Creator</span>
              </a>
            </div>
          </div>

          {/* Secondary Streamlined Category Bar with Crisp Vector Icons */}
          <div className="border-t border-slate-100 py-2.5 flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth text-xs font-semibold whitespace-nowrap">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mr-1 shrink-0">
              Categories:
            </span>
            {navCategories.map((cat) => {
              const isActive =
                cat.href === '/tools'
                  ? pathname === '/tools'
                  : pathname === cat.href;
              return (
                <Link
                  key={cat.href}
                  ref={isActive ? activeCatRef : undefined}
                  href={cat.href}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? 'text-indigo-700 bg-indigo-50/90 border border-indigo-200 hover:bg-indigo-100'
                      : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100 border border-transparent'
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Global Command Palette */}
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
    </>
  );
}