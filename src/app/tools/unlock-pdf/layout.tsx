import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const UNLOCK_PDF_SEO: ToolSeoConfig = {
  slug: 'unlock-pdf',
  title: 'Unlock PDF Online Free — Remove Password from e-Aadhaar & Bank PDFs',
  description:
    'Remove known passwords from encrypted PDFs (such as bank statements and e-Aadhaar PDFs) cleanly inside your browser without uploading sensitive files.',
  keywords: ['unlock pdf online free', 'remove pdf password', 'unlock bank statement pdf', 'unlock e aadhaar pdf private'],
  applicationCategory: 'SecurityApplication',
  faqs: [
    {
      q: 'Can this tool unlock my password-protected PDF without knowing the password?',
      a: 'No. For legal and cryptographic security, you must enter the correct opening password once (for example, your Aadhaar PIN or DOB code). Once opened in your browser, we export an unlocked copy without the password.',
    },
    {
      q: 'Is my bank statement or Aadhaar PDF uploaded anywhere?',
      a: 'Never. Decryption and rebuilding happen 100% inside your browser RAM using PDF.js and pdf-lib.',
    },
  ],
};

export const metadata = buildToolMetadata(UNLOCK_PDF_SEO);

export default function UnlockPdfLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={UNLOCK_PDF_SEO}>{children}</ToolSeoLayout>;
}
