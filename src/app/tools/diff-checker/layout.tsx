import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const DIFF_CHECKER_SEO: ToolSeoConfig = {
  slug: "diff-checker",
  title: "Text & Document Diff Checker",
  description: "Compare two text drafts, contracts, or code snippets side-by-side. Highlights exact additions, deletions, and modifications.",
  keywords: ["diff checker","compare text","text difference finder","document comparison online"],
  applicationCategory: "textApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Text & Document Diff Checker protect my privacy?",
    "a": "Text & Document Diff Checker processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Text & Document Diff Checker completely free with no watermarks or limits?",
    "a": "Yes. You can use Text & Document Diff Checker free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(DIFF_CHECKER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={DIFF_CHECKER_SEO}>{children}</ToolSeoLayout>;
}
