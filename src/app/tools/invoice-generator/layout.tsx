import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const INVOICE_GENERATOR_SEO: ToolSeoConfig = {
  slug: 'invoice-generator',
  title: 'Free Invoice Generator — Saved Business Profile, Paper Size & GST PDF',
  description:
    'Create & preview GST invoices and receipts with saved business profiles, custom logo, A4 / Letter / A5 / 80mm paper sizes, UPI Payment QR, and instant PDF download.',
  keywords: [
    'invoice generator free',
    'gst invoice maker online',
    'create invoice pdf',
    'save business details invoice generator',
    'a4 80mm receipt maker',
    'freelance invoice template',
    'upi qr invoice maker',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'INR',
  faqs: [
    {
      q: 'Can I save my company logo, GSTIN, and address so I do not retype them every time?',
      a: 'Yes. Click Save Business Profile to store one or multiple business profiles (logo, GSTIN/Tax ID, address, bank/UPI details, default tax rate, and brand color) locally inside your browser.',
    },
    {
      q: 'Which paper sizes and PDF export options are supported?',
      a: 'Switch between A4 (210×297 mm), US Letter (8.5×11 in), A5 Compact, and 80mm POS Receipt in Portrait or Landscape. You can preview the generated PDF before downloading with a custom filename.',
    },
    {
      q: 'How does the UPI / Payment QR code on the invoice work?',
      a: 'Enter your UPI ID (e.g. business@upi) or payment link to automatically embed a crisp scannable QR code on the invoice and exported PDF, pre-filled with the final balance due.',
    },
    {
      q: 'Are invoices, client contacts, or tax numbers uploaded to any server?',
      a: 'Never. Saved business profiles, client records, QR codes, and PDF generation run 100% locally in your browser memory and localStorage.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(INVOICE_GENERATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={INVOICE_GENERATOR_SEO}>{children}</ToolSeoLayout>;
}
