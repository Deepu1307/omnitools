import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const DOC_SCANNER_SEO: ToolSeoConfig = {
  slug: "doc-scanner",
  title: "Document Scanner & PDF Enhancer",
  description: "Turn photos of paper receipts, IDs, and notes into clean, high-contrast black-and-white scanned documents and downloadable PDFs.",
  keywords: ["online doc scanner","scan document to pdf","free document scanner","receipt scanner online"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Document Scanner & PDF Enhancer protect my privacy?",
    "a": "Document Scanner & PDF Enhancer processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Document Scanner & PDF Enhancer completely free with no watermarks or limits?",
    "a": "Yes. You can use Document Scanner & PDF Enhancer free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(DOC_SCANNER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={DOC_SCANNER_SEO}>{children}</ToolSeoLayout>;
}
