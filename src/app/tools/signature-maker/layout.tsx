import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SIGNATURE_SEO: ToolSeoConfig = {
  slug: 'signature-maker',
  title: 'Online Signature Maker — Draw, Type & Copy Signature Block',
  description:
    'Create a transparent PNG or under-20KB signature online, copy & paste your signature to clipboard in one click, or build a business signature block with printed name.',
  keywords: [
    'online signature maker',
    'copy and paste my signature',
    'business signature generator',
    'create signature block',
    'signature with printed name',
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
