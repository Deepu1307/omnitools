import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PDF_MERGER_SEO: ToolSeoConfig = {
  slug: "pdf-merger",
  title: "PDF Merger & Combiner",
  description: "Merge multiple PDF files into a single organized document in seconds. Reorder pages with zero uploads.",
  keywords: ["merge pdf","combine pdf files","join pdfs online","merge pdf free"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does PDF Merger & Combiner protect my privacy?",
    "a": "PDF Merger & Combiner processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is PDF Merger & Combiner completely free with no watermarks or limits?",
    "a": "Yes. You can use PDF Merger & Combiner free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(PDF_MERGER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PDF_MERGER_SEO}>{children}</ToolSeoLayout>;
}
