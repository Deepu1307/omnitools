'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import QRCode from 'qrcode';
import {
  MessageCircle,
  Send,
  Copy,
  Check,
  Mail,
  QrCode,
  Star,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  HeartHandshake,
  Share2,
  Bug,
  ArrowUp,
} from 'lucide-react';
import { TOOLS, Tool, CATEGORY_HUBS, PROFESSIONS } from '@/types/tools';
import { CATEGORY_NAV_ITEMS } from '@/lib/categoryNav';
import { FAVORITES_EVENT, readFavoriteIds, toggleFavoriteId } from '@/lib/favorites';
import ShareToolButton from './ShareToolButton';
import PinToolButton from './PinToolButton';
import BackToToolsLink from './BackToToolsLink';

function buildWarmShareCopy(tool: Tool): { heading: string; message: string } {
  const url = `https://localkit.online/tools/${tool.slug}`;
  switch (tool.slug) {
    case 'aadhaar-id-card-printer':
      return {
        heading: 'Save relatives a trip to the print shop',
        message: `Need to print Aadhaar front & back on A4 safely? Use this 100% private tool (zero uploads, works offline): ${url}`,
      };
    case 'passport-photo-maker':
      return {
        heading: 'Make instant passport/visa photo print sheets at home',
        message: `Create Passport/PAN/Visa photo sheets on A4 or 4×6 in seconds for free without uploading your photo: ${url}`,
      };
    case 'age-calculator':
      return {
        heading: 'Compare birthdays & track family milestones',
        message: `Check exact age down to seconds & save family birthday countdowns privately here: ${url}`,
      };
    case 'loan-emi-calculator':
    case 'gst-calculator':
    case 'sip-calculator':
    case 'income-tax-calculator':
    case 'fd-ppf-calculator':
      return {
        heading: 'Share clear INR money math with family or partners',
        message: `Check ${tool.name} free with no ads or signups on LocalKit: ${url}`,
      };
    default:
      return {
        heading: 'Found this helpful? Send it to family or colleagues',
        message: `Use ${tool.name} free in your browser — 100% private with zero server uploads: ${url}`,
      };
  }
}

export default function ToolEngagementBar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [showFloatingDock, setShowFloatingDock] = useState(false);

  const currentSlug = pathname?.startsWith('/tools/')
    ? pathname.replace('/tools/', '').split('/')[0]
    : '';

  const currentTool = useMemo(
    () => TOOLS.find((t) => t.slug === currentSlug),
    [currentSlug]
  );

  useEffect(() => {
    setMounted(true);
    setCanNativeShare(typeof navigator !== 'undefined' && Boolean(navigator.share));
    const syncFavs = () => setFavoriteIds(readFavoriteIds());
    syncFavs();
    window.addEventListener(FAVORITES_EVENT, syncFavs);

    const saveOrigin = (href: string, label: string) => {
      try {
        sessionStorage.setItem('localkit_back_origin', JSON.stringify({ href, label }));
        window.dispatchEvent(new Event('localkit-origin-updated'));
      } catch (_) {}
    };

    const syncListingOrigin = () => {
      if (typeof window === 'undefined') return;
      const path = window.location.pathname;
      if (path.startsWith('/category/')) {
        const slug = path.replace('/category/', '').split('/')[0];
        const navItem = CATEGORY_NAV_ITEMS.find((n) => n.slug === slug);
        const hub = CATEGORY_HUBS.find((h) => h.slug === slug);
        const label = navItem?.label || hub?.title || 'Category';
        saveOrigin(`/category/${slug}`, `Back to ${label}`);
        return;
      }
      if (path === '/tools') {
        saveOrigin('/tools', 'Back to All Tools');
        return;
      }
      if (path === '/') {
        const params = new URLSearchParams(window.location.search);
        const profId = params.get('profession');
        const catId = params.get('category');
        if (profId) {
          const prof = PROFESSIONS.find((p) => p.id === profId);
          saveOrigin(`/?profession=${profId}`, `Back to ${prof?.shortLabel || 'Profession Suite'}`);
        } else if (catId === 'popular') {
          saveOrigin('/?category=popular', 'Back to Popular Tools');
        } else {
          saveOrigin('/tools', 'Back to All Tools');
        }
      }
    };

    syncListingOrigin();

    // Capture pushState filter changes on '/' right when user clicks into any tool
    const onCaptureClick = (ev: MouseEvent) => {
      const target = (ev.target as HTMLElement | null)?.closest('a');
      const href = target?.getAttribute('href') || '';
      if (href.startsWith('/tools/')) {
        syncListingOrigin();
      }
    };
    document.addEventListener('click', onCaptureClick, true);
    window.addEventListener('popstate', syncListingOrigin);

    if (currentSlug) {
      try {
        const recRaw = localStorage.getItem('localkit_recent_tools');
        const prev: string[] = recRaw ? JSON.parse(recRaw) : [];
        const updated = [currentSlug, ...prev.filter((s) => s !== currentSlug)].slice(0, 7);
        localStorage.setItem('localkit_recent_tools', JSON.stringify(updated));
        setRecentSlugs(updated.filter((s) => s !== currentSlug));
      } catch (_) {}
    }

    return () => {
      document.removeEventListener('click', onCaptureClick, true);
      window.removeEventListener('popstate', syncListingOrigin);
      window.removeEventListener(FAVORITES_EVENT, syncFavs);
    };
  }, [currentSlug, pathname]);

  useEffect(() => {
    if (!currentTool || currentSlug === 'whiteboard') {
      setShowFloatingDock(false);
      return;
    }
    const handleScroll = () => {
      const footer = document.querySelector('footer');
      const footerVisible = footer
        ? footer.getBoundingClientRect().top < window.innerHeight - 24
        : false;
      setShowFloatingDock(window.scrollY > 200 && !footerVisible);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentTool, currentSlug]);

  useEffect(() => {
    if (!showQr || !currentTool) return;
    const shareUrl = `https://localkit.online/tools/${currentTool.slug}`;
    QRCode.toDataURL(shareUrl, { width: 220, margin: 1 })
      .then((data) => setQrDataUrl(data))
      .catch(() => {});
  }, [showQr, currentTool]);

  if (!currentTool) return null;

  const isPinned = favoriteIds.includes(currentTool.id);
  const shareUrl =
    mounted && typeof window !== 'undefined'
      ? `${window.location.origin}/tools/${currentTool.slug}`
      : `https://localkit.online/tools/${currentTool.slug}`;
  const { heading, message } = buildWarmShareCopy(currentTool);
  const encodedText = encodeURIComponent(message);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedSubject = encodeURIComponent(`${currentTool.name} — Free Private Tool`);

  const togglePin = () => {
    const { nextIds } = toggleFavoriteId(currentTool.id);
    setFavoriteIds(nextIds);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (_) {}
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: `${currentTool.name} | LocalKit.online`,
        text: message,
        url: shareUrl,
      });
    } catch (_) {}
  };

  // Match related tools cleanly by same category or shared profession
  const relatedTools = TOOLS.filter((t) => {
    if (t.slug === currentTool.slug) return false;
    if (t.category === currentTool.category) return true;
    return t.professions?.some((p) => currentTool.professions?.includes(p));
  }).slice(0, 4);

  const recentTools = recentSlugs
    .map((slug) => TOOLS.find((t) => t.slug === slug))
    .filter((t): t is Tool => Boolean(t))
    .slice(0, 5);

  const primaryHub =
    CATEGORY_HUBS.find((h) => h.slug !== 'daily-essentials' && h.slug !== 'india-tools' && h.filter(currentTool)) ||
    CATEGORY_HUBS.find((h) => h.filter(currentTool));
  const primaryHubNav = CATEGORY_NAV_ITEMS.find((n) => n.slug === primaryHub?.slug);

  const hubPool = primaryHub ? TOOLS.filter(primaryHub.filter) : TOOLS;
  const idxInPool = hubPool.findIndex((t) => t.slug === currentTool.slug);
  const prevTool = idxInPool >= 0 && hubPool.length > 1 ? hubPool[(idxInPool - 1 + hubPool.length) % hubPool.length] : null;
  const nextTool = idxInPool >= 0 && hubPool.length > 1 ? hubPool[(idxInPool + 1) % hubPool.length] : null;

  return (
    <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 mb-4 space-y-6 print:hidden">
      {/* Breadcrumb + Previous / Next Tool Quick Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-indigo-600 font-semibold transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <Link href="/tools" className="hover:text-indigo-600 font-semibold transition-colors">
            All Tools
          </Link>
          {primaryHub && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <Link href={`/category/${primaryHub.slug}`} className="hover:text-indigo-600 font-semibold transition-colors">
                {primaryHubNav?.label || primaryHub.title}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span className="font-bold text-slate-800 truncate">{currentTool.name}</span>
        </nav>

        {(prevTool || nextTool) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            {prevTool ? (
              <Link
                href={`/tools/${prevTool.slug}`}
                className="group p-3 rounded-xl border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center gap-3 min-w-0"
              >
                <ArrowLeft className="w-4 h-4 text-indigo-600 shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Previous in {primaryHubNav?.label || 'Tools'}
                  </span>
                  <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-700 truncate block">
                    {prevTool.name}
                  </span>
                </div>
              </Link>
            ) : <div />}

            {nextTool && (
              <Link
                href={`/tools/${nextTool.slug}`}
                className="group p-3 rounded-xl border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-center justify-end gap-3 text-right min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Next in {primaryHubNav?.label || 'Tools'}
                  </span>
                  <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-700 truncate block">
                    {nextTool.name}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Share With Family & Relatives Card */}
      <div className="bg-gradient-to-br from-indigo-50/90 via-white to-emerald-50/60 border border-indigo-200/80 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>Share Free Tool • Zero Signups or Uploads</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">{heading}</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Send <strong>{currentTool.name}</strong> directly to family, students, or coworkers — everything runs safely inside their own browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share on WhatsApp</span>
            </a>

            <a
              href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(currentTool.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Telegram</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>

            <a
              href={`mailto:?subject=${encodedSubject}&body=${encodedText}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Email</span>
            </a>

            {mounted && canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                showQr
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
              }`}
              title="Let someone scan to open this tool on their phone"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Code</span>
            </button>

            <button
              type="button"
              onClick={togglePin}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                isPinned
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-white hover:bg-amber-50 border-slate-300 text-slate-700'
              }`}
              title="Pin tool to your homepage favorites"
            >
              <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500 text-amber-500' : 'text-amber-500'}`} />
              <span>{isPinned ? 'Pinned' : 'Save'}</span>
            </button>

            <Link
              href={`/feedback?tool=${currentTool.slug}&type=bug`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-slate-700 hover:text-rose-700 text-xs font-bold transition-colors"
              title="Report a bug or suggest a feature for this tool"
            >
              <Bug className="w-3.5 h-3.5 text-rose-500" />
              <span>Report Bug / Feedback</span>
            </Link>
          </div>
        </div>

        {showQr && qrDataUrl && (
          <div className="mt-4 pt-4 border-t border-indigo-200/60 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={qrDataUrl}
              alt={`QR Code for ${currentTool.name}`}
              className="w-32 h-32 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
            />
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold text-slate-900">Scan to Open on Another Phone</p>
              <p className="text-xs text-slate-600 mt-1 max-w-md">
                Point any phone camera at this QR code to open <strong>{currentTool.name}</strong> instantly — ideal when helping family members or customers next to you.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Recently Used Jump-Back Strip */}
      {mounted && recentTools.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Your Recent Tools:</span>
            </span>
            {recentTools.map((rt) => (
              <Link
                key={rt.slug}
                href={`/tools/${rt.slug}`}
                className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-semibold text-slate-700 hover:text-indigo-700 transition-colors"
              >
                {rt.name}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setRecentSlugs([]);
              try {
                localStorage.removeItem('localkit_recent_tools');
              } catch {}
            }}
            className="text-[11px] font-bold text-slate-400 hover:text-rose-600 transition-colors shrink-0"
          >
            Clear recent
          </button>
        </div>
      )}

      {/* Related Tools Internal Link Grid */}
      {relatedTools.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-slate-900">Helpful Related Tools to Try Next</h3>
            <Link href="/tools" className="text-xs font-bold text-indigo-600 hover:underline">
              Browse all {TOOLS.length} tools →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {relatedTools.map((rt) => (
              <Link
                key={rt.id}
                href={`/tools/${rt.slug}`}
                className="group p-4 bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {rt.badge || rt.category}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <ShareToolButton variant="icon" toolName={rt.name} slug={rt.slug} />
                      <PinToolButton slug={rt.slug} toolName={rt.name} variant="icon" />
                    </div>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 mt-1 line-clamp-1">
                    {rt.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{rt.description}</p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600">
                  <span>Open Tool</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Scroll-triggered Floating Bottom Dock (Option A) */}
      {showFloatingDock && (
        <div
          role="region"
          aria-label="Quick tool actions"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-40 print:hidden max-w-[calc(100vw-1rem)] animate-fadeIn"
        >
          <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md px-2 py-1.5 shadow-xl shadow-slate-900/15">
            <BackToToolsLink compact className="mb-0 shrink-0" />
            <div className="h-5 w-px bg-slate-200 shrink-0" />
            <ShareToolButton toolName={currentTool.name} slug={currentTool.slug} dropUp compact />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Scroll back to top"
              title="Back to top"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shrink-0"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Top</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
