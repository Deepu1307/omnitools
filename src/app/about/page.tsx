import type { Metadata } from 'next';
import Link from 'next/link';
import { Zap, Sparkles, ArrowRight, Code2, Lock, Globe } from 'lucide-react';
import { CATEGORY_HUBS, TOOLS } from '@/types/tools';

export const metadata: Metadata = {
  title: 'About LocalKit.online — 100% Private Browser-Native Tools',
  description: `About LocalKit.online: ${TOOLS.length}+ client-side PDF, image, health, finance, cloud, audio, and developer utilities built for global speed and zero server uploads.`,
  alternates: {
    canonical: 'https://localkit.online/about',
  },
  openGraph: {
    title: 'About LocalKit.online — 100% Private Browser Tools',
    description: `${TOOLS.length}+ fast, client-side tools built with zero file uploads, no watermarks, and complete privacy.`,
    url: 'https://localkit.online/about',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'About LocalKit.online' }],
  },
};

export default function AboutPage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About LocalKit.online',
    url: 'https://localkit.online/about',
    mainEntity: {
      '@type': 'Organization',
      name: 'LocalKit.online',
      alternateName: 'LocalKit',
      url: 'https://localkit.online',
      founder: {
        '@type': 'Person',
        name: 'Deepu Kumar',
        url: 'https://deepukumar.netlify.app/',
      },
    },
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>About LocalKit.online • {TOOLS.length} Browser-Native Utilities</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Why LocalKit.online Exists
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Every day, people around the world upload confidential contracts, invoices, tax filings, resumes, and family photos to unfamiliar cloud servers just to split a PDF, crop a passport photo, or calculate loan amortization.{' '}
          <strong>LocalKit.online</strong> executes every file transformation, image edit, OCR scan, and financial formula strictly inside your own web browser—zero server uploads, zero queues, and zero account walls.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">Zero Cloud File Uploads</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            PDFs, IDs, client logos, and spreadsheets are processed locally via HTML5 Canvas, Web Crypto, PDF-lib, and PDF.js—your data never leaves device RAM.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">Mobile-First &amp; Offline PWA</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Engineered cleanly for phones, tablets, and desktops with live output previews, editable filenames, offline caching, and instant keyboard navigation (`⌘K` / `Ctrl+K`).
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">Built for Global Workflows</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Supports USD, EUR, GBP, CAD, AUD, JPY, AED, SAR, SGD, and INR across loan calculators, legal billable hours, US/UK/Schengen/India passport sizing, and global paper formats.
          </p>
        </div>
      </div>

      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Explore All Tool Suites</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CATEGORY_HUBS.map((hub) => (
            <Link
              key={hub.slug}
              href={`/category/${hub.slug}`}
              className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 bg-slate-50/70 hover:bg-indigo-50/40 transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">{hub.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{hub.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300">
            <Code2 className="w-4 h-4" />
            <span>Creator &amp; Maintainer</span>
          </div>
          <h2 className="text-lg font-extrabold">Built &amp; maintained by Deepu Kumar</h2>
          <p className="text-xs text-slate-300 max-w-xl">
            Supported by non-intrusive ads and community feedback so core utilities stay fast, watermark-free, and accessible globally.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/tools"
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
          >
            Browse All {TOOLS.length} Tools
          </Link>
          <Link
            href="/contact"
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
