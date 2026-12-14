import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const COLOR_PICKER_SEO: ToolSeoConfig = {
  slug: 'image-color-picker',
  title: 'Image Color Picker, Eyedropper & Palette Extractor (HEX / RGB / HSL)',
  description:
    'Pick exact pixel HEX, RGB, and HSL colors from any photo or logo with a zoomed loupe, check WCAG contrast, extract dominant brand palettes, and export CSS or PNG swatch cards privately.',
  keywords: [
    'image color picker online',
    'color code from image hex',
    'extract color palette from photo',
    'eyedropper hex rgb hsl tool',
    'css variables from image palette',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I copy HEX, RGB, HSL, or CSS variables directly from my photo?',
      a: 'Yes. Tap any pixel on the image (or click any auto-extracted dominant swatch) to copy HEX, RGB, HSL, or copy the full palette as CSS custom properties in one click.',
    },
    {
      q: 'Does it also check WCAG contrast readability?',
      a: 'Yes. Every picked color shows WCAG AA/AAA text contrast scores on both white (#FFFFFF) and black (#000000) backgrounds.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(COLOR_PICKER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={COLOR_PICKER_SEO}>{children}</ToolSeoLayout>;
}
