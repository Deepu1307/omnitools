import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Whiteboard, Chalkboard & Diagram Studio',
  description: 'Free interactive diagramming whiteboard and classroom chalkboard with flowchart shapes, architecture icons, sticky notes, arrows, chalk brush, and crisp PNG, SVG & PDF export.',
  keywords: ["online whiteboard","online chalkboard","diagram tool free","flowchart maker","system design whiteboard","sketch canvas","export whiteboard to svg pdf"],
  alternates: {
    canonical: 'https://localkit.online/tools/whiteboard',
  },
  openGraph: {
    title: 'Whiteboard, Chalkboard & Diagram Studio | LocalKit.online',
    description: 'Create flowcharts, system architectures, classroom chalkboards, sticky notes & icons directly in your browser. Export crisp PNG, SVG & PDF.',
    url: 'https://localkit.online/tools/whiteboard',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Whiteboard, Chalkboard & Diagram Studio' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Whiteboard, Chalkboard & Diagram Studio | LocalKit.online',
    description: 'Free browser diagramming studio with shapes, icons, chalkboard mode, sticky notes, and SVG/PNG/PDF export.',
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
