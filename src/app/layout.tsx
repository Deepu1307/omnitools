import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PWAProvider from '@/components/PWAProvider';
import ToolEngagementBar from '@/components/ToolEngagementBar';

const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_ID || 'G-YLKYCX47W3').trim();
const VALID_GA_ID = /^G-[A-Z0-9]+$/i.test(GA_MEASUREMENT_ID) ? GA_MEASUREMENT_ID : '';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#4f46e5',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://localkit.online'),
  title: {
    default: 'LocalKit.online — 100% Private Web Tools • Zero Uploads',
    template: '%s | LocalKit.online',
  },
  description: '100% free, private web tools for creators, professionals, and developers: sign PDFs, print Aadhaar cards, compress images, remove backgrounds, extract text with OCR, and calculate finances. Fast, secure, and zero server uploads.',
  applicationName: 'LocalKit',
  keywords: [
    'free online tools',
    'localkit',
    'private web tools',
    'client-side tools',
    'sign pdf free',
    'aadhaar card print maker',
    'image resizer',
    'background remover',
    'pdf splitter',
    'pdf merger',
    'compress pdf',
    'ocr text extractor',
    'age calculator',
    'video clipper',
    'diff checker',
    'json to typescript',
    'cloud storage calculator',
    'privacy first tools'
  ],
  alternates: {
    canonical: 'https://localkit.online',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      {
        rel: 'mask-icon',
        url: '/favicon.svg',
        color: '#4f46e5',
      },
    ],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'LocalKit',
  },
  authors: [{ name: 'Deepu Kumar', url: 'https://deepukumar.netlify.app/' }],
  creator: 'Deepu Kumar',
  publisher: 'LocalKit',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://localkit.online',
    siteName: 'LocalKit.online',
    title: 'LocalKit.online — 100% Private Web Tools • Zero Uploads',
    description: 'Instant client-side tools with zero file uploads and zero waiting. Edit PDFs, compress photos, sign documents, and calculate privately in your browser.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LocalKit.online — 100% Private Client-Side Tools',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LocalKit.online — 100% Private Web Tools • Zero Uploads',
    description: 'Instant client-side tools with zero file uploads and zero waiting. Fast, secure, and free in-browser utilities.',
    images: ['/twitter-image.png'],
    creator: '@deepukumar',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://localkit.online/#website',
      url: 'https://localkit.online',
      name: 'LocalKit.online',
      description: '100% free, private web tools for creators, professionals, and developers with zero server uploads.',
      publisher: {
        '@id': 'https://localkit.online/#organization',
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: 'https://localkit.online/?q={search_term_string}',
        },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://localkit.online/#organization',
      name: 'LocalKit.online',
      alternateName: 'LocalKit',
      url: 'https://localkit.online',
      founder: {
        '@type': 'Person',
        name: 'Deepu Kumar',
        url: 'https://deepukumar.netlify.app/',
      },
      logo: {
        '@type': 'ImageObject',
        url: 'https://localkit.online/icons/icon-512.png',
        width: 512,
        height: 512,
      },
      sameAs: [
        'https://deepukumar.netlify.app/',
        'https://github.com/Deepu1307/omnitools',
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-96x96.png" sizes="96x96" type="image/png" />
        <link rel="icon" href="/favicon-48x48.png" sizes="48x48" type="image/png" />
        <link rel="icon" href="/favicon-32x32.png" sizes="32x32" type="image/png" />
        <link rel="icon" href="/favicon-16x16.png" sizes="16x16" type="image/png" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="stylesheet" href="/styles.css" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <meta name="google-adsense-account" content="ca-pub-7313942917718687" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7313942917718687"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
        <div className="print:hidden">
          <Navbar />
        </div>
        <main className="flex-1">
          {children}
          <ToolEngagementBar />
        </main>
        <div className="print:hidden">
          <Footer />
        </div>
        <PWAProvider />
        {VALID_GA_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${VALID_GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics-4" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${VALID_GA_ID}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
