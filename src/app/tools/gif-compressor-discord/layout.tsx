import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const GIF_COMPRESSOR_SEO: ToolSeoConfig = {
  slug: 'gif-compressor-discord',
  title: 'GIF Compressor, Optimizer & Discord Sticker / Emoji Maker (256KB)',
  description:
    'Compress animated GIFs under 256KB, 512KB, or 10MB for Discord Emoji (128×128), Discord Stickers (320×320), Slack, and web—with reverse/boomerang and zero server uploads.',
  keywords: [
    'gif compressor for discord',
    'compress gif to 256kb',
    'discord sticker maker 320x320',
    'discord emoji maker 128x128',
    'reduce gif size online free',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'What are Discord size limits for Emoji, Stickers, and chat GIFs?',
      a: 'Discord animated emojis must be under 256 KB (128×128 px recommended), server stickers under 512 KB (320×320 px), and standard chat GIF uploads under 10 MB. Our presets match each target automatically.',
    },
    {
      q: 'How does target-KB GIF compression keep animation smooth?',
      a: 'It tunes frame sampling (every Nth frame) and proportional dimensions locally in your browser until the GIF fits safely below your target KB.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(GIF_COMPRESSOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={GIF_COMPRESSOR_SEO}>{children}</ToolSeoLayout>;
}
