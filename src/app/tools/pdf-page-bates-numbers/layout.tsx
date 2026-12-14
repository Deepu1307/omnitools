import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PDF_NUMBERING_SEO: ToolSeoConfig = {
  slug: 'pdf-page-bates-numbers',
  title: 'Add Page Numbers & Legal Bates Numbering to PDF Online Free',
  description:
    'Stamp crisp vector page numbers (Page 1 of N, 1/N, Roman numerals) or legal Bates numbers (EXH-000001) on any corner of your PDF 100% locally in your browser.',
  keywords: [
    'add page numbers to pdf online',
    'bates numbering pdf free',
    'pdf page number stamp',
    'legal bates stamp pdf browser',
    'page x of y pdf tool',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'What is Legal Bates Numbering used for?',
      a: 'Law firms, real estate teams, and audit departments use sequential Bates numbers (such as EXH-000001, EXH-000002...) to uniquely identify every single page across discovery bundles and multi-document exhibits.',
    },
    {
      q: 'Can I skip stamping the cover page and pick a custom corner?',
      a: 'Yes. Toggle "Skip Page 1 (Cover Sheet)" and choose any of 6 top or bottom header/footer positions with custom font, size, color, and edge margin.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PDF_NUMBERING_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PDF_NUMBERING_SEO}>{children}</ToolSeoLayout>;
}
