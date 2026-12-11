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
  href: '/',
  label: 'Back to All Tools',
};

export default function BackToToolsLink({
  className = 'inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-6 transition-colors',
}: {
  className?: string;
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

  return (
    <Link href={origin.href} className={className}>
      <ArrowLeft className="w-4 h-4 shrink-0" />
      <span>{origin.label}</span>
    </Link>
  );
}
