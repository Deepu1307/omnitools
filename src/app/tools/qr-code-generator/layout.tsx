import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const QR_CODE_GENERATOR_SEO: ToolSeoConfig = {
  slug: "qr-code-generator",
  title: "Custom QR Code Studio — URL, WiFi, vCard & Batch ZIP",
  description: "Create high-resolution custom QR codes for websites, WiFi networks (with hidden SSID support), vCard digital business cards, and Batch ZIP downloads as PNG or SVG.",
  keywords: ["qr code generator","wifi qr code","vcard qr code generator","batch qr code zip","svg qr code maker"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'USD',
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
