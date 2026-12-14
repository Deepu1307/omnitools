import React from 'react';
import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import { TOOLS } from '@/types/tools';
import AdBanner from '@/components/AdBanner';
import CategorySwitcherPills from '@/components/CategorySwitcherPills';
import AllToolsDirectoryClient from '@/components/AllToolsDirectoryClient';

export const metadata: Metadata = {
  title: `All ${TOOLS.length} Free Private Web Tools Directory`,
  description: `Browse all ${TOOLS.length} client-side PDF, finance, health, image, magic eraser, signature, audio, and developer tools running 100% locally in your browser.`,
  alternates: { canonical: 'https://localkit.online/tools' },
  openGraph: {
    title: `All ${TOOLS.length} Free Private Web Tools | LocalKit.online`,
    description:
      'Complete directory of private, zero-upload browser tools for PDFs, images, India taxes/calculators, and coding.',
    url: 'https://localkit.online/tools',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'All LocalKit Tools' }],
  },
};

export default function AllToolsDirectoryPage() {
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `All ${TOOLS.length} Free Private Web Tools`,
    description:
      'Complete directory of 100% client-side PDF, image, finance, and developer utilities.',
    url: 'https://localkit.online/tools',
    numberOfItems: TOOLS.length,
  };

  return (
    <div className="max-w-7xl 2xl:max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <CategorySwitcherPills activeSlug="all" />

      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>100% Client-Side • All {TOOLS.length} Private Tools</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          All Free Private Browser Tools
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          Browse all {TOOLS.length} local-first utilities in one clean directory, pin your daily favorites, or jump to any specialized category suite above.
        </p>
      </div>

      <AllToolsDirectoryClient />

      <AdBanner slot="bottom-content" className="mt-10" />
    </div>
  );
}
