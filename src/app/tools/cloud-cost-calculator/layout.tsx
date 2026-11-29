import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cloud Storage & Egress Estimator',
  description: 'Compare monthly storage and network egress costs between AWS S3, Google Cloud Storage, Cloudflare R2, and Azure Blob.',
  keywords: ["cloud storage pricing","s3 egress cost calculator","cloudflare r2 vs s3","gcp storage pricing"],
  alternates: {
    canonical: 'https://localkit.online/tools/cloud-cost-calculator',
  },
  openGraph: {
    title: 'Cloud Storage & Egress Estimator | LocalKit.online',
    description: 'Compare monthly storage and network egress costs between AWS S3, Google Cloud Storage, Cloudflare R2, and Azure Blob.',
    url: 'https://localkit.online/tools/cloud-cost-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Cloud Storage & Egress Estimator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cloud Storage & Egress Estimator | LocalKit.online',
    description: 'Compare monthly storage and network egress costs between AWS S3, Google Cloud Storage, Cloudflare R2, and Azure Blob.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Cloud Storage & Egress Estimator',
  url: 'https://localkit.online/tools/cloud-cost-calculator',
  description: 'Compare monthly storage and network egress costs between AWS S3, Google Cloud Storage, Cloudflare R2, and Azure Blob.',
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
