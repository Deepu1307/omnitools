import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const WORD_COUNTER_SEO: ToolSeoConfig = {
  slug: "word-counter",
  title: "Smart Word Counter & Text Formatter",
  description: "Real-time word, character, and sentence counter with reading time estimate, text case converters, and social media character limits.",
  keywords: ["word counter","character count","case converter","title case online","twitter character counter"],
  applicationCategory: "textApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Smart Word Counter & Text Formatter protect my privacy?",
    "a": "Smart Word Counter & Text Formatter processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Smart Word Counter & Text Formatter completely free with no watermarks or limits?",
    "a": "Yes. You can use Smart Word Counter & Text Formatter free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(WORD_COUNTER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={WORD_COUNTER_SEO}>{children}</ToolSeoLayout>;
}
