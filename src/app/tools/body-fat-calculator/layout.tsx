import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const BODY_FAT_SEO: ToolSeoConfig = {
  slug: 'body-fat-calculator',
  title: 'Body Fat Percentage & Lean Mass Calculator (US Navy)',
  description:
    'Estimate your body fat percentage, lean muscle mass, fat mass, and waist-to-height ratio privately using the US Navy circumference method in cm/kg or inches/lbs.',
  keywords: [
    'body fat calculator',
    'us navy body fat percentage',
    'lean body mass calculator',
    'waist to height ratio calculator',
  ],
  applicationCategory: 'HealthApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How accurate is the US Navy body fat formula?',
      a: 'The US Navy method estimates body fat typically within 3%–4% using height, neck, waist (and hips for women) circumference measurements when taken with a level tape measure.',
    },
    {
      q: 'Do my body measurements sync across LocalKit calculators?',
      a: 'Yes, locally inside your browser only. Height, weight, gender, and preferred metric/imperial units sync via browser localStorage without sending anything to any server.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(BODY_FAT_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={BODY_FAT_SEO}>{children}</ToolSeoLayout>;
}
