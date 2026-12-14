import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SEO_100KB: ToolSeoConfig = {
  slug: 'compress-image-to-100kb',
  title: 'Compress Image to 100KB Online Free (Fast & Private)',
  description:
    'Shrink high-resolution JPG, PNG, and WebP images under 100KB for websites, KYC uploads, and email attachments locally inside your browser with batch ZIP export.',
  keywords: ['compress image to 100kb', 'reduce photo to 100kb', 'compress jpeg under 100kb', '100kb image optimizer'],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I compress multiple product or document photos under 100KB at once?',
      a: 'Yes. Drop multiple images together, preview each compressed output, rename files, and download all together in a ZIP.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SEO_100KB);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SEO_100KB}>{children}</ToolSeoLayout>;
}
