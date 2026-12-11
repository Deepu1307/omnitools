import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PASSWORD_GENERATOR_SEO: ToolSeoConfig = {
  slug: "password-generator",
  title: "Secure Password & Passphrase Generator",
  description: "Generate cryptographically strong random passwords and multi-word passphrases with entropy score and crack-time estimation.",
  keywords: ["password generator","strong password maker","diceware passphrase generator","password entropy"],
  applicationCategory: "SecurityApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Secure Password & Passphrase Generator protect my privacy?",
    "a": "Secure Password & Passphrase Generator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Secure Password & Passphrase Generator completely free with no watermarks or limits?",
    "a": "Yes. You can use Secure Password & Passphrase Generator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(PASSWORD_GENERATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PASSWORD_GENERATOR_SEO}>{children}</ToolSeoLayout>;
}
