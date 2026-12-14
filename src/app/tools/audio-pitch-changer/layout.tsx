import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const AUDIO_PITCH_SEO: ToolSeoConfig = {
  slug: 'audio-pitch-changer',
  title: 'Audio Pitch & Speed Changer (Semitones / Key) — Free Online',
  description:
    'Change audio pitch in semitones (-12 to +12) and playback speed online. 100% private browser processing with live preview and WAV download. No uploads.',
  keywords: [
    'audio pitch changer',
    'change song key online',
    'hạ tone online',
    'audio speed changer',
    'mp3 pitch shifter',
    'karaoke key changer',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How do I lower or raise the key of a song for karaoke?',
      a: 'Upload your MP3, WAV, or M4A file, drag the Pitch (Semitones) slider down (e.g. -2) to lower the key or up (e.g. +2) to raise it, preview live, and click Export WAV.',
    },
    {
      q: 'Are my audio files uploaded to a server?',
      a: 'No. All audio decoding, pitch shifting, and WAV rendering happen 100% locally in your browser using the Web Audio API.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(AUDIO_PITCH_SEO);

export default function AudioPitchChangerLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={AUDIO_PITCH_SEO}>{children}</ToolSeoLayout>;
}
