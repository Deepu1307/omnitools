import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const IMAGE_CONVERTER_SEO: ToolSeoConfig = {
  slug: 'image-converter',
  title: 'Image Format Converter — WebP, PNG & JPG Batch Converter',
  description:
    'Convert WebP to PNG, PNG to JPG, JPG to WebP, and BMP images locally in your browser with custom quality slider and file size savings.',
  keywords: ['webp to png', 'png to jpg', 'jpg to webp', 'image converter online', 'convert photos locally'],
  applicationCategory: 'MultimediaApplication',
  faqs: [
    {
      q: 'Which formats can I convert between?',
      a: 'Convert any JPG, PNG, WebP, GIF frame, SVG, or BMP image into clean JPG, PNG, or compressed WebP files directly in your browser.',
    },
    {
      q: 'Does converting PNG to JPG preserve transparency?',
      a: 'JPG does not support alpha transparency, so LocalKit automatically fills transparent areas with clean white when exporting to JPG, while preserving full transparency for PNG and WebP.',
    },
  ],
};

export const metadata = buildToolMetadata(IMAGE_CONVERTER_SEO);

export default function ImageConverterLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={IMAGE_CONVERTER_SEO}>{children}</ToolSeoLayout>;
}
