import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const GST_CALC_SEO: ToolSeoConfig = {
  slug: 'gst-calculator',
  title: 'GST Calculator India — Add or Remove GST (CGST, SGST, IGST)',
  description:
    'Free online GST Calculator for India in INR (₹). Calculate Exclusive (Add GST) or Inclusive (Remove GST) across 5%, 12%, 18%, and 28% tax slabs with CGST + SGST breakup.',
  keywords: ['gst calculator', 'gst calculator india', 'remove gst from total', 'cgst sgst igst calculator', '18 percent gst calculator'],
  applicationCategory: 'FinanceApplication',
  faqs: [
    {
      q: 'What is the formula for GST Exclusive vs GST Inclusive?',
      a: 'To add GST (Exclusive): GST = Base Amount × (Rate / 100). To extract GST from a GST-inclusive price: Base = Total / (1 + Rate / 100), and GST = Total − Base.',
    },
    {
      q: 'How is GST split between CGST, SGST, and IGST?',
      a: 'For intra-state supplies, total GST splits 50/50 into Central GST (CGST) and State GST (SGST). For inter-state supplies, the entire tax is charged as Integrated GST (IGST).',
    },
  ],
};

export const metadata = buildToolMetadata(GST_CALC_SEO);

export default function GstCalculatorLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={GST_CALC_SEO}>{children}</ToolSeoLayout>;
}
