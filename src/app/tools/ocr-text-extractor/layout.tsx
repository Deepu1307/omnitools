import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'OCR Document & Image Text Scanner',
  description: 'Extract text from scanned contracts, screenshots, photos, and book pages using client-side AI OCR. Export to TXT or searchable PDF with zero server uploads.',
  keywords: ["ocr text extractor","image to text","extract text from photo","client-side ocr","scanned document to text","free ocr online"],
  alternates: {
    canonical: 'https://localkit.online/tools/ocr-text-extractor',
  },
  openGraph: {
    title: 'OCR Document & Image Text Scanner | LocalKit.online',
    description: 'Extract text from scanned contracts, screenshots, photos, and book pages using client-side AI OCR. Export to TXT or searchable PDF with zero server uploads.',
    url: 'https://localkit.online/tools/ocr-text-extractor',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'OCR Document & Image Text Scanner' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OCR Document & Image Text Scanner | LocalKit.online',
    description: 'Extract text from scanned contracts, screenshots, photos, and book pages using client-side AI OCR. Export to TXT or searchable PDF with zero server uploads.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'OCR Document & Image Text Scanner',
  url: 'https://localkit.online/tools/ocr-text-extractor',
  description: 'Extract text from scanned contracts, screenshots, photos, and book pages using client-side AI OCR. Export to TXT or searchable PDF with zero server uploads.',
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
