import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JSON to Multi-Language Types',
  description: 'Convert JSON objects into clean TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs.',
  keywords: ["json to typescript","json to pydantic","json to go struct","json to rust"],
  alternates: {
    canonical: 'https://localkit.online/tools/json-to-types',
  },
  openGraph: {
    title: 'JSON to Multi-Language Types | LocalKit.online',
    description: 'Convert JSON objects into clean TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs.',
    url: 'https://localkit.online/tools/json-to-types',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'JSON to Multi-Language Types' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JSON to Multi-Language Types | LocalKit.online',
    description: 'Convert JSON objects into clean TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'JSON to Multi-Language Types',
  url: 'https://localkit.online/tools/json-to-types',
  description: 'Convert JSON objects into clean TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs.',
  applicationCategory: 'developerApplication',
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
