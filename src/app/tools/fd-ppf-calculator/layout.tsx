import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const FD_PPF_SEO: ToolSeoConfig = {
  slug: 'fd-ppf-calculator',
  title: 'FD, RD & PPF Calculator (India) — Bank Maturity & Interest Estimator',
  description:
    'Calculate Fixed Deposit (FD) quarterly compounding maturity, Recurring Deposit (RD) interest, and 15-year tax-free Public Provident Fund (PPF) wealth in INR (₹).',
  keywords: ['fd calculator india', 'rd calculator', 'ppf calculator 15 years', 'fixed deposit interest calculator inr'],
  applicationCategory: 'FinanceApplication',
  faqs: [
    {
      q: 'How do Indian banks compound Fixed Deposit (FD) interest?',
      a: 'Most Indian scheduled banks (SBI, HDFC, ICICI, etc.) compound Cumulative FD interest quarterly: A = P × (1 + r / 4)^(4 × t).',
    },
    {
      q: 'How is PPF interest calculated in India?',
      a: 'PPF compounds annually with a 15-year initial lock-in under Section 80C/EEE tax exemption (annual deposit limits from ₹500 up to ₹1,50,000).',
    },
  ],
};

export const metadata = buildToolMetadata(FD_PPF_SEO);

export default function FdPpfLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={FD_PPF_SEO}>{children}</ToolSeoLayout>;
}
