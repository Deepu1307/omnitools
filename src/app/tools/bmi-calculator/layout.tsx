import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BMI & Ideal Body Weight Calculator',
  description: 'Calculate your Body Mass Index (BMI), healthy weight range, and category with visual gauge and personalized weight goals.',
  keywords: ["bmi calculator","calculate bmi","body mass index","ideal weight calculator","healthy weight for height"],
  alternates: {
    canonical: 'https://localkit.online/tools/bmi-calculator',
  },
  openGraph: {
    title: 'BMI & Ideal Body Weight Calculator | LocalKit.online',
    description: 'Calculate your Body Mass Index (BMI), healthy weight range, and category with visual gauge and personalized weight goals.',
    url: 'https://localkit.online/tools/bmi-calculator',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'BMI & Ideal Body Weight Calculator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BMI & Ideal Body Weight Calculator | LocalKit.online',
    description: 'Calculate your Body Mass Index (BMI), healthy weight range, and category with visual gauge and personalized weight goals.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'BMI & Ideal Body Weight Calculator',
  url: 'https://localkit.online/tools/bmi-calculator',
  description: 'Calculate your Body Mass Index (BMI), healthy weight range, and category with visual gauge and personalized weight goals.',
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
