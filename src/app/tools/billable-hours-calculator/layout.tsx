import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const BILLABLE_SEO: ToolSeoConfig = {
  slug: 'billable-hours-calculator',
  title: 'Billable Hours Calculator & 6-Minute Increment Chart',
  description:
    'Free billable hours calculator with live timer, 6-minute (0.1 hr) legal & 15-minute consulting increment chart, retainer balance, GST/tax, and CSV/PDF export.',
  keywords: [
    'billable hours calculator',
    'billable hour calculator',
    'calculate billable hours',
    'billable hours chart',
    '6 minute billing increment chart',
    'lawyer fee calculator',
    'consultant time tracker',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How do 6-minute (0.1 hour) legal billing increments work?',
      a: 'An hour has 60 minutes, so each tenth of an hour (0.1 hr) equals 6 minutes. For example, 1 to 6 minutes rounds up to 0.1 hrs, 15 minutes equals 0.3 hrs (18 min ceiling), and 45 minutes equals 0.8 hrs.',
    },
    {
      q: 'Can I switch between exact minutes and 15-minute consulting increments?',
      a: 'Yes. Choose 1 min (Exact), 6 min (0.1 hr Legal), or 15 min (0.25 hr Consulting) in the increment selector above the itemized entries.',
    },
    {
      q: 'Can I save recurring client timesheets without creating an account?',
      a: 'Yes. Click Save Timesheet to store client matters, rates, and entries directly in your browser localStorage for instant reuse on return visits.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(BILLABLE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={BILLABLE_SEO}>{children}</ToolSeoLayout>;
}
