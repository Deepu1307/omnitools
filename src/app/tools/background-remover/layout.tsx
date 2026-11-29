import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Instant Background Remover',
  description: 'Remove background from photos and create transparent PNGs directly in your browser. No signup, no watermark.',
  keywords: ["remove background","transparent png","bg remover free","photo cutout"],
  alternates: {
    canonical: 'https://localkit.online/tools/background-remover',
  },
  openGraph: {
    title: 'Instant Background Remover | LocalKit.online',
    description: 'Remove background from photos and create transparent PNGs directly in your browser. No signup, no watermark.',
    url: 'https://localkit.online/tools/background-remover',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Instant Background Remover' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Instant Background Remover | LocalKit.online',
    description: 'Remove background from photos and create transparent PNGs directly in your browser. No signup, no watermark.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Instant Background Remover',
  url: 'https://localkit.online/tools/background-remover',
  description: 'Remove background from photos and create transparent PNGs directly in your browser. No signup, no watermark.',
  applicationCategory: 'mediaApplication',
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
