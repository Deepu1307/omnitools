import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PDF Merger & Combiner',
  description: 'Merge multiple PDF files into a single organized document in seconds. Reorder pages with zero uploads.',
  keywords: ["merge pdf","combine pdf files","join pdfs online","merge pdf free"],
  alternates: {
    canonical: 'https://localkit.online/tools/pdf-merger',
  },
  openGraph: {
    title: 'PDF Merger & Combiner | LocalKit.online',
    description: 'Merge multiple PDF files into a single organized document in seconds. Reorder pages with zero uploads.',
    url: 'https://localkit.online/tools/pdf-merger',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PDF Merger & Combiner' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDF Merger & Combiner | LocalKit.online',
    description: 'Merge multiple PDF files into a single organized document in seconds. Reorder pages with zero uploads.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'PDF Merger & Combiner',
  url: 'https://localkit.online/tools/pdf-merger',
  description: 'Merge multiple PDF files into a single organized document in seconds. Reorder pages with zero uploads.',
  applicationCategory: 'pdfApplication',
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
