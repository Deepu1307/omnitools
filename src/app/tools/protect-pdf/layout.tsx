import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PROTECT_PDF_SEO: ToolSeoConfig = {
  slug: 'protect-pdf',
  title: 'Protect PDF with Password & Encryption Online Free',
  description:
    'Lock sensitive PDFs with strong 128-bit password encryption and control print/copy/edit permissions 100% privately inside your browser with zero file uploads.',
  keywords: [
    'protect pdf with password',
    'encrypt pdf online free',
    'lock pdf file',
    'password protect pdf privately',
    'prevent copying printing pdf',
  ],
  applicationCategory: 'SecurityApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Is my confidential PDF uploaded to encrypt it?',
      a: 'No. LocalKit.online applies standard RC4 128-bit PDF encryption right inside your browser memory. Your documents and passwords never leave your device.',
    },
    {
      q: 'What is the difference between Opening Password and Owner Password?',
      a: 'The Opening (User) Password blocks anyone from viewing the PDF without entering it. The optional Owner Password restricts printing, copying text, or modifying pages even if the viewer opens it.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PROTECT_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PROTECT_PDF_SEO}>{children}</ToolSeoLayout>;
}
