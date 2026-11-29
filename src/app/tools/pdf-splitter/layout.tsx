import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PDF Splitter & Page Extractor',
  description: 'Extract specific pages or split PDF documents into smaller files directly on your device. Fast, safe, and private.',
  keywords: ["split pdf","extract pdf pages","separate pdf pages","cut pdf online"],
  alternates: {
    canonical: 'https://localkit.online/tools/pdf-splitter',
  },
  openGraph: {
    title: 'PDF Splitter & Page Extractor | LocalKit.online',
    description: 'Extract specific pages or split PDF documents into smaller files directly on your device. Fast, safe, and private.',
    url: 'https://localkit.online/tools/pdf-splitter',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PDF Splitter & Page Extractor' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDF Splitter & Page Extractor | LocalKit.online',
    description: 'Extract specific pages or split PDF documents into smaller files directly on your device. Fast, safe, and private.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'PDF Splitter & Page Extractor',
  url: 'https://localkit.online/tools/pdf-splitter',
  description: 'Extract specific pages or split PDF documents into smaller files directly on your device. Fast, safe, and private.',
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
