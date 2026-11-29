import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Watermark PDF Tool',
  description: 'Stamp custom text watermarks like CONFIDENTIAL, DRAFT, or your company name across PDF pages with custom opacity and angle.',
  keywords: ["watermark pdf","add watermark to pdf","stamp pdf confidential","protect pdf copyright"],
  alternates: {
    canonical: 'https://localkit.online/tools/watermark-pdf',
  },
  openGraph: {
    title: 'Watermark PDF Tool | LocalKit.online',
    description: 'Stamp custom text watermarks like CONFIDENTIAL, DRAFT, or your company name across PDF pages with custom opacity and angle.',
    url: 'https://localkit.online/tools/watermark-pdf',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Watermark PDF Tool' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Watermark PDF Tool | LocalKit.online',
    description: 'Stamp custom text watermarks like CONFIDENTIAL, DRAFT, or your company name across PDF pages with custom opacity and angle.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Watermark PDF Tool',
  url: 'https://localkit.online/tools/watermark-pdf',
  description: 'Stamp custom text watermarks like CONFIDENTIAL, DRAFT, or your company name across PDF pages with custom opacity and angle.',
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
