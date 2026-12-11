import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PDF_SPLITTER_SEO: ToolSeoConfig = {
  slug: "pdf-splitter",
  title: "PDF Splitter & Page Extractor",
  description: "Extract specific pages or split PDF documents into smaller files directly on your device. Fast, safe, and private.",
  keywords: ["split pdf","extract pdf pages","separate pdf pages","cut pdf online"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How do I extract specific pages from a PDF without uploading it?",
    "a": "Drop your PDF, type page ranges like 1-3 or 2, 5, 8, click Extract Pages, preview the output, and save directly inside your browser."
  },
  {
    "q": "Is splitting a PDF on LocalKit safe for confidential bank or ID files?",
    "a": "Yes. Page extraction uses client-side PDF-lib entirely in device memory, so zero bytes ever leave your computer or phone."
  }
],
};

export const metadata: Metadata = buildToolMetadata(PDF_SPLITTER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PDF_SPLITTER_SEO}>{children}</ToolSeoLayout>;
}
