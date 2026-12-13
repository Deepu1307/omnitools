import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const BULK_RESIZER_SEO: ToolSeoConfig = {
  slug: 'bulk-image-resizer',
  title: 'Bulk Image Resizer, Batch Compressor & ZIP Converter Online',
  description:
    'Resize, compress to target KB, convert formats (JPG, PNG, WebP), and batch rename 50+ photos at once with instant ZIP download—100% private in your browser.',
  keywords: [
    'bulk image resizer',
    'batch resize photos online',
    'resize multiple images to zip',
    'batch image converter webp jpg png',
    'bulk compress images to kb',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Is there a limit on how many images I can resize at once?',
      a: 'No artificial limit. Because resizing runs locally inside your browser without uploading files to any server, you can batch process 20, 50, or 100+ photos cleanly.',
    },
    {
      q: 'Can I batch rename all resized photos before downloading the ZIP?',
      a: 'Yes. Choose a filename pattern like {name}-resized or photo-{n} (01, 02, 03...) and inspect individual previews before saving one image or all files as a ZIP archive.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(BULK_RESIZER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={BULK_RESIZER_SEO}>{children}</ToolSeoLayout>;
}
