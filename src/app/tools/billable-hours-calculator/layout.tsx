import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Lawyer & Client Billable Hours Calculator',
  description: 'Track billable client time in 6-minute (0.1) legal increments, calculate fees, apply retainers, and export itemized invoices.',
  keywords: ["billable hours calculator","lawyer fee calculator","attorney billing increments","consultant time tracker"],
  alternates: {
    canonical: 'https://localkit.online/tools/billable-hours-calculator',
  },
  openGraph: {
    title: 'Lawyer & Client Billable Hours Calculator | LocalKit.online',
    description: 'Track billable client time in 6-minute (0.1) legal increments, calculate fees, apply retainers, and export itemized invoices.',
    url: 'https://localkit.online/tools/billable-hours-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Lawyer & Client Billable Hours Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lawyer & Client Billable Hours Calculator | LocalKit.online',
    description: 'Track billable client time in 6-minute (0.1) legal increments, calculate fees, apply retainers, and export itemized invoices.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Lawyer & Client Billable Hours Calculator',
  url: 'https://localkit.online/tools/billable-hours-calculator',
  description: 'Track billable client time in 6-minute (0.1) legal increments, calculate fees, apply retainers, and export itemized invoices.',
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
