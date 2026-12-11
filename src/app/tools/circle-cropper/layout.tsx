import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const CIRCLE_CROPPER_SEO: ToolSeoConfig = {
  slug: 'circle-cropper',
  title: 'Circle Image Cropper & Transparent Profile Avatar Maker',
  description:
    'Crop photos and logos into smooth circular transparent PNG avatars with zoom, pan, colored profile ring borders, and 400–1024px export.',
  keywords: [
    'circle crop image online',
    'round profile picture maker',
    'transparent circular png cropper',
    'avatar ring border maker',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does Circle Cropper preserve transparent corners outside the circle?',
      a: 'Yes. Exports are saved as 32-bit PNG files with transparent alpha corners outside the circular mask and ring border.',
    },
    {
      q: 'What sizes work best for LinkedIn, Discord, and GitHub?',
      a: '800 × 800 px or 1024 × 1024 px gives crisp retina clarity across social profiles, podcast artwork, and documentation badges.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(CIRCLE_CROPPER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={CIRCLE_CROPPER_SEO}>{children}</ToolSeoLayout>;
}
