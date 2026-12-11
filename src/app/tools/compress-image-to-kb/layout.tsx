import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const COMPRESS_IMAGE_KB_SEO: ToolSeoConfig = {
  slug: 'compress-image-to-kb',
  title: 'Compress Image to Exact KB (20KB, 50KB, 100KB) Online',
  description:
    'Reduce JPG, PNG, and WebP file size cleanly under 20KB, 50KB, 100KB, or custom KB targets directly in your browser with zero uploads and batch ZIP download.',
  keywords: [
    'compress image to 50kb',
    'reduce image size in kb',
    'compress photo to 20kb',
    'compress jpeg to 100kb',
    'batch image kb compressor',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How does exact-KB compression hit 20KB or 50KB accurately?',
      a: 'LocalKit.online uses iterative binary search over JPEG/WebP quality and adaptive proportional scaling directly inside your browser until your image fits safely below the requested KB threshold.',
    },
    {
      q: 'Can I compress multiple photos to 50KB or 100KB at once?',
      a: 'Yes. Drop or select multiple photos together, set your target KB preset, preview each output, rename files, and download individually or all together in a single ZIP archive.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(COMPRESS_IMAGE_KB_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={COMPRESS_IMAGE_KB_SEO}>{children}</ToolSeoLayout>;
}
