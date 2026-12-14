import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Audio Pitch & Speed Changer (Semitones / Key) — Free Online | LocalKit',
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
  alternates: {
    canonical: 'https://localkit.online/tools/audio-pitch-changer',
  },
};

export default function AudioPitchChangerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
