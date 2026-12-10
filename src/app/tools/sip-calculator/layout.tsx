import React from 'react';
import { buildToolMetadata, ToolSeoConfig, ToolSeoLayout } from '@/lib/toolSeo';

const SIP_SEO: ToolSeoConfig = {
  slug: 'sip-calculator',
  title: 'SIP Calculator India — Mutual Fund, Step-Up SIP & Lumpsum Planner',
  description:
    'Calculate Mutual Fund wealth returns with Monthly SIP, Annual Step-Up SIP %, and Lumpsum modes in INR (₹). View total invested vs wealth gained and year-wise growth.',
  keywords: ['sip calculator', 'mutual fund sip calculator india', 'step up sip calculator', 'lumpsum calculator india'],
  applicationCategory: 'FinanceApplication',
  faqs: [
    {
      q: 'How does Step-Up SIP increase my wealth?',
      a: 'With Step-Up SIP, your monthly SIP contribution grows by a fixed percentage (for example 10%) every year as your salary rises, dramatically compounding long-term returns.',
    },
    {
      q: 'How is Mutual Fund SIP calculated?',
      a: 'Monthly SIP uses the monthly compounding future value formula FV = P × [((1 + i)^n − 1) / i] × (1 + i), where i is annual return / 12 / 100 and n is total months.',
    },
  ],
};

export const metadata = buildToolMetadata(SIP_SEO);

export default function SipCalculatorLayout({ children }: { children: React.ReactNode }) {
  return <ToolSeoLayout config={SIP_SEO}>{children}</ToolSeoLayout>;
}
