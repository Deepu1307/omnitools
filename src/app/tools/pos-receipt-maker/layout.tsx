import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const POS_RECEIPT_SEO: ToolSeoConfig = {
  slug: 'pos-receipt-maker',
  title: 'POS Receipt & Restaurant Thermal Bill Maker (58mm / 80mm / A4)',
  description:
    'Create clean restaurant, cafe, and retail POS thermal receipts with GST summary, table number, cash/return math, saved shop profile, and 58mm, 80mm, A5, A4, or custom print sizes.',
  keywords: [
    'thermal receipt maker 80mm 58mm',
    'restaurant pos bill generator',
    'gst summary thermal bill maker',
    'local shop receipt printer online',
    'free pos invoice thermal pdf',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'INR',
  faqs: [
    {
      q: 'Does this support both 58mm and 80mm thermal receipt printers?',
      a: 'Yes. Pick 58mm (2-inch), 80mm (3-inch), A5, A4, or any custom millimeter width. Both the live preview, browser Print (@page size), and downloaded PDF adapt automatically.',
    },
    {
      q: 'Can I save my restaurant or shop details so I do not have to retype them?',
      a: 'Yes. Your shop name, address, GSTIN, phone numbers, and cashier name are saved locally in your browser and auto-increment the Bill Number on each new bill.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(POS_RECEIPT_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={POS_RECEIPT_SEO}>{children}</ToolSeoLayout>;
}
