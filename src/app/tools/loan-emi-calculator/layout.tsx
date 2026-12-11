import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const LOAN_EMI_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "loan-emi-calculator",
  title: "Loan, EMI, Interest & Loan-to-Loan Calculator",
  description: "Free Basic & Advanced Loan EMI Calculator. Calculate monthly EMI, flat vs reducing balance, prepayments, amortization schedule, and Loan-to-Loan refinance savings privately in your browser.",
  keywords: [
    'emi calculator',
    'loan calculator',
    'loan to loan calculator',
    'loan comparison calculator',
    'balance transfer calculator',
    'home loan emi calculator',
    'loan prepayment calculator',
    'flat vs reducing rate calculator',
    'amortization schedule',
  ],
  applicationCategory: "FinanceApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Loan, EMI, Interest & Loan-to-Loan Calculator protect my privacy?",
    "a": "Loan, EMI, Interest & Loan-to-Loan Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Loan, EMI, Interest & Loan-to-Loan Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Loan, EMI, Interest & Loan-to-Loan Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(LOAN_EMI_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={LOAN_EMI_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
