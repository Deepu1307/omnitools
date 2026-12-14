import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CATEGORY_HUBS, TOOLS } from '@/types/tools';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import PinToolButton from '@/components/PinToolButton';
import CategorySwitcherPills from '@/components/CategorySwitcherPills';

export function generateStaticParams() {
  return CATEGORY_HUBS.map((hub) => ({ slug: hub.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const hub = CATEGORY_HUBS.find((h) => h.slug === params.slug);
  if (!hub) return { title: 'Category Not Found' };
  const url = `https://localkit.online/category/${hub.slug}`;
  return {
    title: hub.title,
    description: hub.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${hub.title} | LocalKit.online`,
      description: hub.description,
      url,
      siteName: 'LocalKit.online',
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: hub.title }],
    },
  };
}

export default function CategoryHubPage({ params }: { params: { slug: string } }) {
  const hub = CATEGORY_HUBS.find((h) => h.slug === params.slug);
  if (!hub) notFound();

  const matchingTools = TOOLS.filter(hub.filter);
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: hub.title,
    description: hub.description,
    url: `https://localkit.online/category/${hub.slug}`,
    numberOfItems: matchingTools.length,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: matchingTools.map((t, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: t.name,
        url: `https://localkit.online/tools/${t.slug}`,
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://localkit.online' },
      { '@type': 'ListItem', position: 2, name: 'All Tools', item: 'https://localkit.online/tools' },
      {
        '@type': 'ListItem',
        position: 3,
        name: hub.title,
        item: `https://localkit.online/category/${hub.slug}`,
      },
    ],
  };

  return (
    <div className="max-w-7xl 2xl:max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <CategorySwitcherPills activeSlug={hub.slug} />

      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>100% Client-Side • {matchingTools.length} Private Tools</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {hub.title}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          {hub.description}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
        {matchingTools.map((tool) => (
          <Link
            key={tool.id}
            href={`/tools/${tool.slug}`}
            className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                  {tool.badge || tool.category}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <ShareToolButton variant="icon" toolName={tool.name} slug={tool.slug} />
                  <PinToolButton slug={tool.slug} toolName={tool.name} variant="icon" />
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all ml-0.5" />
                </div>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                {tool.name}
              </h2>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-3">
                {tool.description}
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-600">Open Tool →</span>
          </Link>
        ))}
      </div>

      <AdBanner slot="bottom-content" className="mt-10" />
    </div>
  );
}
