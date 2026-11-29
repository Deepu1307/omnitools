import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Text & Document Diff Checker',
  description: 'Compare two text drafts, contracts, or code snippets side-by-side. Highlights exact additions, deletions, and modifications.',
  keywords: ["diff checker","compare text","text difference finder","document comparison online"],
  alternates: {
    canonical: 'https://localkit.online/tools/diff-checker',
  },
  openGraph: {
    title: 'Text & Document Diff Checker | LocalKit.online',
    description: 'Compare two text drafts, contracts, or code snippets side-by-side. Highlights exact additions, deletions, and modifications.',
    url: 'https://localkit.online/tools/diff-checker',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Text & Document Diff Checker' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Text & Document Diff Checker | LocalKit.online',
    description: 'Compare two text drafts, contracts, or code snippets side-by-side. Highlights exact additions, deletions, and modifications.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Text & Document Diff Checker',
  url: 'https://localkit.online/tools/diff-checker',
  description: 'Compare two text drafts, contracts, or code snippets side-by-side. Highlights exact additions, deletions, and modifications.',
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
