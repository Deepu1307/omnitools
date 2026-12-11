'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { FAVORITES_EVENT, readFavoriteIds, resolveToolId, toggleFavoriteId } from '@/lib/favorites';

interface PinToolButtonProps {
  slug: string;
  toolName?: string;
  variant?: 'button' | 'icon';
  className?: string;
}

export default function PinToolButton({
  slug,
  toolName = 'tool',
  variant = 'button',
  className = '',
}: PinToolButtonProps) {
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    const id = resolveToolId(slug);
    const sync = () => {
      setIsPinned(readFavoriteIds().includes(id));
    };
    sync();
    window.addEventListener(FAVORITES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [slug]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const { isNowPinned } = toggleFavoriteId(slug);
    setIsPinned(isNowPinned);
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={isPinned ? `Unpin ${toolName}` : `Star / Pin ${toolName} to favorites`}
        aria-label={isPinned ? `Unpin ${toolName}` : `Pin ${toolName} to favorites`}
        className={`p-1.5 rounded-lg transition-colors ${
          isPinned
            ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
            : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50/70'
        } ${className}`}
      >
        <Star className={`w-4 h-4 ${isPinned ? 'fill-amber-500 text-amber-500' : ''}`} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isPinned ? 'Pinned to homepage favorites (click to remove)' : 'Pin this tool to homepage favorites'}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-2xs transition-all active:scale-95 ${
        isPinned
          ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200/80'
          : 'bg-white border-slate-200/90 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60 hover:text-amber-900'
      } ${className}`}
    >
      <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500 text-amber-500' : 'text-amber-500'}`} />
      <span>{isPinned ? 'Pinned' : 'Pin'}</span>
    </button>
  );
}
