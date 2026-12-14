import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Heart Rate Zones Calculator (Karvonen & Max HR) — Free Online | LocalKit',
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
  alternates: {
    canonical: 'https://localkit.online/tools/heart-rate-zones-calculator',
  },
};

export default function HeartRateZonesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
