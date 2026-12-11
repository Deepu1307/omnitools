import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const WHITEBOARD_SEO: ToolSeoConfig = {
  slug: "whiteboard",
  title: "Whiteboard, Chalkboard & Diagram Studio",
  description: "Free interactive diagramming whiteboard and classroom chalkboard with flowchart shapes, architecture icons, sticky notes, arrows, chalk brush, and crisp PNG, SVG & PDF export.",
  keywords: ["online whiteboard","online chalkboard","diagram tool free","flowchart maker","system design whiteboard","sketch canvas","export whiteboard to svg pdf"],
  applicationCategory: "MultimediaApplication",
  priceCurrency: 'INR',
  faqs: [
  {
    "q": "How does Whiteboard, Chalkboard & Diagram Studio protect my privacy?",
    "a": "Whiteboard, Chalkboard & Diagram Studio processes all files and inputs 100% locally inside your web browser. Nothing is uploaded, stored, or shared with external servers."
  },
  {
    "q": "Is Whiteboard, Chalkboard & Diagram Studio completely free with no watermarks or limits?",
    "a": "Yes. You can use Whiteboard, Chalkboard & Diagram Studio free on mobile and desktop with instant previews, custom filenames, and zero signup walls."
  }
],
};

export const metadata: Metadata = buildToolMetadata(WHITEBOARD_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={WHITEBOARD_SEO}>{children}</ToolSeoLayout>;
}
