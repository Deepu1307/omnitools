import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const COMPRESS_PDF_SEO: ToolSeoConfig = {
  slug: "compress-pdf",
  title: "PDF Target Size Compressor (100KB / 200KB)",
  description: "Compress PDF documents to strict target file sizes (under 100KB, 200KB, or custom slider) for government job applications, exam portals (UPSC/SSC), and email attachments.",
  keywords: ["compress pdf to 100kb","pdf compressor for govt jobs","reduce pdf size online","compress pdf to 200kb","offline pdf compressor"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How do I compress a PDF under 100KB or 200KB for exam portals?",
    "a": "Pick the 100 KB Strict Portal or 200 KB Job Portal preset, click Compress PDF Now, preview the file to confirm readability, and rename before downloading."
  },
  {
    "q": "Does local PDF compression upload my documents?",
    "a": "Never. Stream optimization and PDF reconstruction execute locally in your browser with zero server uploads."
  }
],
};

export const metadata: Metadata = buildToolMetadata(COMPRESS_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={COMPRESS_PDF_SEO}>{children}</ToolSeoLayout>;
}
