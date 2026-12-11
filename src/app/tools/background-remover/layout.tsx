import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const BACKGROUND_REMOVER_SEO: ToolSeoConfig = {
  slug: "background-remover",
  title: "Instant Background Remover",
  description: "Remove background from photos and create transparent PNGs directly in your browser. No signup, no watermark.",
  keywords: ["remove background","transparent png","bg remover free","photo cutout"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "Why does Edge Flood-Fill preserve subject hair and clothes better?",
    "a": "Edge Flood-Fill only erases connected backdrop pixels starting from the outer edges or clicked point instead of globally deleting similar colors inside the subject."
  },
  {
    "q": "Can I crop out surrounding desk or table background first?",
    "a": "Yes. Use Step 1 Crop / Clip to frame your subject tightly, apply the clip, then remove the backdrop and refine edges with Erase and Restore brushes."
  }
],
};

export const metadata: Metadata = buildToolMetadata(BACKGROUND_REMOVER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={BACKGROUND_REMOVER_SEO}>{children}</ToolSeoLayout>;
}
