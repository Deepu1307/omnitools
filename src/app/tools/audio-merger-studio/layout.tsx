import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const AUDIO_STUDIO_SEO: ToolSeoConfig = {
  slug: 'audio-merger-studio',
  title: 'Audio Merger, Volume Booster, Bass EQ & Speed Changer Online',
  description:
    'Join multiple MP3/WAV tracks with smooth crossfade, boost volume up to 300%, enhance bass & 3-band EQ, change speed, normalize loudness, and trim silence 100% offline.',
  keywords: [
    'merge audio files online',
    'mp3 volume booster online',
    'bass booster audio equalizer',
    'crossfade audio songs',
    'audio speed pitch changer browser',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I merge multiple MP3 or WAV clips with a smooth DJ crossfade?',
      a: 'Yes. Drop 2 or more audio files, reorder them with Up/Down controls, and set a 0 to 5 second crossfade overlap so tracks blend seamlessly.',
    },
    {
      q: 'Does boosting volume or bass distort my audio?',
      a: 'Enable Auto Normalize Loudness (-1 dB Peak) to safely maximize quiet recordings while preventing digital clipping.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(AUDIO_STUDIO_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={AUDIO_STUDIO_SEO}>{children}</ToolSeoLayout>;
}
