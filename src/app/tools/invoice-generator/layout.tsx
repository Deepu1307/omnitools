import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const INVOICE_GENERATOR_SEO: ToolSeoConfig = {
  slug: "invoice-generator",
  title: "Instant Professional Invoice Maker",
  description: "Create, customize, and download professional client invoices and receipts with auto-calculated taxes, discounts, and print-ready PDF export.",
  keywords: ["invoice generator free","create invoice pdf","receipt maker online","freelance invoice template","bill generator"],
  applicationCategory: "BusinessApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "Can I create GST or tax-inclusive invoices in INR and other currencies?",
    "a": "Yes. INR (₹) is pre-selected by default alongside USD, EUR, GBP, and more, with customizable GST/tax percentages, discounts, and print-ready PDF export."
  },
  {
    "q": "Do I need an account to save and print invoices?",
    "a": "No signup required. Build unlimited client bills and download clean PDF invoices privately inside your browser."
  }
],
};

export const metadata: Metadata = buildToolMetadata(INVOICE_GENERATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={INVOICE_GENERATOR_SEO}>{children}</ToolSeoLayout>;
}
