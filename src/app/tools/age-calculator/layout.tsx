import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Exact Age & Milestone Calculator',
  description: 'Calculate your exact age in years, months, days, hours, and minutes. Track upcoming birthdays and life milestones.',
  keywords: ["age calculator","date of birth calculator","how old am i","days until birthday","life milestones"],
  alternates: {
    canonical: 'https://localkit.online/tools/age-calculator',
  },
  openGraph: {
    title: 'Exact Age & Milestone Calculator | LocalKit.online',
    description: 'Calculate your exact age in years, months, days, hours, and minutes. Track upcoming birthdays and life milestones.',
    url: 'https://localkit.online/tools/age-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Exact Age & Milestone Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Exact Age & Milestone Calculator | LocalKit.online',
    description: 'Calculate your exact age in years, months, days, hours, and minutes. Track upcoming birthdays and life milestones.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Exact Age & Milestone Calculator',
  url: 'https://localkit.online/tools/age-calculator',
  description: 'Calculate your exact age in years, months, days, hours, and minutes. Track upcoming birthdays and life milestones.',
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
