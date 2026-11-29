import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Interactive Whiteboard & Sketch Canvas',
  description: 'Zero-latency interactive whiteboard with pen, highlighter, geometric shapes, grid patterns, and one-click vector PDF/PNG export. Perfect for classroom tutoring and system design.',
  keywords: ["online whiteboard","sketch canvas","free whiteboard for teaching","draw online free","export whiteboard to pdf"],
  alternates: {
    canonical: 'https://localkit.online/tools/whiteboard',
  },
  openGraph: {
    title: 'Interactive Whiteboard & Sketch Canvas | LocalKit.online',
    description: 'Zero-latency interactive whiteboard with pen, highlighter, geometric shapes, grid patterns, and one-click vector PDF/PNG export. Perfect for classroom tutoring and system design.',
    url: 'https://localkit.online/tools/whiteboard',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Interactive Whiteboard & Sketch Canvas' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Interactive Whiteboard & Sketch Canvas | LocalKit.online',
    description: 'Zero-latency interactive whiteboard with pen, highlighter, geometric shapes, grid patterns, and one-click vector PDF/PNG export. Perfect for classroom tutoring and system design.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Interactive Whiteboard & Sketch Canvas',
  url: 'https://localkit.online/tools/whiteboard',
  description: 'Zero-latency interactive whiteboard with pen, highlighter, geometric shapes, grid patterns, and one-click vector PDF/PNG export. Perfect for classroom tutoring and system design.',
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
