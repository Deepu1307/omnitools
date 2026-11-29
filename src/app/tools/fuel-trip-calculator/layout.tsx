import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fuel Cost & Trip Mileage Calculator',
  description: 'Calculate exact trip fuel costs, fuel consumption (liters/gallons), toll breakdown, and per-passenger split for drivers and fleets.',
  keywords: ["fuel cost calculator","gas trip calculator","mileage cost calculator","driver expense calculator"],
  alternates: {
    canonical: 'https://localkit.online/tools/fuel-trip-calculator',
  },
  openGraph: {
    title: 'Fuel Cost & Trip Mileage Calculator | LocalKit.online',
    description: 'Calculate exact trip fuel costs, fuel consumption (liters/gallons), toll breakdown, and per-passenger split for drivers and fleets.',
    url: 'https://localkit.online/tools/fuel-trip-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Fuel Cost & Trip Mileage Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Fuel Cost & Trip Mileage Calculator | LocalKit.online',
    description: 'Calculate exact trip fuel costs, fuel consumption (liters/gallons), toll breakdown, and per-passenger split for drivers and fleets.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Fuel Cost & Trip Mileage Calculator',
  url: 'https://localkit.online/tools/fuel-trip-calculator',
  description: 'Calculate exact trip fuel costs, fuel consumption (liters/gallons), toll breakdown, and per-passenger split for drivers and fleets.',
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
