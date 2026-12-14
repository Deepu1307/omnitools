import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { CATEGORY_HUBS, TOOLS } from '@/types/tools';
import { resolveToolGuide } from '@/lib/toolGuides';
import AdBanner from '@/components/AdBanner';

const WIDE_WORKSPACE_SLUGS = new Set([
  'invoice-generator',
  'pos-receipt-maker',
  'pathology-lab-report-generator',
  'whiteboard',
  'aadhaar-id-card-printer',
  'photo-collage-grid',
  'photo-effects-studio',
  'background-remover',
  'doc-scanner',
  'bulk-image-resizer',
  'shipping-label-cropper',
]);

export interface ToolFaqItem {
  q: string;
  a: string;
}

export interface ToolSeoConfig {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  applicationCategory?: string;
  priceCurrency?: 'INR' | 'USD';
  faqs?: ToolFaqItem[];
}

const SCHEMA_APP_CATEGORY_MAP: Record<string, string> = {
  UtilitiesApplication: 'UtilitiesApplication',
  BusinessApplication: 'BusinessApplication',
  FinanceApplication: 'FinanceApplication',
  MultimediaApplication: 'MultimediaApplication',
  DeveloperApplication: 'DeveloperApplication',
  SecurityApplication: 'SecurityApplication',
  HealthApplication: 'HealthApplication',
  pdfApplication: 'UtilitiesApplication',
  mediaApplication: 'MultimediaApplication',
  businessApplication: 'BusinessApplication',
  calculatorApplication: 'FinanceApplication',
  healthApplication: 'HealthApplication',
  securityApplication: 'SecurityApplication',
  developerApplication: 'DeveloperApplication',
};

function normalizeApplicationCategory(raw?: string): string {
  if (!raw) return 'UtilitiesApplication';
  return SCHEMA_APP_CATEGORY_MAP[raw] || 'UtilitiesApplication';
}

export function buildToolMetadata(cfg: ToolSeoConfig): Metadata {
  const url = `https://localkit.online/tools/${cfg.slug}`;
  return {
    title: cfg.title,
    description: cfg.description,
    keywords: cfg.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: `${cfg.title} | LocalKit.online`,
      description: cfg.description,
      url,
      siteName: 'LocalKit.online',
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: cfg.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cfg.title} | LocalKit.online`,
      description: cfg.description,
      images: ['/twitter-image.png'],
    },
  };
}

export function ToolSeoLayout({
  config,
  children,
}: {
  config: ToolSeoConfig;
  children: React.ReactNode;
}) {
  const url = `https://localkit.online/tools/${config.slug}`;
  const toolEntry = TOOLS.find((t) => t.slug === config.slug);
  const matchingHub = toolEntry
    ? CATEGORY_HUBS.find((hub) => hub.slug !== 'daily-essentials' && hub.filter(toolEntry)) ||
      CATEGORY_HUBS.find((hub) => hub.filter(toolEntry))
    : undefined;
  const { guide, relatedTools } = resolveToolGuide(toolEntry, config.title);

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: config.title,
    url,
    description: config.description,
    applicationCategory: normalizeApplicationCategory(config.applicationCategory),
    operatingSystem: 'All',
    featureList: guide.steps,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: config.priceCurrency || 'USD',
    },
    browserRequirements: 'Requires modern JavaScript-enabled browser',
    publisher: {
      '@type': 'Organization',
      name: 'LocalKit.online',
      url: 'https://localkit.online',
    },
  };

  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `How to Use ${toolEntry?.name || config.title}`,
    description: config.description,
    step: guide.steps.map((text, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: `Step ${idx + 1}`,
      text,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://localkit.online',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: matchingHub ? matchingHub.title : 'All Tools',
        item: matchingHub
          ? `https://localkit.online/category/${matchingHub.slug}`
          : 'https://localkit.online/tools',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: config.title,
        item: url,
      },
    ],
  };

  const effectiveFaqs: ToolFaqItem[] =
    config.faqs && config.faqs.length > 0
      ? config.faqs
      : [
          {
            q: `Is ${config.title} free and private to use?`,
            a: `Yes. ${config.title} runs 100% client-side inside your browser with zero account signups and zero server file uploads.`,
          },
          {
            q: `Does ${config.title} work on mobile phones as well as desktop?`,
            a: `Yes. Every LocalKit.online utility is mobile-first and responsive across smartphones, tablets, and desktop browsers, including offline PWA mode.`,
          },
        ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: effectiveFaqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {WIDE_WORKSPACE_SLUGS.has(config.slug) ? (
        children
      ) : (
        <div className="max-w-screen-2xl mx-auto xl:px-8 xl:grid xl:grid-cols-12 xl:gap-6 xl:items-start">
          <div className="xl:col-span-9 min-w-0 xl:[&>div]:px-0">{children}</div>
          <aside className="hidden xl:block xl:col-span-3 xl:sticky xl:top-24 xl:pt-8 space-y-5 print:hidden">
            <AdBanner slot="sidebar" />
            {relatedTools.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Quick Related Tools
                </span>
                <div className="space-y-1.5">
                  {relatedTools.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={`/tools/${rel.slug}`}
                      className="block px-3 py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-xs font-bold text-slate-700 hover:text-indigo-700 transition-colors"
                    >
                      {rel.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Crawlable Server-Rendered Tool Guide & Internal Cross-Links */}
      <section className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 print:hidden">
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="space-y-2">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              About {toolEntry?.name || config.title} &amp; How It Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{guide.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2.5">Step-by-Step Instructions</h3>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-600 list-decimal list-inside">
                {guide.steps.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Key Use Cases &amp; Precision Notes</h3>
              {guide.examples.map((ex, i) => (
                <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <h4 className="text-xs font-bold text-slate-900">{ex.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ex.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {(matchingHub || relatedTools.length > 0) && (
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px] mr-1">
                Related Utilities:
              </span>
              {matchingHub && (
                <Link
                  href={`/category/${matchingHub.slug}`}
                  className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 transition-colors"
                >
                  {matchingHub.title}
                </Link>
              )}
              {relatedTools.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/tools/${rel.slug}`}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                >
                  {rel.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
