'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Share2, Check, Copy, MessageCircle, Send, Mail, X } from 'lucide-react';
import PinToolButton from './PinToolButton';

interface ShareToolButtonProps {
  toolName?: string;
  slug?: string;
  className?: string;
  variant?: 'button' | 'icon';
  dropUp?: boolean;
  compact?: boolean;
}

export default function ShareToolButton({
  toolName = 'LocalKit Tool',
  slug,
  className = '',
  variant = 'button',
  dropUp = false,
  compact = false,
}: ShareToolButtonProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const getShareUrl = () => {
    if (typeof window === 'undefined') return 'https://localkit.online';
    if (slug) return `${window.location.origin}/tools/${slug}`;
    return window.location.href;
  };

  const getShareMessage = () => {
    const url = getShareUrl();
    return `Check out this free, 100% private tool (${toolName}) — no signup & zero file uploads: ${url}`;
  };

  const copyLink = async () => {
    const url = getShareUrl();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (_) {}
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = getShareUrl();

    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      /mobile|android|iphone|ipad/i.test(navigator.userAgent)
    ) {
      try {
        await navigator.share({
          title: `${toolName} | LocalKit.online`,
          text: `Free & private in-browser tool: ${toolName} (Zero uploads)`,
          url,
        });
        return;
      } catch (_) {
        // Fallback below
      }
    }

    if (variant === 'icon') {
      await copyLink();
      return;
    }

    setMenuOpen((o) => !o);
  };

  if (variant === 'icon') {
    return (
      <button
        onClick={handleShare}
        title={copied ? 'Link Copied!' : `Share ${toolName}`}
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

  const encodedText = encodeURIComponent(getShareMessage());
  const encodedUrl = encodeURIComponent(getShareUrl());
  const encodedTitle = encodeURIComponent(`${toolName} — Free Private Tool`);

  return (
    <div className={`inline-flex items-center ${compact ? 'gap-1.5' : 'gap-2'} ${className}`}>
      {slug && <PinToolButton slug={slug} toolName={toolName} variant="button" />}
      <div ref={containerRef} className="relative inline-block">
        <button
          type="button"
          onClick={handleShare}
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
          } rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all active:scale-95`}
          title="Share this tool with family or colleagues"
          aria-expanded={menuOpen}
        >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-emerald-700 font-bold">{compact ? 'Copied' : 'Link Copied!'}</span>
          </>
        ) : (
          <>
            <Share2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>{compact ? 'Share' : 'Share Tool'}</span>
          </>
        )}
      </button>

      {menuOpen && (
        <div
          className={`absolute right-0 ${
            dropUp ? 'bottom-full mb-2' : 'mt-2'
          } w-60 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50 text-left animate-fadeIn`}
        >
          <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Share with Family & Friends
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
              aria-label="Close share menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <a
            href={`https://wa.me/?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Send on WhatsApp</span>
          </a>

          <a
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-sky-800 hover:bg-sky-50 transition-colors"
          >
            <Send className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Share on Telegram</span>
          </a>

          <a
            href={`mailto:?subject=${encodedTitle}&body=${encodedText}`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Mail className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Send via Email</span>
          </a>

          <button
            type="button"
            onClick={async () => {
              await copyLink();
              setMenuOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
          >
            <Copy className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Copy Direct Link</span>
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
