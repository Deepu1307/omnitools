import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const HANDWRITING_SEO: ToolSeoConfig = {
  slug: 'text-to-handwriting',
  title: 'Text to Handwriting Converter & Notebook PDF Maker Online',
  description:
    'Convert typed assignments, letters, and study notes into realistic handwritten pages on ruled, graph, or plain A4 paper with blue/black ballpoint ink and instant multi-page PDF export.',
  keywords: [
    'text to handwriting converter',
    'typed text to handwritten pdf',
    'handwriting assignment generator',
    'realistic notebook paper maker',
    'text to cursive handwriting png',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I turn long multi-paragraph notes into a combined A4 PDF?',
      a: 'Yes. Long text automatically flows across numbered handwritten notebook pages that you can inspect page by page and export together as a clean A4 PDF or PNG ZIP.',
    },
    {
      q: 'Why does the handwriting look natural instead of robotic?',
      a: 'Enable Natural Human Variation to apply subtle deterministic micro-rotations, line spacing variance, and pen ink flow across every handwritten line.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(HANDWRITING_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={HANDWRITING_SEO}>{children}</ToolSeoLayout>;
}
