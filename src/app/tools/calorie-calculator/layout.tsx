import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const CALORIE_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "calorie-calculator",
  title: "Daily Calorie & TDEE Macro Calculator",
  description: "Calculate your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE). Get custom calorie and protein targets for weight loss or muscle gain.",
  keywords: ["calorie calculator","tdee calculator","bmr calculator","macros calculator","calories to lose weight"],
  applicationCategory: "HealthApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Daily Calorie & TDEE Macro Calculator protect my privacy?",
    "a": "Daily Calorie & TDEE Macro Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Daily Calorie & TDEE Macro Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Daily Calorie & TDEE Macro Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(CALORIE_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={CALORIE_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
