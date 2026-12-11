import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const AGE_SEO: ToolSeoConfig = {
  slug: 'age-calculator',
  title: 'Exact Age Calculator — Age by Date of Birth & Birthday Countdown',
  description:
    'Calculate your exact chronological age in years, months, days, live seconds, compare two birthdates, check 10,000-day milestones, and save family birthday countdowns privately.',
  keywords: [
    'age calculator',
    'date of birth calculator',
    'exact age calculator',
    'how old am i',
    'days until birthday',
    'age difference calculator',
    'life milestones',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How is exact chronological age calculated across leap years?',
      a: 'Exact age counts full calendar years and months from your date of birth to the target date, automatically accounting for 28-, 29-, 30-, and 31-day months as well as February 29 leap years.',
    },
    {
      q: 'Can I compare the age gap between two people?',
      a: 'Yes. Switch to the Compare Two Ages mode to find the exact years, months, days, and total days difference between any two dates of birth.',
    },
    {
      q: 'Are saved family birthdays uploaded anywhere?',
      a: 'No. Your saved birthday countdown list stays strictly in your own browser localStorage and never leaves your device.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(AGE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={AGE_SEO}>{children}</ToolSeoLayout>;
}
