'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';
import { TOOLS } from '@/types/tools';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEYS = {
  NEVER_ASK: 'localkit_pwa_never_ask',
  DISMISSED_UNTIL: 'localkit_pwa_dismissed_until',
  DISMISS_COUNT: 'localkit_pwa_dismiss_count',
  INSTALLED: 'localkit_pwa_installed',
  PAGE_VIEWS: 'localkit_pwa_session_views',
  LEGACY_IOS_DISMISSED: 'omnitools_ios_pwa_dismissed',
} as const;

const SNOOZE_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
const FIRST_VISIT_DELAY_MS = 45_000;
const ENGAGED_VISIT_DELAY_MS = 8_000;

function isPromptSuppressed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    if (localStorage.getItem(STORAGE_KEYS.NEVER_ASK) === '1') return true;
    if (localStorage.getItem(STORAGE_KEYS.INSTALLED) === '1') return true;
    if (sessionStorage.getItem(STORAGE_KEYS.LEGACY_IOS_DISMISSED) === '1') return true;
    const untilRaw = localStorage.getItem(STORAGE_KEYS.DISMISSED_UNTIL);
    if (untilRaw) {
      const until = Number(untilRaw);
      if (Number.isFinite(until) && Date.now() < until) return true;
    }
  } catch (_) {}
  return false;
}

function recordDismissal(mode: 'snooze' | 'never') {
  try {
    if (mode === 'never') {
      localStorage.setItem(STORAGE_KEYS.NEVER_ASK, '1');
      return;
    }
    const prevCount = Number(localStorage.getItem(STORAGE_KEYS.DISMISS_COUNT) || '0');
    const nextCount = Number.isFinite(prevCount) ? prevCount + 1 : 1;
    localStorage.setItem(STORAGE_KEYS.DISMISS_COUNT, String(nextCount));
    // Auto-silence permanently after 2 dismissals so users are never nagged repeatedly.
    if (nextCount >= 2) {
      localStorage.setItem(STORAGE_KEYS.NEVER_ASK, '1');
    } else {
      localStorage.setItem(STORAGE_KEYS.DISMISSED_UNTIL, String(Date.now() + SNOOZE_DAYS_MS));
    }
  } catch (_) {}
}

export default function PWAProvider() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [engagementReady, setEngagementReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  const handleDismiss = useCallback((mode: 'snooze' | 'never') => {
    recordDismissal(mode);
    setDismissed(true);
    setIsInstallable(false);
    setShowIosPrompt(false);
  }, []);

  // Track session page views so repeat/engaged navigations surface gently without ambushing landing users
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPromptSuppressed()) {
      setDismissed(true);
      return;
    }
    setDismissed(false);
    let views = 1;
    try {
      const prev = Number(sessionStorage.getItem(STORAGE_KEYS.PAGE_VIEWS) || '0');
      views = Number.isFinite(prev) ? prev + 1 : 1;
      sessionStorage.setItem(STORAGE_KEYS.PAGE_VIEWS, String(views));
    } catch (_) {}

    const delay = views >= 3 ? ENGAGED_VISIT_DELAY_MS : FIRST_VISIT_DELAY_MS;
    const timer = window.setTimeout(() => {
      if (!isPromptSuppressed()) {
        setEngagementReady(true);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    // 1. Register Service Worker
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => {
            console.log('LocalKit ServiceWorker registered with scope:', reg.scope);
          })
          .catch((err) => {
            console.error('LocalKit ServiceWorker registration failed:', err);
          });
      });
    }

    if (typeof window === 'undefined') return;

    // 2. Check if already installed or dismissed
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone || isPromptSuppressed()) {
      setIsInstalled(true);
      if (isStandalone) {
        try {
          localStorage.setItem(STORAGE_KEYS.INSTALLED, '1');
        } catch (_) {}
      }
      return;
    }

    // Check iOS Safari
    const isIos =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as Window & { MSStream?: unknown }).MSStream;
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    if (isIos && isSafari) {
      setShowIosPrompt(true);
    }

    // 3. Listen for Android / Chrome / Edge install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      if (isPromptSuppressed()) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      try {
        localStorage.setItem(STORAGE_KEYS.INSTALLED, '1');
      } catch (_) {}
      setIsInstalled(true);
      setIsInstallable(false);
      setShowIosPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      try {
        localStorage.setItem(STORAGE_KEYS.INSTALLED, '1');
      } catch (_) {}
      setIsInstalled(true);
    } else {
      recordDismissal('snooze');
    }
    setDismissed(true);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  if (isInstalled || dismissed || !engagementReady) return null;

  const isToolPage = pathname?.startsWith('/tools/');
  const positionClass = isToolPage
    ? 'bottom-20 sm:bottom-5'
    : 'bottom-4 sm:bottom-5';

  return (
    <>
      {/* Chrome / Android / Desktop Install Banner Floating Notification */}
      {isInstallable && (
        <div
          role="dialog"
          aria-label="Install LocalKit App"
          className={`fixed ${positionClass} inset-x-3 sm:inset-x-auto sm:right-5 z-50 sm:max-w-sm sm:w-full bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-700/80 animate-fade-in`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center shrink-0 shadow-md">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white leading-none">
                  Install LocalKit App
                </h4>
                <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                  Use {TOOLS.length}+ tools offline directly from your home screen or desktop.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDismiss('snooze')}
              aria-label="Dismiss install banner"
              className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-xs text-white shadow-md shadow-indigo-600/30 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
            <button
              type="button"
              onClick={() => handleDismiss('snooze')}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-colors"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => handleDismiss('never')}
              className="py-2 px-2.5 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Don't ask again"
            >
              Never
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari 'Add to Home Screen' Helper Modal */}
      {showIosPrompt && (
        <div
          role="dialog"
          aria-label="Install LocalKit on iOS"
          className={`fixed ${positionClass} inset-x-4 sm:max-w-md sm:mx-auto z-50 bg-white border border-slate-200 rounded-2xl p-4 shadow-2xl text-slate-900 animate-fadeIn`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Install LocalKit on iOS</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Add to your Home Screen for instant offline access</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDismiss('snooze')}
              aria-label="Dismiss iOS install guide"
              className="p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-xs text-slate-700 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-bold text-indigo-600">1.</span>
              <span>Tap the <strong className="inline-flex items-center gap-0.5 text-indigo-600">Share button <Share2 className="w-3 h-3 inline" /></strong> in Safari</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-indigo-600">2.</span>
              <span>Scroll down and select <strong className="inline-flex items-center gap-0.5 text-indigo-600">Add to Home Screen <PlusSquare className="w-3 h-3 inline" /></strong></span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleDismiss('snooze')}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => handleDismiss('never')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              Don&apos;t ask again
            </button>
          </div>
        </div>
      )}
    </>
  );
}
