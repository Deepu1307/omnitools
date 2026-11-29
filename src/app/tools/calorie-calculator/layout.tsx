import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daily Calorie & TDEE Macro Calculator',
  description: 'Calculate your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE). Get custom calorie and protein targets for weight loss or muscle gain.',
  keywords: ["calorie calculator","tdee calculator","bmr calculator","macros calculator","calories to lose weight"],
  alternates: {
    canonical: 'https://localkit.online/tools/calorie-calculator',
  },
  openGraph: {
    title: 'Daily Calorie & TDEE Macro Calculator | LocalKit.online',
    description: 'Calculate your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE). Get custom calorie and protein targets for weight loss or muscle gain.',
    url: 'https://localkit.online/tools/calorie-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Daily Calorie & TDEE Macro Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Daily Calorie & TDEE Macro Calculator | LocalKit.online',
    description: 'Calculate your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE). Get custom calorie and protein targets for weight loss or muscle gain.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Daily Calorie & TDEE Macro Calculator',
  url: 'https://localkit.online/tools/calorie-calculator',
  description: 'Calculate your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE). Get custom calorie and protein targets for weight loss or muscle gain.',
  applicationCategory: 'healthApplication',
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
