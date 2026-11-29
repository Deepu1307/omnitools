import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Aadhaar & ID Card Print Maker (Both Sides)',
  description: 'Upload e-Aadhaar PDF or card photos (Front & Back). Automatically crops and formats both sides to standard wallet card size (85.6 × 54 mm) on an A4 page for instant printing & lamination.',
  keywords: ["aadhaar print online","aadhaar card both side print","print e aadhaar pdf","id card front back print a4","pan card print maker","aadhaar crop for print"],
  alternates: {
    canonical: 'https://localkit.online/tools/aadhaar-id-card-printer',
  },
  openGraph: {
    title: 'Aadhaar & ID Card Print Maker (Both Sides) | LocalKit.online',
    description: 'Upload e-Aadhaar PDF or card photos (Front & Back). Automatically crops and formats both sides to standard wallet card size (85.6 × 54 mm) on an A4 page for instant printing & lamination.',
    url: 'https://localkit.online/tools/aadhaar-id-card-printer',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Aadhaar & ID Card Print Maker (Both Sides)' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aadhaar & ID Card Print Maker (Both Sides) | LocalKit.online',
    description: 'Upload e-Aadhaar PDF or card photos (Front & Back). Automatically crops and formats both sides to standard wallet card size (85.6 × 54 mm) on an A4 page for instant printing & lamination.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Aadhaar & ID Card Print Maker (Both Sides)',
  url: 'https://localkit.online/tools/aadhaar-id-card-printer',
  description: 'Upload e-Aadhaar PDF or card photos (Front & Back). Automatically crops and formats both sides to standard wallet card size (85.6 × 54 mm) on an A4 page for instant printing & lamination.',
  applicationCategory: 'pdfApplication',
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
