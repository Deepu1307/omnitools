import type { Metadata } from 'next';
import React from 'react';
import { CATEGORY_HUBS, TOOLS } from '@/types/tools';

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

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: config.title,
    url,
    description: config.description,
    applicationCategory: normalizeApplicationCategory(config.applicationCategory),
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: config.priceCurrency || 'INR',
    },
    browserRequirements: 'Requires modern JavaScript-enabled browser',
    publisher: {
      '@type': 'Organization',
      name: 'LocalKit',
      url: 'https://localkit.online',
    },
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
            a: `Yes. Every LocalKit utility is mobile-first and responsive across smartphones, tablets, and desktop browsers, including offline PWA mode.`,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {children}
    </>
  );
}
