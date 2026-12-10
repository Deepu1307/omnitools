import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const FAVICON_SEO: ToolSeoConfig = {
  slug: 'favicon-generator',
  title: 'Favicon & App Icon Pack Generator — 16×16, 32×32, 180×180 & 512×512',
  description:
    'Generate crisp website Favicons and PWA App Icons (16×16, 32×32, Apple Touch 180×180, 192×192, 512×512) from a logo image or custom monogram badge with ready HTML tags.',
  keywords: ['favicon generator', 'apple touch icon generator', 'pwa icon generator', 'create website favicon 32x32'],
  applicationCategory: 'MultimediaApplication',
  faqs: [
    {
      q: 'Which icon sizes do modern websites and PWAs need?',
      a: 'Most sites use 16×16 and 32×32 browser tab favicons, 180×180 for iOS Apple Touch icons, and 192×192 plus 512×512 for Android/Chrome PWA manifests.',
    },
    {
      q: 'Can I make a clean favicon without uploading a logo?',
      a: 'Yes! Enter 1–2 initials or an emoji, pick background and text colors, and adjust corner radius to generate all icon sizes immediately.',
    },
  ],
};

export const metadata = buildToolMetadata(FAVICON_SEO);

export default function FaviconGeneratorLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={FAVICON_SEO}>{children}</ToolSeoLayout>;
}
