import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const VIDEO_GIF_SEO: ToolSeoConfig = {
  slug: 'video-to-gif',
  title: 'Video to Animated GIF Converter Online (No Watermark)',
  description:
    'Convert MP4 and WebM video clips into smooth looping GIF animations inside your browser with custom FPS, width, trim range, and zero watermarks.',
  keywords: [
    'video to gif converter',
    'mp4 to gif no watermark',
    'webm to gif browser tool',
    'trim video to animated gif',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does converting MP4 to GIF add watermarks or require uploads?',
      a: 'No. Every frame is captured and LZW-encoded locally inside your browser with zero watermarks or cloud uploads.',
    },
    {
      q: 'What FPS and width keep GIF file sizes compact?',
      a: '10 FPS at 480 px width keeps most 3–5 second clips sharp and lightweight for Discord, Slack, GitHub PRs, and blogs.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(VIDEO_GIF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={VIDEO_GIF_SEO}>{children}</ToolSeoLayout>;
}
