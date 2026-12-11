import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const EXIF_CLEANER_SEO: ToolSeoConfig = {
  slug: 'exif-cleaner',
  title: 'Photo EXIF & GPS Metadata Viewer and Stripper Online',
  description:
    'Inspect hidden GPS coordinates, camera make/model, and capture timestamps inside JPEG/PNG/WebP photos and remove EXIF metadata losslessly in your browser.',
  keywords: [
    'remove exif data online',
    'strip gps location from photo',
    'exif metadata cleaner no upload',
    'photo privacy cleaner',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does removing EXIF data reduce JPEG image quality?',
      a: 'No. LocalKit strips APP1–APP15 and comment metadata segments directly at the binary JPEG level without re-encoding image pixels.',
    },
    {
      q: 'What private data can hide inside phone photos?',
      a: 'Smartphone photos often embed exact GPS latitude/longitude coordinates, camera model, software version, and exact capture timestamps unless scrubbed before sharing.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(EXIF_CLEANER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={EXIF_CLEANER_SEO}>{children}</ToolSeoLayout>;
}
