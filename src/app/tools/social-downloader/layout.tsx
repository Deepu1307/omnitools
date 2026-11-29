import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Social Media Video & Post Downloader',
  description: 'Download Reels, Shorts, TikTok clips, and posts from public social links in high-definition MP4 with zero watermarks.',
  keywords: ["instagram reel downloader","tiktok video download","save social video","shorts downloader","video saver online"],
  alternates: {
    canonical: 'https://localkit.online/tools/social-downloader',
  },
  openGraph: {
    title: 'Social Media Video & Post Downloader | LocalKit.online',
    description: 'Download Reels, Shorts, TikTok clips, and posts from public social links in high-definition MP4 with zero watermarks.',
    url: 'https://localkit.online/tools/social-downloader',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Social Media Video & Post Downloader' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Social Media Video & Post Downloader | LocalKit.online',
    description: 'Download Reels, Shorts, TikTok clips, and posts from public social links in high-definition MP4 with zero watermarks.',
    images: ['/twitter-image.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Social Media Video & Post Downloader',
  url: 'https://localkit.online/tools/social-downloader',
  description: 'Download Reels, Shorts, TikTok clips, and posts from public social links in high-definition MP4 with zero watermarks.',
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
