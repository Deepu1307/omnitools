import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SHIPPING_LABEL_SEO: ToolSeoConfig = {
  slug: 'shipping-label-cropper',
  title: 'Shipping Label Cropper (Amazon, Flipkart, Meesho, Shopify 4×6 PDF)',
  description:
    'Crop multi-page A4 seller shipping label PDFs for Flipkart, Meesho, Amazon Easy Ship, and Shopify into crisp 4×6 thermal stickers or 4-labels-per-A4 sheets 100% privately.',
  keywords: [
    'flipkart label cropper',
    'meesho label cropper',
    'amazon shipping label cropper 4x6',
    'crop shipping labels batch pdf',
    '4 labels per a4 sheet cropper',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does this crop 50 or 100 Flipkart/Meesho labels in one PDF at once?',
      a: 'Yes. Upload a single multi-page seller label PDF, adjust or pick your platform preset with the live visual overlay, and every page is cropped cleanly in vector quality within seconds.',
    },
    {
      q: 'What if I use a regular A4 printer instead of a 4×6 thermal printer?',
      a: 'Select the "4 Labels per A4 Page (2×2 Sheet)" output option to neatly pack 4 cropped labels onto each A4 page and save 75% paper and ink.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SHIPPING_LABEL_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SHIPPING_LABEL_SEO}>{children}</ToolSeoLayout>;
}
