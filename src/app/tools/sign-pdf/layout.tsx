import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SIGN_PDF_SEO: ToolSeoConfig = {
  slug: "sign-pdf",
  title: "Sign PDF Document Free",
  description: "Sign PDF contracts, agreements, and forms by drawing your signature. 100% private e-signatures with zero server uploads.",
  keywords: ["sign pdf online free","sign contract pdf","e-signature pdf","free pdf signature"],
  applicationCategory: "UtilitiesApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Sign PDF Document Free protect my privacy?",
    "a": "Sign PDF Document Free processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Sign PDF Document Free completely free with no watermarks or limits?",
    "a": "Yes. You can use Sign PDF Document Free free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(SIGN_PDF_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SIGN_PDF_SEO}>{children}</ToolSeoLayout>;
}
