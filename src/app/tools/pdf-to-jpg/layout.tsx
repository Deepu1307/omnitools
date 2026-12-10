import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const PDF_TO_JPG_SEO: ToolSeoConfig = {
  slug: 'pdf-to-jpg',
  title: 'PDF to JPG & PNG Converter — Free Offline Image Extractor',
  description:
    'Convert PDF pages to high-resolution JPG, PNG, or WebP images directly in your browser. Adjust DPI scale (1× to 3×) with zero server uploads.',
  keywords: ['pdf to jpg', 'pdf to png', 'convert pdf to image online free', 'extract pdf pages as images', 'private pdf converter'],
  applicationCategory: 'UtilitiesApplication',
  faqs: [
    {
      q: 'Are my PDF pages uploaded to a server during conversion?',
      a: 'No. LocalKit renders every PDF page onto an HTML5 canvas locally inside your browser. Sensitive documents never leave your device.',
    },
    {
      q: 'What image resolution and formats are supported?',
      a: 'You can export each PDF page in JPG, PNG, or WebP format at 1× (72 DPI), 2× (144 DPI), or 3× (216 DPI) clarity.',
    },
  ],
};

export const metadata = buildToolMetadata(PDF_TO_JPG_SEO);

export default function PdfToJpgLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PDF_TO_JPG_SEO}>{children}</ToolSeoLayout>;
}
