import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Rotate PDF Pages',
  description: 'Permanently rotate PDF pages 90°, 180°, or 270° clockwise. Rotate individual pages or all pages at once with zero uploads.',
  keywords: ["rotate pdf","turn pdf pages","rotate pdf 90 degrees","rotate pdf online free"],
  alternates: {
    canonical: 'https://localkit.online/tools/rotate-pdf',
  },
  openGraph: {
    title: 'Rotate PDF Pages | LocalKit.online',
    description: 'Permanently rotate PDF pages 90°, 180°, or 270° clockwise. Rotate individual pages or all pages at once with zero uploads.',
    url: 'https://localkit.online/tools/rotate-pdf',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Rotate PDF Pages' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rotate PDF Pages | LocalKit.online',
    description: 'Permanently rotate PDF pages 90°, 180°, or 270° clockwise. Rotate individual pages or all pages at once with zero uploads.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Rotate PDF Pages',
  url: 'https://localkit.online/tools/rotate-pdf',
  description: 'Permanently rotate PDF pages 90°, 180°, or 270° clockwise. Rotate individual pages or all pages at once with zero uploads.',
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
