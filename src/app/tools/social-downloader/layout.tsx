import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SOCIAL_DOWNLOADER_SEO: ToolSeoConfig = {
  slug: "social-downloader",
  title: "Social Media Video & Post Downloader",
  description: "Download Reels, Shorts, TikTok clips, and posts from public social links in high-definition MP4 with zero watermarks.",
  keywords: ["instagram reel downloader","tiktok video download","save social video","shorts downloader","video saver online"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Social Media Video & Post Downloader protect my privacy?",
    "a": "Social Media Video & Post Downloader processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Social Media Video & Post Downloader completely free with no watermarks or limits?",
    "a": "Yes. You can use Social Media Video & Post Downloader free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(SOCIAL_DOWNLOADER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SOCIAL_DOWNLOADER_SEO}>{children}</ToolSeoLayout>;
}
