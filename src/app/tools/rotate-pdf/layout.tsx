import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const ROTATE_PDF_SEO: ToolSeoConfig = {
  slug: "rotate-pdf",
  title: "Rotate PDF Pages",
  description: "Permanently rotate PDF pages 90\u00b0, 180\u00b0, or 270\u00b0 clockwise. Rotate individual pages or all pages at once with zero uploads.",
  keywords: ["rotate pdf","turn pdf pages","rotate pdf 90 degrees","rotate pdf online free"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Rotate PDF Pages protect my privacy?",
    "a": "Rotate PDF Pages processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Rotate PDF Pages completely free with no watermarks or limits?",
    "a": "Yes. You can use Rotate PDF Pages free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(ROTATE_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={ROTATE_PDF_SEO}>{children}</ToolSeoLayout>;
}
