import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const VOICE_NOISE_SEO: ToolSeoConfig = {
  slug: 'voice-recorder-noise-gen',
  title: 'Online Voice Recorder & White Noise / Binaural Beats Generator',
  description:
    'Record crisp microphone audio with live waveform meter and download WAV/WebM offline, or generate White/Pink/Brown noise, Rain, Ocean, and Focus Binaural Beats privately.',
  keywords: [
    'online voice recorder no upload',
    'microphone audio recorder wav',
    'white noise generator online',
    'binaural beats focus generator',
    'brown noise sleep player',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Are my voice recordings sent to any cloud server?',
      a: 'Never. Microphone capture stays strictly in browser RAM and saves directly to your device as WAV or WebM.',
    },
    {
      q: 'How do Binaural Beats work in headphones?',
      a: 'Your left and right ears hear slightly different pure sine frequencies (for example 200 Hz left and 240 Hz right), creating a gentle 40 Hz Gamma focus beat inside your auditory cortex.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(VOICE_NOISE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={VOICE_NOISE_SEO}>{children}</ToolSeoLayout>;
}
