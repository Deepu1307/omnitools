import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign PDF Document Free',
  description: 'Sign PDF contracts, agreements, and forms by drawing your signature. 100% private e-signatures with zero server uploads.',
  keywords: ["sign pdf online free","sign contract pdf","e-signature pdf","free pdf signature"],
  alternates: {
    canonical: 'https://localkit.online/tools/sign-pdf',
  },
  openGraph: {
    title: 'Sign PDF Document Free | LocalKit.online',
    description: 'Sign PDF contracts, agreements, and forms by drawing your signature. 100% private e-signatures with zero server uploads.',
    url: 'https://localkit.online/tools/sign-pdf',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Sign PDF Document Free' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sign PDF Document Free | LocalKit.online',
    description: 'Sign PDF contracts, agreements, and forms by drawing your signature. 100% private e-signatures with zero server uploads.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Sign PDF Document Free',
  url: 'https://localkit.online/tools/sign-pdf',
  description: 'Sign PDF contracts, agreements, and forms by drawing your signature. 100% private e-signatures with zero server uploads.',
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
