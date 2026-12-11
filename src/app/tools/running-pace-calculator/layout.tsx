import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PACE_SEO: ToolSeoConfig = {
  slug: 'running-pace-calculator',
  title: 'Running Pace, Race Split & Heart Rate Zone Calculator',
  description:
    'Calculate per-kilometer and per-mile running pace, speed (km/h & mph), projected 5K/10K/Half/Marathon finish times, and 5 heart rate training zones.',
  keywords: [
    'running pace calculator',
    'marathon pace chart',
    '5k 10k split calculator',
    'heart rate training zones calculator',
  ],
  applicationCategory: 'HealthApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How are max heart rate and zones calculated?',
      a: 'Maximum heart rate uses the Tanaka formula (208 - 0.7 x age), divided into 5 percentage intensity zones from Recovery (50-60%) up to VO2 Max (90-100%).',
    },
    {
      q: 'Can I switch between kilometers and miles?',
      a: 'Yes. Toggle km or miles anytime — both per-km and per-mile pace readouts plus speed in km/h and mph update live.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PACE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PACE_SEO}>{children}</ToolSeoLayout>;
}
