import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const FILE_BASE64_SEO: ToolSeoConfig = {
  slug: 'file-base64-validator',
  title: 'MP3 / File to Base64 & Base64 Validator / Debugger Online',
  description:
    'Encode MP3, WAV, font, or ZIP files into Base64 Data URIs (with HTML <audio> embeds), or validate, auto-repair URL-safe padding, and decode Base64 strings offline.',
  keywords: [
    'mp3 to base64',
    'file to base64 online',
    'base64 validator online',
    'repair invalid base64 padding',
    'audio base64 html tag',
  ],
  applicationCategory: 'DeveloperApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'What does the Base64 Validator check and repair?',
      a: 'It checks alphabet validity, detects URL-safe (- and _) characters, fixes missing = padding, strips accidental whitespace or data URI prefixes, and verifies exact decoded byte length.',
    },
    {
      q: 'Can I convert an MP3 or WAV into an HTML5 <audio> Base64 snippet?',
      a: 'Yes. Upload any audio file to preview playback and copy the ready-to-paste <audio controls src="data:audio/..."></audio> tag.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(FILE_BASE64_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={FILE_BASE64_SEO}>{children}</ToolSeoLayout>;
}
