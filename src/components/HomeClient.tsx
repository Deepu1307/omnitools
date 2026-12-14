'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ImageIcon,
  Scissors,
  FileText,
  Calendar,
  Video,
  Code2,
  Cloud,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Lock,
  QrCode,
  TrendingUp,
  Layers,
  Key,
  ShieldAlert,
  Scan,
  Crop,
  Share2,
  Type,
  Split,
  Scale,
  Activity,
  Flame,
  Receipt,
  BadgePercent,
  MessageSquare,
  FileImage,
  PenTool,
  Stamp,
  RotateCw,
  Star,
  Briefcase,
  Calculator,
  UserCheck,
  Minimize2,
  ScanText,
  CreditCard,
  Landmark,
  Eraser,
  Moon,
  Timer,
  Circle,
} from 'lucide-react';
import { TOOLS, PROFESSIONS, Profession } from '@/types/tools';
import { CATEGORY_NAV_ITEMS, LEGACY_CATEGORY_TO_HUB } from '@/lib/categoryNav';
import { FAVORITES_EVENT, readFavoriteIds, toggleFavoriteId, clearAllFavorites } from '@/lib/favorites';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';

const POPULAR_WORKFLOW_ITEMS = [
  { href: '/tools/age-calculator', label: 'Age & Countdown Calculator' },
  { href: '/tools/compress-image-to-kb', label: 'Compress Image to KB' },
  { href: '/tools/increase-image-size', label: 'Increase Image KB Size' },
  { href: '/tools/bulk-image-resizer', label: 'Bulk Image Resizer (ZIP)' },
  { href: '/tools/shipping-label-cropper', label: 'Flipkart / Meesho / Amazon Label Cropper' },
  { href: '/tools/text-to-handwriting', label: 'Text to Handwriting PDF' },
  { href: '/tools/protect-pdf', label: 'Protect PDF Password' },
  { href: '/tools/pos-receipt-maker', label: 'POS Thermal Receipt (58mm/80mm)' },
  { href: '/tools/organize-crop-pdf', label: 'Organize & Crop PDF' },
  { href: '/tools/gif-compressor-discord', label: 'Discord GIF & Sticker Maker' },
  { href: '/tools/audio-merger-studio', label: 'Merge & Boost Audio EQ' },
  { href: '/tools/signature-maker', label: 'Online Signature Maker' },
  { href: '/tools/loan-emi-calculator', label: 'Loan, EMI & Refinance' },
  { href: '/tools/passport-photo-maker', label: 'Passport Photo Maker (US / EU / IN)' },
  { href: '/tools/image-color-picker', label: 'Image Color Picker (HEX / CSS)' },
];

export default function HomeClient() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProfession, setSelectedProfession] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'categories' | 'professions'>('categories');
  const [shortcutKey, setShortcutKey] = useState<string>('⌘K');
  const [bookmarkedToolIds, setBookmarkedToolIds] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isApple = /(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent || navigator.platform);
    setShortcutKey(isApple ? '⌘K' : 'Ctrl K');
    const syncFavs = () => setBookmarkedToolIds(readFavoriteIds());
    syncFavs();
    window.addEventListener(FAVORITES_EVENT, syncFavs);

    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    const prof = params.get('profession');
    const cat = params.get('category');

    if (qParam) {
      setSearchQuery(qParam);
    }

    if (cat && LEGACY_CATEGORY_TO_HUB[cat]) {
      router.replace(LEGACY_CATEGORY_TO_HUB[cat]);
    } else if (prof && PROFESSIONS.some((p) => p.id === prof)) {
      setViewMode('professions');
      setSelectedProfession(prof);
    } else if (cat === 'popular') {
      setViewMode('categories');
      setSelectedCategory('popular');
    }

    return () => window.removeEventListener(FAVORITES_EVENT, syncFavs);
  }, [router]);

  const toggleBookmark = (e: React.MouseEvent, toolId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const { nextIds } = toggleFavoriteId(toolId);
    setBookmarkedToolIds(nextIds);
  };

  const filteredTools = TOOLS.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.keywords.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (viewMode === 'professions') {
      if (selectedProfession === 'all') return true;
      return tool.professions?.includes(selectedProfession as Profession);
    }

    if (selectedCategory === 'popular') return tool.isPopular;
    return true;
  });

  const activeProfessionMeta = PROFESSIONS.find((p) => p.id === selectedProfession);
  const bookmarkedTools = TOOLS.filter((t) => bookmarkedToolIds.includes(t.id));

  const getToolIcon = (iconName: string) => {
    switch (iconName) {
      case 'ImageIcon': return <ImageIcon className="w-6 h-6 text-sky-500" />;
      case 'ScissorsIcon': return <Scissors className="w-6 h-6 text-rose-500" />;
      case 'FileTextIcon': return <FileText className="w-6 h-6 text-emerald-500" />;
      case 'CalendarIcon': return <Calendar className="w-6 h-6 text-amber-500" />;
      case 'VideoIcon': return <Video className="w-6 h-6 text-purple-500" />;
      case 'CodeIcon': return <Code2 className="w-6 h-6 text-indigo-500" />;
      case 'CloudIcon': return <Cloud className="w-6 h-6 text-cyan-500" />;
      case 'QrCodeIcon': return <QrCode className="w-6 h-6 text-indigo-600" />;
      case 'TrendingUpIcon': return <TrendingUp className="w-6 h-6 text-emerald-600" />;
      case 'LayersIcon': return <Layers className="w-6 h-6 text-teal-600" />;
      case 'ShieldAlertIcon': return <ShieldAlert className="w-6 h-6 text-rose-600" />;
      case 'KeyIcon': return <Key className="w-6 h-6 text-amber-600" />;
      case 'ScanIcon': return <Scan className="w-6 h-6 text-emerald-600" />;
      case 'CropIcon': return <Crop className="w-6 h-6 text-sky-600" />;
      case 'Share2Icon': return <Share2 className="w-6 h-6 text-rose-600" />;
      case 'TypeIcon': return <Type className="w-6 h-6 text-indigo-600" />;
      case 'SplitIcon': return <Split className="w-6 h-6 text-purple-600" />;
      case 'ScaleIcon': return <Scale className="w-6 h-6 text-emerald-600" />;
      case 'ActivityIcon': return <Activity className="w-6 h-6 text-emerald-600" />;
      case 'FlameIcon': return <Flame className="w-6 h-6 text-amber-600" />;
      case 'ReceiptIcon': return <Receipt className="w-6 h-6 text-indigo-600" />;
      case 'BadgePercentIcon': return <BadgePercent className="w-6 h-6 text-emerald-600" />;
      case 'MessageSquareIcon': return <MessageSquare className="w-6 h-6 text-emerald-600" />;
      case 'FileImageIcon': return <FileImage className="w-6 h-6 text-indigo-600" />;
      case 'PenToolIcon': return <PenTool className="w-6 h-6 text-indigo-600" />;
      case 'StampIcon': return <Stamp className="w-6 h-6 text-amber-600" />;
      case 'RotateCwIcon': return <RotateCw className="w-6 h-6 text-sky-600" />;
      case 'Minimize2Icon': return <Minimize2 className="w-6 h-6 text-emerald-600" />;
      case 'ScanTextIcon': return <ScanText className="w-6 h-6 text-indigo-600" />;
      case 'CreditCardIcon': return <CreditCard className="w-6 h-6 text-emerald-600" />;
      case 'LandmarkIcon': return <Landmark className="w-6 h-6 text-emerald-600" />;
      case 'UserCheckIcon': return <UserCheck className="w-6 h-6 text-indigo-600" />;
      case 'LockIcon': return <Lock className="w-6 h-6 text-rose-600" />;
      case 'CalculatorIcon': return <Calculator className="w-6 h-6 text-emerald-600" />;
      case 'SparklesIcon': return <Sparkles className="w-6 h-6 text-indigo-600" />;
      case 'EraserIcon': return <Eraser className="w-6 h-6 text-rose-600" />;
      case 'MoonIcon': return <Moon className="w-6 h-6 text-indigo-600" />;
      case 'TimerIcon': return <Timer className="w-6 h-6 text-emerald-600" />;
      case 'CircleIcon': return <Circle className="w-6 h-6 text-sky-600" />;
      default: return <Sparkles className="w-6 h-6 text-indigo-500" />;
    }
  };

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto pt-4 sm:pt-6 pb-8 sm:pb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-5 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Zero Server Uploads • 100% Client-Side Privacy</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Essential Everyday Tools, <br />
          <span className="bg-gradient-to-r from-indigo-600 via-sky-600 to-indigo-600 bg-clip-text text-transparent">
            Built for Pure Speed &amp; Privacy
          </span>
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
          Free, private, in-browser utilities for photos, videos, PDFs, calculations, and developer workflows. No signup, no watermarks, no bandwidth caps.
        </p>

        {/* Search Bar with Enter-to-open, Clear, and Cmd+K hint */}
        <div className="mt-7 relative max-w-xl mx-auto">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim() && filteredTools.length > 0) {
                e.preventDefault();
                router.push(`/tools/${filteredTools[0].slug}`);
              } else if (e.key === 'Escape' && searchQuery) {
                setSearchQuery('');
              }
            }}
            placeholder="Search tools (e.g., qr code, split pdf, age, password)..."
            className="w-full pl-11 pr-28 py-3.5 text-sm sm:text-base rounded-2xl border border-slate-300 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all placeholder:text-slate-400"
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center gap-1.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 transition-colors"
              >
                Clear
              </button>
            )}
            <kbd className="hidden sm:inline-flex px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs font-mono text-slate-500 pointer-events-none">
              {shortcutKey}
            </kbd>
          </div>
        </div>

        {/* View Mode Switcher: Categories vs. Profession Suites */}
        <div id="tools" className="mt-7 mb-4 inline-flex flex-wrap justify-center max-w-full p-1 rounded-2xl bg-slate-100/90 border border-slate-200/90 shadow-2xs scroll-mt-24">
          <button
            onClick={() => {
              setViewMode('categories');
              const url = new URL(window.location.href);
              url.searchParams.delete('profession');
              window.history.pushState({}, '', url.toString());
            }}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              viewMode === 'categories'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">By Utility</span>
            <span className="hidden sm:inline">Browse by Utility</span>
          </button>
          <button
            onClick={() => {
              setViewMode('professions');
              const url = new URL(window.location.href);
              url.searchParams.delete('category');
              window.history.pushState({}, '', url.toString());
            }}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              viewMode === 'professions'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="sm:hidden">By Profession</span>
            <span className="hidden sm:inline">Browse by Profession Suite</span>
            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">
              NEW
            </span>
          </button>
        </div>

        {/* Filter Pills: Categories Mode — Unified Canonical Category Paths */}
        {viewMode === 'categories' && (
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            <button
              onClick={() => {
                setSelectedCategory('all');
                const url = new URL(window.location.href);
                url.searchParams.delete('category');
                window.history.pushState({}, '', url.toString());
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>All Tools</span>
            </button>
            <button
              onClick={() => {
                setSelectedCategory('popular');
                const url = new URL(window.location.href);
                url.searchParams.set('category', 'popular');
                window.history.pushState({}, '', url.toString());
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === 'popular'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Popular</span>
            </button>
            {CATEGORY_NAV_ITEMS.map((hubLink) => (
              <Link
                key={hubLink.href}
                href={hubLink.href}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 hover:bg-slate-50 transition-all"
              >
                {hubLink.icon}
                <span>{hubLink.label}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Filter Pills: Professions Mode */}
        {viewMode === 'professions' && (
          <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
            <button
              onClick={() => {
                setSelectedProfession('all');
                const url = new URL(window.location.href);
                url.searchParams.delete('profession');
                window.history.pushState({}, '', url.toString());
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedProfession === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>🌐</span>
              <span>All Professions</span>
            </button>
            {PROFESSIONS.map((prof) => (
              <button
                key={prof.id}
                onClick={() => {
                  setSelectedProfession(prof.id);
                  const url = new URL(window.location.href);
                  url.searchParams.set('profession', prof.id);
                  window.history.pushState({}, '', url.toString());
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  selectedProfession === prof.id
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{prof.emoji}</span>
                <span>{prof.shortLabel}</span>
              </button>
            ))}
          </div>
        )}

        {/* Active Profession Showcase Header Banner */}
        {viewMode === 'professions' && activeProfessionMeta && selectedProfession !== 'all' && (
          <div className="mt-8 mb-4 relative overflow-hidden rounded-3xl bg-slate-950 border border-slate-800 text-white shadow-2xl max-w-4xl mx-auto text-left group">
            <div className="absolute -top-24 -left-24 w-72 h-72 bg-indigo-600/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 p-6 sm:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-purple-600/30 border border-indigo-400/30 backdrop-blur-md flex items-center justify-center text-3xl sm:text-4xl shadow-xl">
                    {activeProfessionMeta.emoji}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                        {activeProfessionMeta.name}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                        <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>{activeProfessionMeta.tagline}</span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed max-w-2xl">
                      {activeProfessionMeta.description}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedProfession('all');
                    const url = new URL(window.location.href);
                    url.searchParams.delete('profession');
                    window.history.pushState({}, '', url.toString());
                  }}
                  className="self-start md:self-center shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 border border-slate-700 whitespace-nowrap"
                >
                  <span>All Professions</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top Monetization / Partner Banner */}
      <AdBanner slot="top-banner" />

      {/* Global High-Demand Quick Workflows Bar */}
      {searchQuery === '' && selectedCategory === 'all' && selectedProfession === 'all' && (
        <section className="mt-8 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-sky-50 border border-indigo-200/70 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                Top Private Workflows Worldwide
              </span>
              <span className="hidden sm:inline text-[11px] text-slate-500">
                Instant in-browser execution • Global currencies &amp; paper standards
              </span>
            </div>
            <Link
              href="/tools"
              className="text-xs font-bold text-indigo-700 hover:text-indigo-900 hover:underline"
            >
              Browse All {TOOLS.length} Tools →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_WORKFLOW_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 hover:border-indigo-300 hover:text-indigo-700 text-xs font-bold text-slate-700 shadow-2xs transition-colors"
              >
                <span>{item.label}</span>
                <ArrowRight className="w-3 h-3 text-slate-400" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Tools Grid */}
      <div className="mt-8">
        {/* Pinned Favorites Row */}
        {bookmarkedTools.length > 0 && searchQuery === '' && selectedCategory === 'all' && selectedProfession === 'all' && (
          <div className="mb-10 p-4 sm:p-5 rounded-2xl bg-amber-50/50 border border-amber-200/80 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                <h3 className="text-sm font-bold text-slate-800">My Pinned Quick-Access Tools</h3>
                <span className="text-xs font-medium text-slate-500">({bookmarkedTools.length})</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-slate-400 hidden sm:inline">Stored privately in your browser</span>
                <button
                  type="button"
                  onClick={() => {
                    clearAllFavorites();
                    setBookmarkedToolIds([]);
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-rose-600 transition-colors"
                >
                  Clear all
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
              {bookmarkedTools.map((tool) => (
                <Link
                  key={`pinned-${tool.id}`}
                  href={`/tools/${tool.slug}`}
                  className="flex items-center justify-between gap-2 p-3.5 bg-white rounded-xl border border-amber-200/60 shadow-2xs hover:shadow-sm hover:border-amber-300 transition-all group min-w-0"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 rounded-lg bg-amber-50 shrink-0">
                      {getToolIcon(tool.icon)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">
                        {tool.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 truncate">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <ShareToolButton variant="icon" toolName={tool.name} slug={tool.slug} />
                    <button
                      onClick={(e) => toggleBookmark(e, tool.id)}
                      className="text-amber-500 hover:text-slate-300 p-1 transition-colors"
                      title="Unpin tool"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                    </button>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            {viewMode === 'professions'
              ? (selectedProfession === 'all' ? 'All Professional Tool Suites' : `${activeProfessionMeta?.emoji} ${activeProfessionMeta?.name} Suite`)
              : (selectedCategory === 'popular' ? 'Popular Free Tools' : 'All Free Tools')}
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400">
              Showing {filteredTools.length} tool{filteredTools.length === 1 ? '' : 's'}
            </span>
            <Link
              href="/tools"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
            >
              Open Full Directory →
            </Link>
          </div>
        </div>

        {filteredTools.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500 text-sm">No tools found matching &quot;{searchQuery}&quot;</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedProfession('all');
                const url = new URL(window.location.href);
                url.searchParams.delete('category');
                url.searchParams.delete('profession');
                window.history.pushState({}, '', url.toString());
              }}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {filteredTools.map((tool) => (
              <Link
                key={tool.id}
                href={`/tools/${tool.slug}`}
                className="group relative flex flex-col justify-between p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all duration-200"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
                      {getToolIcon(tool.icon)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {tool.badge && (
                        <span className="text-[11px] font-semibold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700 transition-colors">
                          {tool.badge}
                        </span>
                      )}
                      <ShareToolButton variant="icon" toolName={tool.name} slug={tool.slug} />
                      <button
                        onClick={(e) => toggleBookmark(e, tool.id)}
                        title={bookmarkedToolIds.includes(tool.id) ? 'Remove from favorites' : 'Pin to favorites'}
                        className="p-1 rounded-lg hover:bg-slate-100 text-slate-300 hover:text-amber-500 transition-colors"
                      >
                        <Star className={`w-4 h-4 ${bookmarkedToolIds.includes(tool.id) ? 'text-amber-500 fill-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {tool.name}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600">
                  <span>Open Tool</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* SEO & Features Section */}
      <section className="mt-20 pt-12 border-t border-slate-200">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Why Millions Prefer Client-Side Browser Tools
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Traditional online converters upload your personal documents and media to third-party servers. LocalKit works completely differently.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Strict Client-Side Privacy</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Every operation runs locally using your computer&apos;s WebAssembly and JavaScript engine. Your photos, private documents, and passwords never leave your browser.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">Zero Server Wait Times</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Skip uploading 50MB files over slow connections. Processing happens instantly on your device, saving bandwidth and precious time.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-900">No Paywalls or Hidden Watermarks</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed">
              Export clean, high-resolution media and files without surprise subscriptions or ugly watermarks.
            </p>
          </div>
        </div>
      </section>

      {/* Feedback & Tool Request Strip */}
      <section className="mt-12 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-white to-sky-50 p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Built With User Input</span>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Missing a tool or spotted a bug?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Suggest a new browser utility, ask for extra export options, or report a bug directly to our team.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/feedback?type=new-tool"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            Request a Tool
          </Link>
          <Link
            href="/feedback?type=bug"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-colors"
          >
            Report Bug / Feedback
          </Link>
        </div>
      </section>

      {/* Mid-Page Monetization Banner */}
      <AdBanner slot="footer-banner" className="mt-14" />

      {/* Frequently Asked Questions */}
      <section className="mt-16 bg-white rounded-2xl border border-slate-200/80 p-8">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">Frequently Asked Questions</h2>
        <div className="space-y-6 text-sm text-slate-600">
          <div>
            <h4 className="font-semibold text-slate-800 text-base mb-1">Are my files, passwords, and photos safe?</h4>
            <p className="text-slate-500 leading-relaxed">
              Yes, 100%. Unlike most file conversion websites, our tools do not upload your media to any server or cloud database. All transformations are executed directly inside your web browser.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-semibold text-slate-800 text-base mb-1">How does LocalKit stay free?</h4>
            <p className="text-slate-500 leading-relaxed">
              We cover development and hosting costs through non-intrusive sponsorships and partner advertisements. We will never sell user data or add paywalls to core functionality.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-semibold text-slate-800 text-base mb-1">Can I use these tools offline?</h4>
            <p className="text-slate-500 leading-relaxed">
              Once a page is loaded, the tools continue running even if your internet connection disconnects, because all code executes locally on your device.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
