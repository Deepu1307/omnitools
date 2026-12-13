import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const INCREASE_IMAGE_SIZE_SEO: ToolSeoConfig = {
  slug: 'increase-image-size',
  title: 'Increase Image Size in KB & MB Online (20KB, 50KB, 100KB, 1MB)',
  description:
    'Increase JPG, PNG, and WebP photo size to meet minimum KB or MB upload limits without losing visual sharpness. Batch mode + ZIP export 100% locally in your browser.',
  keywords: [
    'increase image size in kb',
    'increase jpg size to 50kb',
    'increase photo size in mb',
    'make image larger without losing quality',
    'increase jpeg file size online',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Why would I need to increase an image file size in KB or MB?',
      a: 'Many visa forms, government exam portals, KYC checks, and job portals enforce strict minimum and maximum size windows (such as 20KB–50KB or at least 100KB). Increasing size lets your compliant photo pass upload validation without blurry upscaling.',
    },
    {
      q: 'Does increasing image size reduce quality or pixelate my photo?',
      a: 'No. By default you can either boost resolution smoothly first or preserve your exact pixel dimensions while appending standards-compliant metadata segments so the image remains crisp and renders cleanly in every browser and portal.',
    },
    {
      q: 'Can I increase multiple photos at once and download as a ZIP?',
      a: 'Yes. Select or drag multiple JPG, PNG, or WebP files together, set your target KB/MB, inspect previews, rename any file, and download individually or all together in a ZIP archive.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(INCREASE_IMAGE_SIZE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={INCREASE_IMAGE_SIZE_SEO}>{children}</ToolSeoLayout>;
}
