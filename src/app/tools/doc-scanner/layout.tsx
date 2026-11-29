import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Document Scanner & PDF Enhancer',
  description: 'Turn photos of paper receipts, IDs, and notes into clean, high-contrast black-and-white scanned documents and downloadable PDFs.',
  keywords: ["online doc scanner","scan document to pdf","free document scanner","receipt scanner online"],
  alternates: {
    canonical: 'https://localkit.online/tools/doc-scanner',
  },
  openGraph: {
    title: 'Document Scanner & PDF Enhancer | LocalKit.online',
    description: 'Turn photos of paper receipts, IDs, and notes into clean, high-contrast black-and-white scanned documents and downloadable PDFs.',
    url: 'https://localkit.online/tools/doc-scanner',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Document Scanner & PDF Enhancer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Document Scanner & PDF Enhancer | LocalKit.online',
    description: 'Turn photos of paper receipts, IDs, and notes into clean, high-contrast black-and-white scanned documents and downloadable PDFs.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Document Scanner & PDF Enhancer',
  url: 'https://localkit.online/tools/doc-scanner',
  description: 'Turn photos of paper receipts, IDs, and notes into clean, high-contrast black-and-white scanned documents and downloadable PDFs.',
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
