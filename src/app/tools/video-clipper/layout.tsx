import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const VIDEO_CLIPPER_SEO: ToolSeoConfig = {
  slug: "video-clipper",
  title: "Video Clipper & Trimmer",
  description: "Trim and cut MP4 and WebM videos without watermarks. Set exact start/end timestamps and export in seconds.",
  keywords: ["video cutter","trim video online","video clipper","cut mp4 free"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Video Clipper & Trimmer protect my privacy?",
    "a": "Video Clipper & Trimmer processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Video Clipper & Trimmer completely free with no watermarks or limits?",
    "a": "Yes. You can use Video Clipper & Trimmer free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(VIDEO_CLIPPER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={VIDEO_CLIPPER_SEO}>{children}</ToolSeoLayout>;
}
