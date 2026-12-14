import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const IMAGE_BASE64_SEO: ToolSeoConfig = {
  slug: 'image-base64-converter',
  title: 'Image & SVG to Base64 Converter (HTML <img> & CSS Data URI)',
  description:
    'Convert PNG, JPG, WebP, and SVG images to Base64 Data URIs, HTML <img> tags, and CSS background-image snippets—or decode Base64 back to downloadable images locally.',
  keywords: [
    'image to base64',
    'png to base64 converter',
    'svg to base64 css data uri',
    'base64 to image online',
    'jpg to base64 data uri',
  ],
  applicationCategory: 'DeveloperApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Should I use Base64 or URL-encoded Data URI for inline SVG in CSS?',
      a: 'URL-encoded SVG Data URIs (data:image/svg+xml;utf8,...) are often 20–30% smaller than Base64 for CSS background icons. This tool generates both and compares their exact byte sizes.',
    },
    {
      q: 'Does Base64 to Image automatically detect PNG, JPG, WebP, or SVG?',
      a: 'Yes. Even without a data URI header, it inspects the Base64 magic prefix (iVBORw0 for PNG, /9j/ for JPG, UklGR for WebP, PHN2Zy for SVG) automatically.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(IMAGE_BASE64_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={IMAGE_BASE64_SEO}>{children}</ToolSeoLayout>;
}
