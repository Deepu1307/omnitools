import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Stock Average Down & Position Calculator',
  description: 'Calculate your new weighted average share price when buying stock dips and crypto pullbacks with exact breakeven target.',
  keywords: ["stock average calculator","average down calculator","crypto average price","share price average"],
  alternates: {
    canonical: 'https://localkit.online/tools/stock-average-down-calculator',
  },
  openGraph: {
    title: 'Stock Average Down & Position Calculator | LocalKit.online',
    description: 'Calculate your new weighted average share price when buying stock dips and crypto pullbacks with exact breakeven target.',
    url: 'https://localkit.online/tools/stock-average-down-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Stock Average Down & Position Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Stock Average Down & Position Calculator | LocalKit.online',
    description: 'Calculate your new weighted average share price when buying stock dips and crypto pullbacks with exact breakeven target.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Stock Average Down & Position Calculator',
  url: 'https://localkit.online/tools/stock-average-down-calculator',
  description: 'Calculate your new weighted average share price when buying stock dips and crypto pullbacks with exact breakeven target.',
  applicationCategory: 'calculatorApplication',
  operatingSystem: 'All',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  browserRequirements: 'Requires modern JavaScript-enabled browser',
  publisher: {
    '@type': 'Organization',
    name: 'LocalKit',
    url: 'https://localkit.online',
  },
};

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
