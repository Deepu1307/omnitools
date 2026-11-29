import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PDF Target Size Compressor (100KB / 200KB)',
  description: 'Compress PDF documents to strict target file sizes (under 100KB, 200KB, or custom slider) for government job applications, exam portals (UPSC/SSC), and email attachments.',
  keywords: ["compress pdf to 100kb","pdf compressor for govt jobs","reduce pdf size online","compress pdf to 200kb","offline pdf compressor"],
  alternates: {
    canonical: 'https://localkit.online/tools/compress-pdf',
  },
  openGraph: {
    title: 'PDF Target Size Compressor (100KB / 200KB) | LocalKit.online',
    description: 'Compress PDF documents to strict target file sizes (under 100KB, 200KB, or custom slider) for government job applications, exam portals (UPSC/SSC), and email attachments.',
    url: 'https://localkit.online/tools/compress-pdf',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'PDF Target Size Compressor (100KB / 200KB)' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDF Target Size Compressor (100KB / 200KB) | LocalKit.online',
    description: 'Compress PDF documents to strict target file sizes (under 100KB, 200KB, or custom slider) for government job applications, exam portals (UPSC/SSC), and email attachments.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'PDF Target Size Compressor (100KB / 200KB)',
  url: 'https://localkit.online/tools/compress-pdf',
  description: 'Compress PDF documents to strict target file sizes (under 100KB, 200KB, or custom slider) for government job applications, exam portals (UPSC/SSC), and email attachments.',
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
