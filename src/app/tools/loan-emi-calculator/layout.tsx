import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Loan, EMI, Interest & Loan-to-Loan Calculator',
  description:
    'Free Basic & Advanced Loan EMI Calculator. Calculate monthly EMI, flat vs reducing balance, prepayments, amortization schedule, and Loan-to-Loan refinance savings privately in your browser.',
  keywords: [
    'emi calculator',
    'loan calculator',
    'loan to loan calculator',
    'loan comparison calculator',
    'balance transfer calculator',
    'home loan emi calculator',
    'loan prepayment calculator',
    'flat vs reducing rate calculator',
    'amortization schedule',
  ],
  alternates: {
    canonical: 'https://localkit.online/tools/loan-emi-calculator',
  },
  openGraph: {
    title: 'Loan, EMI, Interest & Loan-to-Loan Calculator | LocalKit.online',
    description:
      'Calculate monthly EMI, compare Loan A vs Loan B, simulate prepayments, check flat vs reducing effective APR, and export amortization schedules.',
    url: 'https://localkit.online/tools/loan-emi-calculator',
    siteName: 'LocalKit.online',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Loan, EMI, Interest & Loan-to-Loan Calculator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Loan, EMI, Interest & Loan-to-Loan Calculator | LocalKit.online',
    description:
      'Basic & Advanced EMI Calculator, prepayment savings simulator, and Loan-to-Loan comparison tool with zero uploads.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Loan, EMI, Interest & Loan-to-Loan Calculator',
  url: 'https://localkit.online/tools/loan-emi-calculator',
  description:
    'Free Basic & Advanced Loan EMI Calculator with reducing/flat/simple/compound modes, prepayments, amortization schedules, and side-by-side Loan-to-Loan comparison.',
  applicationCategory: 'FinanceApplication',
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
