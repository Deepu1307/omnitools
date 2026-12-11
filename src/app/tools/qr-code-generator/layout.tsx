import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const QR_CODE_GENERATOR_SEO: ToolSeoConfig = {
  slug: "qr-code-generator",
  title: "Custom QR Code Studio",
  description: "Create high-resolution custom QR codes for websites, WiFi networks, vCards, and text. Download as PNG or SVG.",
  keywords: ["qr code generator","free qr code","wifi qr code","custom color qr code","svg qr code"],
  applicationCategory: "consumerApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Custom QR Code Studio protect my privacy?",
    "a": "Custom QR Code Studio processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Custom QR Code Studio completely free with no watermarks or limits?",
    "a": "Yes. You can use Custom QR Code Studio free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(QR_CODE_GENERATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={QR_CODE_GENERATOR_SEO}>{children}</ToolSeoLayout>;
}
