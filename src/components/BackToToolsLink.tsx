'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export interface BackOrigin {
  href: string;
  label: string;
}

const DEFAULT_ORIGIN: BackOrigin = {
  href: '/tools',
  label: 'Back to All Tools',
};

export default function BackToToolsLink({
  className = 'mb-6',
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const pathname = usePathname();
  const [origin, setOrigin] = useState<BackOrigin>(DEFAULT_ORIGIN);

  useEffect(() => {
    const syncOrigin = () => {
      try {
        const raw = sessionStorage.getItem('localkit_back_origin');
        if (!raw) {
          setOrigin(DEFAULT_ORIGIN);
          return;
        }
        const parsed = JSON.parse(raw) as BackOrigin;
        if (parsed?.href && parsed?.label) {
          setOrigin(parsed);
        }
      } catch (_) {}
    };

    syncOrigin();
    window.addEventListener('localkit-origin-updated', syncOrigin);
    return () => window.removeEventListener('localkit-origin-updated', syncOrigin);
  }, [pathname]);

  const spacingClasses = className
    .split(/\s+/)
    .filter((t) => /^(mb-|mt-|my-|print:)/.test(t))
    .join(' ');

  return (
    <Link
      href={origin.href}
      className={`group inline-flex items-center gap-1.5 sm:gap-2 ${
        compact ? 'px-2.5 sm:px-3 py-1.5 max-w-[140px] sm:max-w-none' : 'px-3.5 py-1.5'
      } rounded-xl bg-indigo-100/90 hover:bg-indigo-600 text-indigo-800 hover:text-white border border-indigo-300 hover:border-indigo-600 text-xs font-bold shadow-2xs transition-all active:scale-95 ${spacingClasses}`}
    >
      <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-indigo-700 group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
      <span className="truncate">{compact ? origin.label.replace(/^Back to\s+/i, '') : origin.label}</span>
    </Link>
  );
}
