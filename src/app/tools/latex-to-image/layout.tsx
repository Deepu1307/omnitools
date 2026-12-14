import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const LATEX_IMAGE_SEO: ToolSeoConfig = {
  slug: 'latex-to-image',
  title: 'LaTeX Math Equation to PNG & SVG Converter Online Free',
  description:
    'Type or paste LaTeX equations (fractions, integrals, matrices, physics & finance formulas) and export crisp high-DPI PNG or standalone SVG images 100% locally in your browser.',
  keywords: [
    'latex to image online',
    'math equation to png transparent',
    'latex to svg converter',
    'equation editor png download',
    'render latex formula browser',
  ],
  applicationCategory: 'UtilitiesApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can I download equations with a transparent background for slides or docs?',
      a: 'Yes. Select Transparent PNG (or SVG Vector) and choose light or dark ink so your equations drop cleanly into PowerPoint, Google Slides, Notion, or LaTeX-free editors.',
    },
    {
      q: 'What resolution DPI is supported?',
      a: 'Export pure infinite-scale SVG vectors or high-resolution 1x to 4x PNG images locally with zero watermarks.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(LATEX_IMAGE_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={LATEX_IMAGE_SEO}>{children}</ToolSeoLayout>;
}
