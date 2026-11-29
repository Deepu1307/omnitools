import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WhatsApp Direct Chat & QR Link Maker',
  description: 'Generate instant click-to-chat WhatsApp links and counter QR codes with pre-filled customer messages for local bookings and orders.',
  keywords: ["whatsapp link generator","wa me link maker","whatsapp qr code for business","whatsapp order link"],
  alternates: {
    canonical: 'https://localkit.online/tools/whatsapp-link-generator',
  },
  openGraph: {
    title: 'WhatsApp Direct Chat & QR Link Maker | LocalKit.online',
    description: 'Generate instant click-to-chat WhatsApp links and counter QR codes with pre-filled customer messages for local bookings and orders.',
    url: 'https://localkit.online/tools/whatsapp-link-generator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'WhatsApp Direct Chat & QR Link Maker' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WhatsApp Direct Chat & QR Link Maker | LocalKit.online',
    description: 'Generate instant click-to-chat WhatsApp links and counter QR codes with pre-filled customer messages for local bookings and orders.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'WhatsApp Direct Chat & QR Link Maker',
  url: 'https://localkit.online/tools/whatsapp-link-generator',
  description: 'Generate instant click-to-chat WhatsApp links and counter QR codes with pre-filled customer messages for local bookings and orders.',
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
