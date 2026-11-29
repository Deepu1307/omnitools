import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Video Clipper & Trimmer',
  description: 'Trim and cut MP4 and WebM videos without watermarks. Set exact start/end timestamps and export in seconds.',
  keywords: ["video cutter","trim video online","video clipper","cut mp4 free"],
  alternates: {
    canonical: 'https://localkit.online/tools/video-clipper',
  },
  openGraph: {
    title: 'Video Clipper & Trimmer | LocalKit.online',
    description: 'Trim and cut MP4 and WebM videos without watermarks. Set exact start/end timestamps and export in seconds.',
    url: 'https://localkit.online/tools/video-clipper',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Video Clipper & Trimmer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Video Clipper & Trimmer | LocalKit.online',
    description: 'Trim and cut MP4 and WebM videos without watermarks. Set exact start/end timestamps and export in seconds.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Video Clipper & Trimmer',
  url: 'https://localkit.online/tools/video-clipper',
  description: 'Trim and cut MP4 and WebM videos without watermarks. Set exact start/end timestamps and export in seconds.',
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
