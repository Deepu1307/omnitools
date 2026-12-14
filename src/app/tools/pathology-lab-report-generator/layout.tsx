import type { Metadata } from 'next';
import { buildToolMetadata, ToolSeoLayout, type ToolSeoConfig } from '@/lib/toolSeo';

const PATHOLOGY_SEO: ToolSeoConfig = {
  slug: 'pathology-lab-report-generator',
  title: 'Pathology Lab Report Generator (CBC, LFT, KFT, Lipid PDF)',
  description:
    'Generate printable A4 pathology & diagnostic lab reports with CBC, LFT, KFT, Lipid, Thyroid & Blood Sugar templates, custom header/footer banners, and abnormal value flags.',
  keywords: [
    'pathology lab report generator',
    'diagnostic lab report maker',
    'cbc report format pdf',
    'medical lab report template',
    'blood test report generator',
  ],
  applicationCategory: 'BusinessApplication',
  priceCurrency: 'INR',
  faqs: [
    {
      q: 'Is patient data uploaded to any server?',
      a: 'No. Everything runs 100% locally in your browser. Your lab profile can be saved in localStorage for reuse, and patient reports are printed or saved as PDF directly from your device.',
    },
    {
      q: 'Can I customize test parameters, logos, header, and footer?',
      a: 'Yes. Combine CBC, Lipid, LFT, KFT, Blood Sugar, and Thyroid panels, upload your own lab logo, header/footer banners, and signature stamp, and edit any parameter or reference range.',
    },
  ],
};

export const metadata: Metadata = buildToolMetadata(PATHOLOGY_SEO);

export default function PathologyLabReportLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={PATHOLOGY_SEO}>{children}</ToolSeoLayout>;
}
