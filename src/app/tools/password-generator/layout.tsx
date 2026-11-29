import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Secure Password & Passphrase Generator',
  description: 'Generate cryptographically strong random passwords and multi-word passphrases with entropy score and crack-time estimation.',
  keywords: ["password generator","strong password maker","diceware passphrase generator","password entropy"],
  alternates: {
    canonical: 'https://localkit.online/tools/password-generator',
  },
  openGraph: {
    title: 'Secure Password & Passphrase Generator | LocalKit.online',
    description: 'Generate cryptographically strong random passwords and multi-word passphrases with entropy score and crack-time estimation.',
    url: 'https://localkit.online/tools/password-generator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Secure Password & Passphrase Generator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Secure Password & Passphrase Generator | LocalKit.online',
    description: 'Generate cryptographically strong random passwords and multi-word passphrases with entropy score and crack-time estimation.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Secure Password & Passphrase Generator',
  url: 'https://localkit.online/tools/password-generator',
  description: 'Generate cryptographically strong random passwords and multi-word passphrases with entropy score and crack-time estimation.',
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
