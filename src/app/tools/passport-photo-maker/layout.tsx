import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const PASSPORT_SEO: ToolSeoConfig = {
  slug: 'passport-photo-maker',
  title: 'Passport Size Photo Maker — India 3.5×4.5 cm, Visa & A4 Print Sheet',
  description:
    'Crop portrait photos to official Indian Passport (3.5×4.5 cm), PAN Card, or US Visa (2×2 inch) sizes with zoom framing and downloadable A4 / 4×6 print sheets privately.',
  keywords: ['passport size photo maker', 'india passport photo 3.5x4.5', 'pan card photo cropper', '4x6 passport photo print sheet'],
  applicationCategory: 'MultimediaApplication',
  faqs: [
    {
      q: 'What are the standard dimensions for an Indian Passport or PAN card photo?',
      a: 'Indian Passport & PAN cards require 3.5 × 4.5 cm (aspect ratio 7:9). This tool crops at 300 DPI print resolution (413 × 531 px) and tiles multiple photos neatly onto 4×6 or A4 sheets.',
    },
    {
      q: 'Are my personal portraits uploaded to any server?',
      a: 'No. Cropping, framing, and printable sheet generation run 100% inside your browser using HTML5 Canvas.',
    },
  ],
};

export const metadata = buildToolMetadata(PASSPORT_SEO);

export default function PassportPhotoLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PASSPORT_SEO}>{children}</ToolSeoLayout>;
}
