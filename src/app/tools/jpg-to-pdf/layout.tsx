import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JPG to PDF Converter',
  description: 'Convert JPG, PNG, and WebP images into a clean, combined PDF document with custom margins, A4 sizing, and orientation.',
  keywords: ["jpg to pdf","image to pdf","convert photos to pdf","combine images into pdf"],
  alternates: {
    canonical: 'https://localkit.online/tools/jpg-to-pdf',
  },
  openGraph: {
    title: 'JPG to PDF Converter | LocalKit.online',
    description: 'Convert JPG, PNG, and WebP images into a clean, combined PDF document with custom margins, A4 sizing, and orientation.',
    url: 'https://localkit.online/tools/jpg-to-pdf',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'JPG to PDF Converter' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JPG to PDF Converter | LocalKit.online',
    description: 'Convert JPG, PNG, and WebP images into a clean, combined PDF document with custom margins, A4 sizing, and orientation.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'JPG to PDF Converter',
  url: 'https://localkit.online/tools/jpg-to-pdf',
  description: 'Convert JPG, PNG, and WebP images into a clean, combined PDF document with custom margins, A4 sizing, and orientation.',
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
