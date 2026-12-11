import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const IMAGE_CROPPER_SEO: ToolSeoConfig = {
  slug: "image-cropper",
  title: "Social Media Image & Canvas Cropper",
  description: "Crop images to exact social aspect ratios: 1:1 (Instagram), 9:16 (Stories/Reels), 16:9 (YouTube), and custom freeform.",
  keywords: ["image cropper","crop photo for instagram","youtube thumbnail cropper","aspect ratio cutter"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Social Media Image & Canvas Cropper protect my privacy?",
    "a": "Social Media Image & Canvas Cropper processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Social Media Image & Canvas Cropper completely free with no watermarks or limits?",
    "a": "Yes. You can use Social Media Image & Canvas Cropper free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(IMAGE_CROPPER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={IMAGE_CROPPER_SEO}>{children}</ToolSeoLayout>;
}
