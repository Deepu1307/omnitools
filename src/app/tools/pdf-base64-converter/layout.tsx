import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PDF_BASE64_SEO: ToolSeoConfig = {
  slug: 'pdf-base64-converter',
  title: 'PDF to Base64 & Base64 to PDF Converter Online Free',
  description:
    'Convert PDF files to Base64 Data URIs and copy-ready HTML <iframe> embeds, or decode Base64 strings back into downloadable PDFs with live preview 100% locally.',
  keywords: [
    'pdf to base64',
    'base64 to pdf converter',
    'decode base64 to pdf online',
    'pdf base64 data uri iframe',
    'convert pdf to base64 string',
  ],
  applicationCategory: 'DeveloperApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I paste a Base64 string with or without the data:application/pdf;base64, prefix?',
      a: 'Yes. The Base64 to PDF decoder automatically strips data URI prefixes, whitespace, and line breaks, and repairs missing padding before rendering your PDF.',
    },
    {
      q: 'Are my confidential PDFs uploaded to any server?',
      a: 'Never. FileReader encoding and Uint8Array PDF decoding happen 100% inside your browser.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PDF_BASE64_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PDF_BASE64_SEO}>{children}</ToolSeoLayout>;
}
