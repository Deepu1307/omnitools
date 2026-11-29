'use client';

import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';

interface ShareToolButtonProps {
  toolName?: string;
  slug?: string;
  className?: string;
  variant?: 'button' | 'icon';
}

export default function ShareToolButton({
  toolName = 'LocalKit Tool',
  slug,
  className = '',
  variant = 'button',
}: ShareToolButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = typeof window !== 'undefined' 
      ? (slug ? `${window.location.origin}/tools/${slug}` : window.location.href)
      : '';

    // If mobile supports native share sheet, trigger it
    if (typeof navigator !== 'undefined' && navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({
          title: `${toolName} | LocalKit.online`,
          text: `Use this 100% private, free in-browser tool: ${toolName}`,
          url,
        });
        return;
      } catch (err) {
        // User cancelled or fallback to clipboard
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (err) {
      console.error('Failed to copy share link', err);
    }
  };

  if (variant === 'icon') {
    return (
      <button
        onClick={handleShare}
        title={copied ? 'Link Copied!' : 'Share Tool'}
        className={`p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all ${className}`}
        aria-label="Share tool link"
      >
        {copied ? (
          <Check className="w-4 h-4 text-emerald-600 animate-scaleIn" />
        ) : (
          <Share2 className="w-4 h-4" />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={handleShare}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all active:scale-95 ${className}`}
      title="Share direct link to this tool"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span className="text-emerald-700 font-bold">Link Copied!</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-slate-500" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
