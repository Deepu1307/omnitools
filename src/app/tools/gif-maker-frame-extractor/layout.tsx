import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const GIF_MAKER_SEO: ToolSeoConfig = {
  slug: 'gif-maker-frame-extractor',
  title: 'Images to GIF Maker, Text Caption & GIF Frame Extractor (ZIP)',
  description:
    'Combine PNG, JPG, and WebP photos into looping animated GIFs with custom speed and meme captions, or extract every frame from an animated GIF as PNGs in a ZIP archive.',
  keywords: [
    'images to gif maker online',
    'add text caption to gif',
    'gif frame extractor png zip',
    'png to animated gif no watermark',
    'split gif into frames online',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I turn multiple screenshots or product photos into a looping GIF?',
      a: 'Yes. Drop 2 to 40 photos, adjust frame delay in milliseconds, optionally add top/bottom caption text, and generate a crisp GIF89a animation with zero watermarks.',
    },
    {
      q: 'How do I extract every frame from an existing GIF?',
      a: 'Switch to the Extract GIF Frames tab, drop any animated GIF, inspect the numbered frame grid, and save individual PNGs or all frames in one ZIP.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(GIF_MAKER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={GIF_MAKER_SEO}>{children}</ToolSeoLayout>;
}
