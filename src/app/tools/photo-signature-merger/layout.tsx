import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const MERGE_PHOTO_SIGN_SEO: ToolSeoConfig = {
  slug: 'photo-signature-merger',
  title: 'Merge Photo and Signature in One Image Online',
  description:
    'Combine passport photo and handwritten signature vertically or side-by-side onto a single clean image with optional borders and under-50KB/100KB export.',
  keywords: [
    'merge photo and signature',
    'combine photo and signature online',
    'join passport photo signature under 100kb',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Why combine photo and signature into one file?',
      a: 'Many registration, recruitment, and exam portals accept only one combined image containing the applicant portrait above their handwritten signature under 50KB or 100KB.',
    },
    {
      q: 'Does LocalKit upload my ID photo or signature?',
      a: 'Never. Both images are combined on an HTML5 canvas inside your device.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(MERGE_PHOTO_SIGN_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={MERGE_PHOTO_SIGN_SEO}>{children}</ToolSeoLayout>;
}
