import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const PCT_SEO: ToolSeoConfig = {
  slug: 'percentage-calculator',
  title: 'Percentage Calculator — Marks %, Discount & % Change Calculator',
  description:
    'Instant 4-in-1 Percentage Calculator: calculate X% of Y, what percentage X is of Y, percentage increase/decrease, and retail sale discount savings in INR (₹).',
  keywords: ['percentage calculator', 'how to calculate percentage', 'marks percentage calculator', 'discount calculator inr', 'percent change'],
  applicationCategory: 'UtilitiesApplication',
  faqs: [
    {
      q: 'How do I calculate percentage marks scored in an exam?',
      a: 'Use the "X is what % of Y" card: enter your scored marks in X and maximum total marks in Y to see your exact percentage.',
    },
    {
      q: 'How does percentage increase vs decrease work?',
      a: 'Percentage Change = ((New Value − Old Value) / Old Value) × 100. A positive result shows growth; a negative result shows a percentage drop.',
    },
  ],
};

export const metadata = buildToolMetadata(PCT_SEO);

export default function PercentageCalculatorLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PCT_SEO}>{children}</ToolSeoLayout>;
}
