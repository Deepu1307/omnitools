'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ExternalLink, Code2 } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export type AdSlotName =
  | 'top-banner'
  | 'in-tool'
  | 'sidebar'
  | 'footer-banner'
  | 'bottom-content';

interface AdBannerProps {
  slot?: AdSlotName;
  adSlot?: string;
  className?: string;
}

const ADSENSE_CLIENT = 'ca-pub-7313942917718687';

function resolveAdSenseSlot(slot: AdSlotName, explicitAdSlot?: string): string {
  if (explicitAdSlot?.trim()) return explicitAdSlot.trim();
  const bySlot: Record<AdSlotName, string | undefined> = {
    'top-banner': process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP,
    'in-tool': process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_TOOL,
    sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR,
    'footer-banner': process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER,
    'bottom-content': process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM,
  };
  return (bySlot[slot] || process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT || '').trim();
}

export default function AdBanner({ slot = 'in-tool', adSlot, className = '' }: AdBannerProps) {
  const pathname = usePathname();
  const [showDisclosure, setShowDisclosure] = useState(false);
  const [adUnfilled, setAdUnfilled] = useState(false);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  const isSidebar = slot === 'sidebar';
  const isWhiteboard = pathname === '/tools/whiteboard';
  const resolvedSlot = resolveAdSenseSlot(slot, adSlot);
  const shouldRenderAdSense = Boolean(resolvedSlot) && !isWhiteboard && !adUnfilled;

  useEffect(() => {
    if (!shouldRenderAdSense || pushedRef.current || !insRef.current) return;
    if (insRef.current.getAttribute('data-adsbygoogle-status')) return;

    try {
      pushedRef.current = true;
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      setAdUnfilled(true);
      return;
    }

    const observer = new MutationObserver(() => {
      const adStatus = insRef.current?.getAttribute('data-ad-status');
      if (adStatus === 'unfilled') {
        setAdUnfilled(true);
      }
    });
    observer.observe(insRef.current, { attributes: true, attributeFilter: ['data-ad-status'] });

    const fallbackTimer = setTimeout(() => {
      const el = insRef.current;
      if (!el) return;
      const status = el.getAttribute('data-ad-status');
      const hasIframe = Boolean(el.querySelector('iframe'));
      if (status === 'unfilled' || (!hasIframe && el.clientHeight < 20)) {
        setAdUnfilled(true);
      }
    }, 3500);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, [shouldRenderAdSense]);

  return (
    <div className={`w-full my-6 print:hidden ${className}`}>
      <div className="flex items-center justify-between text-xs text-slate-400 mb-1 px-1">
        <span className="uppercase tracking-wider font-semibold">
          {shouldRenderAdSense ? 'Advertisement' : 'Advertisement / Partner'}
        </span>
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
          {shouldRenderAdSense
            ? 'Display advertising via Google AdSense helps keep all 60 tools free. Uploaded files stay 100% inside your browser and are never shared.'
            : 'Featured partner placement supporting free, zero-upload browser utilities on LocalKit.online. No tracking cookies or personal data are shared.'}
        </div>
      )}

      {shouldRenderAdSense ? (
        <div
          className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-2 sm:p-3 flex items-center justify-center ${
            isSidebar ? 'min-h-[250px]' : 'min-h-[96px] sm:min-h-[108px]'
          }`}
        >
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%' }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={resolvedSlot}
            data-ad-format={isSidebar ? 'rectangle' : 'auto'}
            data-full-width-responsive="true"
          />
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 text-white shadow-sm transition-all hover:border-indigo-500/50">
          <div
            className={`flex flex-col w-full ${
              isSidebar ? 'items-start' : 'sm:flex-row items-start sm:items-center'
            } justify-between gap-4`}
          >
            <div className="space-y-1.5 w-full min-w-0 flex-1">
              <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-medium bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 max-w-full">
                <Code2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>Trusted Engineering Partner • Global Remote</span>
              </div>
              <h4 className="font-semibold text-base sm:text-lg text-white leading-snug break-words">
                Maa Tech &amp; Digital Solutions — Custom Web Apps, AI Workflows &amp; SaaS
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed break-words">
                Full-stack Next.js &amp; TypeScript applications, Gemini AI integrations, cross-platform mobile apps, technical SEO, and 4K brand production built for startups and businesses worldwide.
              </p>
            </div>

            <a
              href="https://tech.maagroup.shop/"
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow hover:bg-indigo-500 transition-colors shrink-0"
            >
              <span>Explore Services</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
