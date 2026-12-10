import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const JSON_FMT_SEO: ToolSeoConfig = {
  slug: 'json-formatter',
  title: 'JSON Formatter, Validator & CSV ↔ JSON Converter',
  description:
    'Format, prettify, minify, sort keys, validate JSON syntax errors, and convert JSON arrays to CSV or CSV back to JSON privately in your browser.',
  keywords: ['json formatter', 'json validator', 'json beautifier', 'json to csv converter', 'csv to json online'],
  applicationCategory: 'DeveloperApplication',
  faqs: [
    {
      q: 'Does this JSON formatter keep confidential API payloads private?',
      a: 'Yes. All JSON parsing, formatting, and CSV conversion execute 100% in JavaScript inside your browser tab with zero network requests.',
    },
    {
      q: 'How does JSON to CSV work?',
      a: 'Paste an array of JSON objects (such as API records) and click JSON → CSV to generate a properly escaped CSV export ready for Excel or Google Sheets.',
    },
  ],
};

export const metadata = buildToolMetadata(JSON_FMT_SEO);

export default function JsonFormatterLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={JSON_FMT_SEO}>{children}</ToolSeoLayout>;
}
