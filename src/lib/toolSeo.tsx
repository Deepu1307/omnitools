import type { Metadata } from 'next';
import React from 'react';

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
  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: config.title,
    url,
    description: config.description,
    applicationCategory: config.applicationCategory || 'UtilitiesApplication',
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

  const faqJsonLd =
    config.faqs && config.faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: config.faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      {children}
    </>
  );
}
