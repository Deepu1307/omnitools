import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const ERASER_SEO: ToolSeoConfig = {
  slug: 'image-watermark-eraser',
  title: 'Magic Eraser — Remove Objects, Corner Badges & Signatures',
  description:
    'Erase unwanted objects, visible corner AI logos, timestamps, stamps, and handwritten signatures from your photos or scanned documents 100% locally in your browser.',
  keywords: [
    'magic eraser online free',
    'remove gemini watermark',
    'ai logo remover from image',
    'signature remover from photo',
    'remove stamp from document',
    'remove object from photo browser',
    'inpainting tool no upload',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can this remove Gemini-style corner sparkle icons, timestamps, or unwanted objects?',
      a: 'Yes. Select a corner preset (such as Bottom-Right Corner) or paint over any visible badge, date stamp, or stray object with the brush, then click Erase Selected Area to cleanly fill it in your browser.',
    },
    {
      q: 'How do I remove a pen signature or ink stamp from a scanned document?',
      a: 'Switch to Document / Signature Mode, paint over the signature or rubber stamp, and click Erase Selected Area. It samples only clean surrounding paper brightness so the page stays crisp without dark smudges.',
    },
    {
      q: 'Does this remove invisible cryptographic watermarks like Google SynthID?',
      a: 'No. Client-side canvas inpainting removes visible corner badges, text overlays, and objects you select on images you own or have permission to edit; invisible pixel-level provenance tags like SynthID are not altered.',
    },
    {
      q: 'Are my photos or documents uploaded to any AI server?',
      a: 'Never. All masking and content-aware pixel synthesis run strictly on your device canvas with zero uploads.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(ERASER_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={ERASER_SEO}>{children}</ToolSeoLayout>;
}
