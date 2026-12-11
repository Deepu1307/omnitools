import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const UNIT_CONVERTER_SEO: ToolSeoConfig = {
  slug: "unit-converter",
  title: "Instant Universal Unit Converter",
  description: "Lightning-fast converter for length, weight, temperature, digital data (MB/GB), speed, and area with live conversions.",
  keywords: ["unit converter","kg to lbs","cm to inches","celsius to fahrenheit","data storage converter"],
  applicationCategory: "FinanceApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Instant Universal Unit Converter protect my privacy?",
    "a": "Instant Universal Unit Converter processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Instant Universal Unit Converter completely free with no watermarks or limits?",
    "a": "Yes. You can use Instant Universal Unit Converter free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(UNIT_CONVERTER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={UNIT_CONVERTER_SEO}>{children}</ToolSeoLayout>;
}
