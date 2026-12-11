import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const JSON_TO_TYPES_SEO: ToolSeoConfig = {
  slug: "json-to-types",
  title: "JSON to Multi-Language Types",
  description: "Convert JSON objects into clean TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs.",
  keywords: ["json to typescript","json to pydantic","json to go struct","json to rust"],
  applicationCategory: "DeveloperApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "Which programming languages can JSON be converted into?",
    "a": "Instantly generate TypeScript interfaces, Python Pydantic models, Go structs, and Rust structs from any nested JSON payload."
  },
  {
    "q": "Is my API payload sent to an external backend?",
    "a": "No. Parsing and type generation run 100% locally inside your browser."
  }
],
};

export const metadata: Metadata = buildToolMetadata(JSON_TO_TYPES_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={JSON_TO_TYPES_SEO}>{children}</ToolSeoLayout>;
}
