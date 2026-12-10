import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const TAX_SEO: ToolSeoConfig = {
  slug: 'income-tax-calculator',
  title: 'Income Tax Calculator India (FY 2025-26) — New vs Old Regime Comparison',
  description:
    'Compare India FY 2025-26 New Tax Regime (zero tax up to ₹12.75L salaried) vs Old Tax Regime (80C, 80D, HRA) side-by-side in INR with 4% cess breakdown.',
  keywords: ['income tax calculator india', 'new vs old tax regime calculator', 'fy 2025-26 tax calculator', '12 lakh tax free calculator'],
  applicationCategory: 'FinanceApplication',
  faqs: [
    {
      q: 'How much income is tax-free under India FY 2025-26 New Regime?',
      a: 'Under the updated New Tax Regime (FY 2025-26 / AY 2026-27), resident individuals enjoy zero income tax up to ₹12,00,000 net taxable income via Section 87A rebate — effectively ₹12,75,000 gross salary after the ₹75,000 Standard Deduction.',
    },
    {
      q: 'When should I choose the Old Tax Regime?',
      a: 'Compare side-by-side here: if your combined deductions (80C ₹1.5L + HRA + Home Loan Interest + 80D + NPS) exceed roughly ₹4L–₹8L depending on salary level, the Old Regime can still beat the New Regime.',
    },
  ],
};

export const metadata = buildToolMetadata(TAX_SEO);

export default function IncomeTaxLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={TAX_SEO}>{children}</ToolSeoLayout>;
}
