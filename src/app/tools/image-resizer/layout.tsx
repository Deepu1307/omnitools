import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const IMAGE_RESIZER_SEO: ToolSeoConfig = {
  slug: "image-resizer",
  title: "Image Resizer & Compressor",
  description: "Resize, compress, and convert PNG, JPG, and WebP images instantly in your browser with zero quality loss and 100% privacy.",
  keywords: ["image resizer","compress image","convert webp to png","reduce photo size","client-side photo editor"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Image Resizer & Compressor protect my privacy?",
    "a": "Image Resizer & Compressor processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Image Resizer & Compressor completely free with no watermarks or limits?",
    "a": "Yes. You can use Image Resizer & Compressor free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(IMAGE_RESIZER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={IMAGE_RESIZER_SEO}>{children}</ToolSeoLayout>;
}
