import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const FUEL_TRIP_CALCULATOR_SEO: ToolSeoConfig = {
  slug: "fuel-trip-calculator",
  title: "Fuel Cost & Trip Mileage Calculator",
  description: "Calculate exact trip fuel costs, fuel consumption (liters/gallons), toll breakdown, and per-passenger split for drivers and fleets.",
  keywords: ["fuel cost calculator","gas trip calculator","mileage cost calculator","driver expense calculator"],
  applicationCategory: "FinanceApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Fuel Cost & Trip Mileage Calculator protect my privacy?",
    "a": "Fuel Cost & Trip Mileage Calculator processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Fuel Cost & Trip Mileage Calculator completely free with no watermarks or limits?",
    "a": "Yes. You can use Fuel Cost & Trip Mileage Calculator free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(FUEL_TRIP_CALCULATOR_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={FUEL_TRIP_CALCULATOR_SEO}>{children}</ToolSeoLayout>;
}
