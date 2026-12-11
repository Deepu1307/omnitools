import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PROFIT_MARGIN_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "profit-margin-calculator",
  title: "Profit Margin & Markup Calculator",
  description: "Calculate gross profit, profit margin percentage, markup rate, and retail sales price for shops, freelancers, and e-commerce sellers.",
  keywords: ["profit margin calculator","markup calculator","retail pricing calculator","gross profit margin"],
  applicationCategory: "BusinessApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Profit Margin & Markup Calculator protect my privacy?",
    "a": "Profit Margin & Markup Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Profit Margin & Markup Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Profit Margin & Markup Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(PROFIT_MARGIN_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PROFIT_MARGIN_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
