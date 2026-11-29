import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Social Media Image & Canvas Cropper',
  description: 'Crop images to exact social aspect ratios: 1:1 (Instagram), 9:16 (Stories/Reels), 16:9 (YouTube), and custom freeform.',
  keywords: ["image cropper","crop photo for instagram","youtube thumbnail cropper","aspect ratio cutter"],
  alternates: {
    canonical: 'https://localkit.online/tools/image-cropper',
  },
  openGraph: {
    title: 'Social Media Image & Canvas Cropper | LocalKit.online',
    description: 'Crop images to exact social aspect ratios: 1:1 (Instagram), 9:16 (Stories/Reels), 16:9 (YouTube), and custom freeform.',
    url: 'https://localkit.online/tools/image-cropper',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Social Media Image & Canvas Cropper' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Social Media Image & Canvas Cropper | LocalKit.online',
    description: 'Crop images to exact social aspect ratios: 1:1 (Instagram), 9:16 (Stories/Reels), 16:9 (YouTube), and custom freeform.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Social Media Image & Canvas Cropper',
  url: 'https://localkit.online/tools/image-cropper',
  description: 'Crop images to exact social aspect ratios: 1:1 (Instagram), 9:16 (Stories/Reels), 16:9 (YouTube), and custom freeform.',
  applicationCategory: 'mediaApplication',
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
