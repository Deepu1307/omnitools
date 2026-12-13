import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const COLLAGE_GRID_SEO: ToolSeoConfig = {
  slug: 'photo-collage-grid',
  title: 'Photo Collage Maker, Image Joiner & Instagram Grid Splitter Online',
  description:
    'Create clean photo collages (2x2, 3x3, 1+2), join screenshots vertically or horizontally, and slice photos into 3x3 Instagram profile grids or carousels (ZIP download) privately.',
  keywords: [
    'photo collage maker online',
    'join images vertically horizontally',
    'instagram 3x3 grid splitter',
    'combine multiple photos into one',
    'carousel image splitter zip',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I stitch multiple long screenshots or bills into a single clean image?',
      a: 'Yes. Switch to Join Images mode, pick Vertical or Horizontal, and every image automatically scales to a matching width or height so the stitched strip stays crisp with no ragged margins.',
    },
    {
      q: 'How does the Instagram 3x3 & Carousel Grid Splitter export work?',
      a: 'Upload one photo or wide panorama, choose 3x3, 3x2, 3x1, or 2x2 tiles, inspect the numbered grid lines, and download all crisp slices together in one ordered ZIP archive.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(COLLAGE_GRID_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={COLLAGE_GRID_SEO}>{children}</ToolSeoLayout>;
}
