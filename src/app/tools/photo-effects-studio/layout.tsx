import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PHOTO_EFFECTS_SEO: ToolSeoConfig = {
  slug: 'photo-effects-studio',
  title: 'Blur Faces, Pixelate Censor, Round Corners & Photo Effects Online',
  description:
    'Draw privacy blur or pixelate mosaic boxes over faces, plates, and sensitive IDs, sharpen blurry photos, round corners, add borders, and adjust contrast 100% locally.',
  keywords: [
    'blur face in photo online',
    'pixelate image censor box',
    'round corners image transparent png',
    'add border to photo online',
    'sharpen unblur grayscale photo',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I blur or pixelate multiple faces or license plates in one image?',
      a: 'Yes. Drag across each face, ID number, or license plate directly on the canvas to add as many Blur, Pixelate Mosaic, or Solid Censor regions as you need, with undo support.',
    },
    {
      q: 'Do Round Corners keep transparency around edges?',
      a: 'Yes. Export as PNG or WebP to keep true transparent rounded corners for avatars, app UI cards, and presentations.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PHOTO_EFFECTS_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PHOTO_EFFECTS_SEO}>{children}</ToolSeoLayout>;
}
