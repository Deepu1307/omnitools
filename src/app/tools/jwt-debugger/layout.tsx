import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const JWT_DEBUGGER_SEO: ToolSeoConfig = {
  slug: "jwt-debugger",
  title: "Private JWT Inspector & Decoder",
  description: "Decode and inspect JSON Web Tokens locally. Check header, payload claims, expiration timers, and structure without sending tokens to any server.",
  keywords: ["jwt decoder","jwt debugger","decode token","jwt expiration check","private jwt viewer"],
  applicationCategory: "SecurityApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Private JWT Inspector & Decoder protect my privacy?",
    "a": "Private JWT Inspector & Decoder processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Private JWT Inspector & Decoder completely free with no watermarks or limits?",
    "a": "Yes. You can use Private JWT Inspector & Decoder free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(JWT_DEBUGGER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={JWT_DEBUGGER_SEO}>{children}</ToolSeoLayout>;
}
