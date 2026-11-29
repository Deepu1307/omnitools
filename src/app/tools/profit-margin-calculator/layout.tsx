import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profit Margin & Markup Calculator',
  description: 'Calculate gross profit, profit margin percentage, markup rate, and retail sales price for shops, freelancers, and e-commerce sellers.',
  keywords: ["profit margin calculator","markup calculator","retail pricing calculator","gross profit margin"],
  alternates: {
    canonical: 'https://localkit.online/tools/profit-margin-calculator',
  },
  openGraph: {
    title: 'Profit Margin & Markup Calculator | LocalKit.online',
    description: 'Calculate gross profit, profit margin percentage, markup rate, and retail sales price for shops, freelancers, and e-commerce sellers.',
    url: 'https://localkit.online/tools/profit-margin-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Profit Margin & Markup Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Profit Margin & Markup Calculator | LocalKit.online',
    description: 'Calculate gross profit, profit margin percentage, markup rate, and retail sales price for shops, freelancers, and e-commerce sellers.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Profit Margin & Markup Calculator',
  url: 'https://localkit.online/tools/profit-margin-calculator',
  description: 'Calculate gross profit, profit margin percentage, markup rate, and retail sales price for shops, freelancers, and e-commerce sellers.',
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
