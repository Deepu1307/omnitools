import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const CLOUD_SEO: ToolSeoConfig = {
  slug: 'cloud-cost-calculator',
  title: 'Cloud Storage, Egress & Logging Pricing Calculator',
  description:
    'Calculate cloud costs across AWS S3, Google Cloud Storage, Azure Blob, Cloudflare R2, and Backblaze B2—including storage, egress bandwidth, API ops, and cloud logging pricing.',
  keywords: [
    'storage cost calculator',
    'cloud logging pricing',
    'calculate cloud costs',
    'cloud cost calculator',
    's3 egress cost calculator',
    'cloudflare r2 vs s3',
    'gcp storage pricing',
  ],
  applicationCategory: 'FinanceApplication',
  priceCurrency: 'USD',
  faqs: [
    {
      q: 'How do you calculate monthly cloud object storage and egress costs?',
      a: 'Total cloud storage cost equals (Storage GB × per-GB storage rate) + (Outbound Egress GB × bandwidth rate) + (GET/PUT API operations fees) + (optional cloud logging ingestion & retention fees).',
    },
    {
      q: 'Why does Cloudflare R2 save so much on high-egress workloads?',
      a: 'Cloudflare R2 charges $0 for outbound internet egress bandwidth, whereas AWS S3 ($0.09/GB) and Google Cloud Storage ($0.12/GB) bill heavily per gigabyte downloaded.',
    },
    {
      q: 'How is cloud logging pricing factored in this estimator?',
      a: 'You can add monthly log ingestion volume (GB/mo) and retention days to compare AWS CloudWatch Logs, Google Cloud Logging, Azure Monitor, or archiving logs directly to low-cost object storage like R2/B2.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(CLOUD_SEO);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={CLOUD_SEO}>{children}</ToolSeoLayout>;
}
