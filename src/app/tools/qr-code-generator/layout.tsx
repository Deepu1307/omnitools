import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Custom QR Code Studio',
  description: 'Create high-resolution custom QR codes for websites, WiFi networks, vCards, and text. Download as PNG or SVG.',
  keywords: ["qr code generator","free qr code","wifi qr code","custom color qr code","svg qr code"],
  alternates: {
    canonical: 'https://localkit.online/tools/qr-code-generator',
  },
  openGraph: {
    title: 'Custom QR Code Studio | LocalKit.online',
    description: 'Create high-resolution custom QR codes for websites, WiFi networks, vCards, and text. Download as PNG or SVG.',
    url: 'https://localkit.online/tools/qr-code-generator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Custom QR Code Studio' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Custom QR Code Studio | LocalKit.online',
    description: 'Create high-resolution custom QR codes for websites, WiFi networks, vCards, and text. Download as PNG or SVG.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Custom QR Code Studio',
  url: 'https://localkit.online/tools/qr-code-generator',
  description: 'Create high-resolution custom QR codes for websites, WiFi networks, vCards, and text. Download as PNG or SVG.',
  applicationCategory: 'consumerApplication',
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
