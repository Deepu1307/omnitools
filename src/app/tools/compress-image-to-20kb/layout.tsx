import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SEO_20KB: ToolSeoConfig = {
  slug: 'compress-image-to-20kb',
  title: 'Compress Image & Signature to 20KB Online Free (Exact KB)',
  description:
    'Shrink passport photos, signatures, and JPG/PNG scans cleanly under 20KB for SSC, UPSC, PAN, and visa applications directly in your browser with batch ZIP download.',
  keywords: ['compress image to 20kb', 'reduce signature to 20kb', 'compress jpeg to 20kb online', 'photo under 20kb'],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How do I compress a signature or passport photo under 20KB without blurring?',
      a: 'LocalKit.online searches JPEG/WebP quality levels and proportional scale inside your browser until your file fits cleanly under 20KB.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SEO_20KB);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SEO_20KB}>{children}</ToolSeoLayout>;
}
