import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const ENCODER_HASH_SEO: ToolSeoConfig = {
  slug: 'encoder-hash',
  title: 'Base64, URL Encoder/Decoder & SHA-256 Hash Generator',
  description:
    'UTF-8 safe Base64 encode/decode, URL query string encode/decode, and native Web Crypto SHA-1, SHA-256, SHA-384, and SHA-512 hash generator locally in browser.',
  keywords: ['base64 encode decode', 'url encoder decoder', 'sha256 hash generator', 'crypto hash tool'],
  applicationCategory: 'DeveloperApplication',
  faqs: [
    {
      q: 'Does the Base64 encoder support UTF-8 / Hindi / Emoji characters?',
      a: 'Yes. We encode strings via TextEncoder UTF-8 byte arrays before converting to Base64 so international characters never trigger btoa Latin1 errors.',
    },
    {
      q: 'How are SHA-256 and SHA-512 hashes generated?',
      a: 'Hashes are calculated locally using your browser’s built-in Web Crypto API (`crypto.subtle.digest`) without sending inputs over any network.',
    },
  ],
};

export const metadata = buildToolMetadata(ENCODER_HASH_SEO);

export default function EncoderHashLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={ENCODER_HASH_SEO}>{children}</ToolSeoLayout>;
}
