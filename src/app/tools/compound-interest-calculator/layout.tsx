import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const COMPOUND_INTEREST_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "compound-interest-calculator",
  title: "Compound Interest & SIP Calculator",
  description: "Visualize your wealth growth over time with monthly compounding, recurring contributions, and inflation adjustments.",
  keywords: ["compound interest calculator","sip calculator","investment growth calculator","future value calculator"],
  applicationCategory: "FinanceApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Compound Interest & SIP Calculator protect my privacy?",
    "a": "Compound Interest & SIP Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Compound Interest & SIP Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Compound Interest & SIP Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(COMPOUND_INTEREST_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={COMPOUND_INTEREST_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
