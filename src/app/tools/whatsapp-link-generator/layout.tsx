import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const WHATSAPP_LINK_GENERATOR_SEO: ToolSeoConfig = {
  slug: "whatsapp-link-generator",
  title: "WhatsApp Direct Chat & QR Link Maker",
  description: "Generate instant click-to-chat WhatsApp links and counter QR codes with pre-filled customer messages for local bookings and orders.",
  keywords: ["whatsapp link generator","wa me link maker","whatsapp qr code for business","whatsapp order link"],
  applicationCategory: "BusinessApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does a wa.me WhatsApp direct chat link help small businesses?",
    "a": "Customers can tap your link or scan your QR code to open WhatsApp with your business number and a pre-filled order or appointment message without saving your number."
  },
  {
    "q": "Does LocalKit store my phone number or QR codes?",
    "a": "Never. Link encoding and QR generation happen strictly locally in your browser."
  }
],
};

export const metadata: Metadata = buildToolMetadata(WHATSAPP_LINK_GENERATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={WHATSAPP_LINK_GENERATOR_SEO}>{children}</ToolSeoLayout>;
}
