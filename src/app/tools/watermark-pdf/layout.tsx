import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const WATERMARK_PDF_SEO: ToolSeoConfig = {
  slug: "watermark-pdf",
  title: "Watermark PDF Tool",
  description: "Stamp custom text watermarks like CONFIDENTIAL, DRAFT, or your company name across PDF pages with custom opacity and angle.",
  keywords: ["watermark pdf","add watermark to pdf","stamp pdf confidential","protect pdf copyright"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Watermark PDF Tool protect my privacy?",
    "a": "Watermark PDF Tool processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Watermark PDF Tool completely free with no watermarks or limits?",
    "a": "Yes. You can use Watermark PDF Tool free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(WATERMARK_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={WATERMARK_PDF_SEO}>{children}</ToolSeoLayout>;
}
