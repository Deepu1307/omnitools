import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SIGNATURE_SEO: ToolSeoConfig = {
  slug: 'signature-maker',
  title: 'Online Signature Maker — Draw or Type Transparent PNG',
  description:
    'Draw your digital signature or generate a calligraphy style signature with auto-trimmed margins, transparent PNG or under-20KB JPG export, zero uploads.',
  keywords: [
    'online signature maker',
    'draw signature png',
    'transparent signature generator',
    '20kb signature maker',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How can I make a signature under 20KB for online forms?',
      a: 'Draw or type your signature, pick "Under 20 KB" under Portal Size Limit, and download. LocalKit automatically trims excess borders and fits the output below 20KB.',
    },
    {
      q: 'Are drawn signatures saved anywhere?',
      a: 'No. Drawing, trimming, and encoding run strictly inside your browser memory.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SIGNATURE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SIGNATURE_SEO}>{children}</ToolSeoLayout>;
}
