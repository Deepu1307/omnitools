import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { CATEGORY_HUBS, TOOLS } from '@/types/tools';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import PinToolButton from '@/components/PinToolButton';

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
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-indigo-100/90 hover:bg-indigo-600 text-indigo-800 hover:text-white border border-indigo-300 hover:border-indigo-600 text-xs font-bold shadow-2xs transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-indigo-700 group-hover:text-white group-hover:-translate-x-0.5 transition-all" />
          <span>Back to All Tools</span>
        </Link>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_HUBS.map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                c.slug === hub.slug
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              {c.title}
            </Link>
          ))}
        </div>
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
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
