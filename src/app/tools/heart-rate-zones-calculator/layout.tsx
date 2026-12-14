import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const HEART_RATE_SEO: ToolSeoConfig = {
  slug: 'heart-rate-zones-calculator',
  title: 'Heart Rate Zones Calculator (Karvonen & Max HR) — Free Online',
  description:
    'Calculate your 5 heart rate training zones (Zone 1–5) using Age, Resting Heart Rate (Karvonen HRR), or custom Max HR. 100% private, instant fat burn & cardio zones.',
  keywords: [
    'heart rate zones calculator',
    'karvonen heart rate calculator',
    'target heart rate calculator',
    'fat burn heart rate zone',
    'vo2 max heart rate zone',
    'sykealueet laskuri',
    'running heart rate zones',
  ],
  applicationCategory: 'HealthApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'What is the difference between Karvonen (HRR) and Standard % Max HR?',
      a: 'Standard % Max HR calculates zones directly from your Maximum Heart Rate (220 − Age). The Karvonen method factors in your Resting Heart Rate (Heart Rate Reserve = Max HR − Resting HR), giving more personalized zones for fit individuals.',
    },
    {
      q: 'Which heart rate zone is best for fat burning and endurance?',
      a: 'Zone 2 (60–70% of Max HR or HRR) is ideal for building aerobic base and maximizing fat oxidation while keeping effort sustainable.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(HEART_RATE_SEO);

export default function HeartRateZonesLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={HEART_RATE_SEO}>{children}</ToolSeoLayout>;
}
