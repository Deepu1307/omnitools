import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Smart Word Counter & Text Formatter',
  description: 'Real-time word, character, and sentence counter with reading time estimate, text case converters, and social media character limits.',
  keywords: ["word counter","character count","case converter","title case online","twitter character counter"],
  alternates: {
    canonical: 'https://localkit.online/tools/word-counter',
  },
  openGraph: {
    title: 'Smart Word Counter & Text Formatter | LocalKit.online',
    description: 'Real-time word, character, and sentence counter with reading time estimate, text case converters, and social media character limits.',
    url: 'https://localkit.online/tools/word-counter',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Smart Word Counter & Text Formatter' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart Word Counter & Text Formatter | LocalKit.online',
    description: 'Real-time word, character, and sentence counter with reading time estimate, text case converters, and social media character limits.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Smart Word Counter & Text Formatter',
  url: 'https://localkit.online/tools/word-counter',
  description: 'Real-time word, character, and sentence counter with reading time estimate, text case converters, and social media character limits.',
  applicationCategory: 'textApplication',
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
