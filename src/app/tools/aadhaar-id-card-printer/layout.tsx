import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const AADHAAR_SEO: ToolSeoConfig = {
  slug: 'aadhaar-id-card-printer',
  title: 'Aadhaar & ID Card Print Maker (Both Sides on A4)',
  description:
    'Upload password-protected e-Aadhaar PDF or ID photos (Front & Back). Auto-crops both sides to standard CR80 wallet size (85.6 × 54 mm) on an A4 print sheet 100% locally.',
  keywords: [
    'aadhaar print online',
    'aadhaar card both side print',
    'print e aadhaar pdf on a4',
    'id card front back print a4',
    'pan card print maker',
    'aadhaar crop for print',
    'cr80 pvc id card size in mm',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'INR',
  faqs: [
    {
      q: 'What is the password to open an e-Aadhaar PDF?',
      a: 'The e-Aadhaar PDF password is 8 characters: the first 4 letters of your name in CAPITAL letters followed by your 4-digit Year of Birth (for example: DEED1998).',
    },
    {
      q: 'What is the standard wallet ID / PVC card print size?',
      a: 'Standard Aadhaar, PAN, Voter ID, and PVC cards follow the ISO/IEC 7810 ID-1 (CR80) size of 85.6 × 54 mm, formatted automatically on this A4 sheet for clean cutting and lamination.',
    },
    {
      q: 'Is my Aadhaar PDF or ID card image uploaded to any server?',
      a: 'Never. PDF unlocking, cropping, brightness enhancements, and A4 sheet generation run 100% inside your browser memory with zero network uploads.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(AADHAAR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={AADHAAR_SEO}>{children}</ToolSeoLayout>;
}
