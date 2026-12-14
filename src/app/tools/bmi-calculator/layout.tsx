import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const BMI_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "bmi-calculator",
  title: "BMI Calculator — Healthy & Fit Weight Tracker (Metric & US)",
  description: "Check your Body Mass Index (BMI), healthy weight target range, and track weight progress over time with our free, private BMI weight tracker calculator.",
  keywords: ["bmi calculator","bmi calculator healthy and fit","bmi calculator weight tracker","body mass index","ideal weight calculator","healthy weight for height"],
  applicationCategory: "HealthApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does BMI & Ideal Body Weight Calculator protect my privacy?",
    "a": "BMI & Ideal Body Weight Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is BMI & Ideal Body Weight Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use BMI & Ideal Body Weight Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(BMI_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={BMI_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
