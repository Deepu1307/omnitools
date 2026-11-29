import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Private JWT Inspector & Decoder',
  description: 'Decode and inspect JSON Web Tokens locally. Check header, payload claims, expiration timers, and structure without sending tokens to any server.',
  keywords: ["jwt decoder","jwt debugger","decode token","jwt expiration check","private jwt viewer"],
  alternates: {
    canonical: 'https://localkit.online/tools/jwt-debugger',
  },
  openGraph: {
    title: 'Private JWT Inspector & Decoder | LocalKit.online',
    description: 'Decode and inspect JSON Web Tokens locally. Check header, payload claims, expiration timers, and structure without sending tokens to any server.',
    url: 'https://localkit.online/tools/jwt-debugger',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Private JWT Inspector & Decoder' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Private JWT Inspector & Decoder | LocalKit.online',
    description: 'Decode and inspect JSON Web Tokens locally. Check header, payload claims, expiration timers, and structure without sending tokens to any server.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Private JWT Inspector & Decoder',
  url: 'https://localkit.online/tools/jwt-debugger',
  description: 'Decode and inspect JSON Web Tokens locally. Check header, payload claims, expiration timers, and structure without sending tokens to any server.',
  applicationCategory: 'securityApplication',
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
