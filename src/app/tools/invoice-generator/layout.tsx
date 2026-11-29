import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Instant Professional Invoice Maker',
  description: 'Create, customize, and download professional client invoices and receipts with auto-calculated taxes, discounts, and print-ready PDF export.',
  keywords: ["invoice generator free","create invoice pdf","receipt maker online","freelance invoice template","bill generator"],
  alternates: {
    canonical: 'https://localkit.online/tools/invoice-generator',
  },
  openGraph: {
    title: 'Instant Professional Invoice Maker | LocalKit.online',
    description: 'Create, customize, and download professional client invoices and receipts with auto-calculated taxes, discounts, and print-ready PDF export.',
    url: 'https://localkit.online/tools/invoice-generator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Instant Professional Invoice Maker' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Instant Professional Invoice Maker | LocalKit.online',
    description: 'Create, customize, and download professional client invoices and receipts with auto-calculated taxes, discounts, and print-ready PDF export.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Instant Professional Invoice Maker',
  url: 'https://localkit.online/tools/invoice-generator',
  description: 'Create, customize, and download professional client invoices and receipts with auto-calculated taxes, discounts, and print-ready PDF export.',
  applicationCategory: 'businessApplication',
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
