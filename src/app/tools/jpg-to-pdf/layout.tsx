import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const JPG_TO_PDF_SEO: ToolSeoConfig = {
  slug: "jpg-to-pdf",
  title: "JPG to PDF Converter",
  description: "Convert JPG, PNG, and WebP images into a clean, combined PDF document with custom margins, A4 sizing, and orientation.",
  keywords: ["jpg to pdf","image to pdf","convert photos to pdf","combine images into pdf"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does JPG to PDF Converter protect my privacy?",
    "a": "JPG to PDF Converter processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is JPG to PDF Converter completely free with no watermarks or limits?",
    "a": "Yes. You can use JPG to PDF Converter free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(JPG_TO_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={JPG_TO_PDF_SEO}>{children}</ToolSeoLayout>;
}
