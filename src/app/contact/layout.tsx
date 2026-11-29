import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact & Tool Requests — LocalKit.online',
  description: 'Have a tool request, idea, or bug report? Contact the creator of LocalKit.online. We build 100% free, private web tools for everyone.',
  alternates: {
    canonical: 'https://localkit.online/contact',
  },
  openGraph: {
    title: 'Contact & Tool Requests | LocalKit.online',
    description: 'Have a tool request, idea, or bug report? Contact the creator of LocalKit.online.',
    url: 'https://localkit.online/contact',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
