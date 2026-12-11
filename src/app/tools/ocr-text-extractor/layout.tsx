import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const OCR_TEXT_EXTRACTOR_SEO: ToolSeoConfig = {
  slug: "ocr-text-extractor",
  title: "OCR Document & Image Text Scanner",
  description: "Extract text from scanned contracts, screenshots, photos, and book pages using client-side AI OCR. Export to TXT or searchable PDF with zero server uploads.",
  keywords: ["ocr text extractor","image to text","extract text from photo","client-side ocr","scanned document to text","free ocr online"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does OCR Document & Image Text Scanner protect my privacy?",
    "a": "OCR Document & Image Text Scanner processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is OCR Document & Image Text Scanner completely free with no watermarks or limits?",
    "a": "Yes. You can use OCR Document & Image Text Scanner free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(OCR_TEXT_EXTRACTOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={OCR_TEXT_EXTRACTOR_SEO}>{children}</ToolSeoLayout>;
}
