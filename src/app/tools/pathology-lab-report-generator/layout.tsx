import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pathology Lab Report Generator (CBC, LFT, KFT, Lipid PDF) | LocalKit',
  description:
    'Generate printable A4 pathology & diagnostic lab reports with CBC, LFT, KFT, Lipid, Thyroid & Blood Sugar templates. Auto-flag abnormal values. 100% private.',
  keywords: [
    'pathology lab report generator',
    'diagnostic lab report maker',
    'cbc report format pdf',
    'medical lab report template',
    'blood test report generator',
  ],
  alternates: {
    canonical: 'https://localkit.online/tools/pathology-lab-report-generator',
  },
};

export default function PathologyLabReportLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
