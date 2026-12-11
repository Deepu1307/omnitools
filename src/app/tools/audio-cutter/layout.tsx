import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const AUDIO_CUTTER_SEO: ToolSeoConfig = {
  slug: 'audio-cutter',
  title: 'Audio Cutter, Speed & Fade Trimmer Online (No Upload)',
  description:
    'Trim MP3, WAV, M4A, and OGG audio clips visually in your browser with waveform selection, speed control, fade in/out, volume boost, and WAV export.',
  keywords: [
    'audio cutter online',
    'mp3 trimmer no upload',
    'cut audio clip wav',
    'audio speed and fade trimmer',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Are large podcasts or voice recordings uploaded to a server?',
      a: 'No. Audio decoding, trimming, fading, and resampling run locally inside your browser using the Web Audio API.',
    },
    {
      q: 'What export format does the trimmer produce?',
      a: 'LocalKit renders uncompressed 16-bit stereo/mono PCM WAV files so your cut clip retains maximum fidelity without re-encoding artifacts.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(AUDIO_CUTTER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={AUDIO_CUTTER_SEO}>{children}</ToolSeoLayout>;
}
