import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const INCREASE_PDF_SIZE_SEO: ToolSeoConfig = {
  slug: 'increase-pdf-size',
  title: 'Increase PDF Size in KB & MB Online (Keep Crisp Text)',
  description:
    'Safely increase PDF file size to meet 100KB, 200KB, 500KB, 1MB, or custom minimum KB/MB limits while keeping all pages, links, and selectable vector text untouched.',
  keywords: [
    'increase pdf size',
    'increase pdf file size in kb',
    'make pdf larger mb',
    'pdf size increaser online',
    'minimum pdf size portal requirement',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Does increasing PDF file size blur or rasterize my text?',
      a: 'No. LocalKit.online preserves your original vector pages, fonts, and clickable links intact inside a valid PDF container while cleanly hitting your target KB or MB threshold.',
    },
    {
      q: 'Will every government portal and Adobe/Chrome viewer open the enlarged PDF?',
      a: 'Yes. The added padding is stored inside a standards-compliant indirect PDF stream object with updated cross-reference offsets generated cleanly in your browser.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(INCREASE_PDF_SIZE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={INCREASE_PDF_SIZE_SEO}>{children}</ToolSeoLayout>;
}
