import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Instant Universal Unit Converter',
  description: 'Lightning-fast converter for length, weight, temperature, digital data (MB/GB), speed, and area with live conversions.',
  keywords: ["unit converter","kg to lbs","cm to inches","celsius to fahrenheit","data storage converter"],
  alternates: {
    canonical: 'https://localkit.online/tools/unit-converter',
  },
  openGraph: {
    title: 'Instant Universal Unit Converter | LocalKit.online',
    description: 'Lightning-fast converter for length, weight, temperature, digital data (MB/GB), speed, and area with live conversions.',
    url: 'https://localkit.online/tools/unit-converter',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Instant Universal Unit Converter' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Instant Universal Unit Converter | LocalKit.online',
    description: 'Lightning-fast converter for length, weight, temperature, digital data (MB/GB), speed, and area with live conversions.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Instant Universal Unit Converter',
  url: 'https://localkit.online/tools/unit-converter',
  description: 'Lightning-fast converter for length, weight, temperature, digital data (MB/GB), speed, and area with live conversions.',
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
