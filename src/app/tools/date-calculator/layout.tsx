import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const DATE_CALC_SEO: ToolSeoConfig = {
  slug: 'date-calculator',
  title: 'Date Difference & Working Days Calculator — Count Days Between Dates',
  description:
    'Calculate exact calendar days, weeks, months, and business working days (excluding weekends) between two dates, or add/subtract days to find future deadlines.',
  keywords: ['date difference calculator', 'days between two dates', 'working days calculator', 'add days to date'],
  applicationCategory: 'UtilitiesApplication',
  faqs: [
    {
      q: 'How are working days counted between two dates?',
      a: 'LocalKit iterates day-by-day between the start and end dates and skips Saturdays and Sundays to return exact Monday–Friday business days.',
    },
    {
      q: 'Can I calculate contract notice periods or delivery dates?',
      a: 'Yes! Use the Add / Subtract Days calculator to find the exact future or past calendar date after N days or weeks.',
    },
  ],
};

export const metadata = buildToolMetadata(DATE_CALC_SEO);

export default function DateCalculatorLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={DATE_CALC_SEO}>{children}</ToolSeoLayout>;
}
