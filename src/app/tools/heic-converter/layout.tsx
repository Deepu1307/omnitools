import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const HEIC_SEO: ToolSeoConfig = {
  slug: 'heic-converter',
  title: 'HEIC to JPG, PNG & WebP Converter Online (No Upload)',
  description:
    'Convert Apple iPhone and iPad .HEIC / .HEIF photos to standard JPG, PNG, or WebP inside your browser with batch conversion and single-click ZIP download.',
  keywords: [
    'heic to jpg converter',
    'convert iphone heic photo to jpg',
    'heic to png browser no upload',
    'batch heic converter zip',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does HEIC to JPG conversion upload my iPhone photos?',
      a: 'No. Decoding and encoding run completely inside your browser memory with zero remote file transfers.',
    },
    {
      q: 'Can I convert multiple HEIC files at once and download a ZIP?',
      a: 'Yes. Select or drop multiple HEIC images together, inspect outputs, rename any file, and click Download All (.ZIP).',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(HEIC_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={HEIC_SEO}>{children}</ToolSeoLayout>;
}
