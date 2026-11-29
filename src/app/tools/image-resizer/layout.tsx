import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Image Resizer & Compressor',
  description: 'Resize, compress, and convert PNG, JPG, and WebP images instantly in your browser with zero quality loss and 100% privacy.',
  keywords: ["image resizer","compress image","convert webp to png","reduce photo size","client-side photo editor"],
  alternates: {
    canonical: 'https://localkit.online/tools/image-resizer',
  },
  openGraph: {
    title: 'Image Resizer & Compressor | LocalKit.online',
    description: 'Resize, compress, and convert PNG, JPG, and WebP images instantly in your browser with zero quality loss and 100% privacy.',
    url: 'https://localkit.online/tools/image-resizer',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Image Resizer & Compressor' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Image Resizer & Compressor | LocalKit.online',
    description: 'Resize, compress, and convert PNG, JPG, and WebP images instantly in your browser with zero quality loss and 100% privacy.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Image Resizer & Compressor',
  url: 'https://localkit.online/tools/image-resizer',
  description: 'Resize, compress, and convert PNG, JPG, and WebP images instantly in your browser with zero quality loss and 100% privacy.',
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
