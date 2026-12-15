import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PHOTO_LINK_SEO: ToolSeoConfig = {
  slug: 'clickable-photo-link-maker',
  title: 'Clickable Photo Link & QR Overlay Maker for Social Media',
  description:
    'Embed a scannable QR code + link badge on any photo for Instagram/WhatsApp, generate a clickable SVG (<a href>) image, or export an Open Graph social redirect card.',
  keywords: [
    'add link to photo',
    'clickable image link generator',
    'photo with qr code link maker',
    'clickable svg image generator',
    'open graph social card generator',
  ],
  applicationCategory: 'MultimediaApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'Can a normal JPG or PNG redirect automatically when tapped on Instagram or WhatsApp?',
      a: 'No standard JPG or PNG format supports executable click redirects inside social media apps because platforms strip custom metadata. To solve this, this studio stamps a scannable QR + URL banner onto your photo (readable by iPhone Photos & Google Lens), exports a truly clickable SVG (<a href>), and generates Open Graph social card HTML.',
    },
    {
      q: 'Where does the exported Clickable SVG work?',
      a: 'The exported SVG file wraps your image in a standard SVG <a href="..."> tag, so opening it in any browser, GitHub README, Notion embed, or webpage makes the entire photo clickable.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PHOTO_LINK_SEO);

export default function ClickablePhotoLinkLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PHOTO_LINK_SEO}>{children}</ToolSeoLayout>;
}
