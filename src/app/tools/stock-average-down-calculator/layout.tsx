import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const STOCK_AVERAGE_DOWN_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "stock-average-down-calculator",
  title: "Stock Average Down & Position Calculator",
  description: "Calculate your new weighted average share price when buying stock dips and crypto pullbacks with exact breakeven target.",
  keywords: ["stock average calculator","average down calculator","crypto average price","share price average"],
  applicationCategory: "FinanceApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Stock Average Down & Position Calculator protect my privacy?",
    "a": "Stock Average Down & Position Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Stock Average Down & Position Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Stock Average Down & Position Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(STOCK_AVERAGE_DOWN_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={STOCK_AVERAGE_DOWN_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
