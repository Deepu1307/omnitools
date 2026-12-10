'use client';

import React, { useState } from 'react';
import { ExternalLink, HeartPulse } from 'lucide-react';

interface AdBannerProps {
  slot?: 'top-banner' | 'in-tool' | 'sidebar' | 'footer-banner' | 'bottom-content';
  className?: string;
}

export default function AdBanner({ slot = 'in-tool', className = '' }: AdBannerProps) {
  const [showDisclosure, setShowDisclosure] = useState(false);
  const isSidebar = slot === 'sidebar';

  return (
    <div className={`w-full my-6 ${className}`}>
      <div className="flex items-center justify-between text-xs text-slate-400 mb-1 px-1">
        <span className="uppercase tracking-wider font-semibold">Advertisement / Partner</span>
        <button
          type="button"
          onClick={() => setShowDisclosure((v) => !v)}
          className="hover:underline cursor-pointer text-slate-400"
        >
          Why this ad?
        </button>
      </div>

      {showDisclosure && (
        <div className="mb-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600 shadow-2xs">
          Featured partner placement supporting free, zero-upload browser utilities on LocalKit.online. No tracking cookies or personal data are shared.
        </div>
      )}

      {/* Partner Banner */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 text-white shadow-sm transition-all hover:border-indigo-500/50">
        <div
          className={`flex flex-col w-full ${
            isSidebar ? 'items-start' : 'sm:flex-row items-start sm:items-center'
          } justify-between gap-4`}
        >
          <div className="space-y-1.5 w-full min-w-0 flex-1">
            <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 max-w-full">
              <HeartPulse className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Trusted Health Partner • Thyrocare &amp; Dr. Lal</span>
            </div>
            <h4 className="font-semibold text-base sm:text-lg text-white leading-snug break-words">
              Maa Diagnostic Centre — Accurate Lab Tests &amp; Free Home Sample Collection
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed break-words">
              Authorized partner of Thyrocare, Dr. Lal PathLabs &amp; General Diagnostics in Nayatola, Jagdishpur (Bihar). Book Blood, Urine, Stool &amp; Full Body Health Packages from 7:00 AM daily with WhatsApp PDF reports.
            </p>
          </div>

          <a
            href="https://diagnostic.maagroup.shop/"
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow hover:bg-indigo-500 transition-colors shrink-0"
          >
            <span>Book Home Collection</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
