import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SLEEP_SEO: ToolSeoConfig = {
  slug: 'sleep-calculator',
  title: 'Sleep Cycle & Bedtime Calculator (90-Min REM Cycles)',
  description:
    'Find the best time to go to bed or set your morning alarm around complete 90-minute sleep cycles and your personal fall-asleep time.',
  keywords: [
    'sleep calculator',
    'bedtime calculator',
    'sleep cycle calculator',
    'what time should i wake up',
  ],
  applicationCategory: 'HealthApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Why calculate sleep in 90-minute cycles?',
      a: 'A full human sleep cycle averages around 90 minutes across light, deep, and REM stages. Waking between cycles rather than mid-deep sleep significantly reduces morning grogginess.',
    },
    {
      q: 'How many sleep cycles should adults target?',
      a: 'Most adults feel best with 5 to 6 complete cycles per night, equal to 7.5 to 9 hours of actual sleep plus 10–20 minutes to fall asleep.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SLEEP_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SLEEP_SEO}>{children}</ToolSeoLayout>;
}
