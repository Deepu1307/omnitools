import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compound Interest & SIP Calculator',
  description: 'Visualize your wealth growth over time with monthly compounding, recurring contributions, and inflation adjustments.',
  keywords: ["compound interest calculator","sip calculator","investment growth calculator","future value calculator"],
  alternates: {
    canonical: 'https://localkit.online/tools/compound-interest-calculator',
  },
  openGraph: {
    title: 'Compound Interest & SIP Calculator | LocalKit.online',
    description: 'Visualize your wealth growth over time with monthly compounding, recurring contributions, and inflation adjustments.',
    url: 'https://localkit.online/tools/compound-interest-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Compound Interest & SIP Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compound Interest & SIP Calculator | LocalKit.online',
    description: 'Visualize your wealth growth over time with monthly compounding, recurring contributions, and inflation adjustments.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Compound Interest & SIP Calculator',
  url: 'https://localkit.online/tools/compound-interest-calculator',
  description: 'Visualize your wealth growth over time with monthly compounding, recurring contributions, and inflation adjustments.',
  applicationCategory: 'calculatorApplication',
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
