import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const ORGANIZE_CROP_PDF_SEO: ToolSeoConfig = {
  slug: 'organize-crop-pdf',
  title: 'Organize, Delete, Reorder & Crop PDF Pages Online Free',
  description:
    'Rearrange PDF pages visually, delete unwanted pages, rotate sideways scans, extract selected pages, and trim white margins using vector PDF cropping with zero uploads.',
  keywords: [
    'rearrange pdf pages online',
    'delete pages from pdf free',
    'crop pdf margins online',
    'organize pdf pages browser',
    'extract pdf pages free',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does cropping or reordering PDF pages lower text sharpness?',
      a: 'No. LocalKit.online uses true vector page copy and PDF CropBox/MediaBox adjustments via pdf-lib, so all fonts, vectors, and selectable text remain razor-sharp.',
    },
    {
      q: 'Can I delete pages and crop all remaining pages at once?',
      a: 'Yes. Toggle unwanted pages off, reorder with Left/Right controls, set custom percentage margins with live visual preview, and click Apply to All Pages before exporting.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(ORGANIZE_CROP_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={ORGANIZE_CROP_PDF_SEO}>{children}</ToolSeoLayout>;
}
