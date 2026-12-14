import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const SEO_50KB: ToolSeoConfig = {
  slug: 'compress-image-to-50kb',
  title: 'Compress Image to 50KB Online Free (JPG, PNG, WebP)',
  description:
    'Reduce JPG, PNG, and WebP photos under 50KB cleanly for government portals, university admissions, and job applications in your browser with zero uploads.',
  keywords: ['compress image to 50kb', 'reduce jpg to 50kb', 'compress photo under 50kb', '50kb photo compressor'],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Is 50KB enough quality for official passport and exam uploads?',
      a: 'Yes. Standard 3.5×4.5cm and 200×230px photos retain sharp facial details under 50KB when compressed with iterative JPEG binary search.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(SEO_50KB);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SEO_50KB}>{children}</ToolSeoLayout>;
}
