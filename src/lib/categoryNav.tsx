import React from 'react';
import {
  Zap,
  Briefcase,
  Activity,
  Image as ImageIcon,
  FileText,
  Calculator,
  ShieldCheck,
  Flag,
} from 'lucide-react';

export interface CategoryNavItem {
  slug: string;
  href: string;
  label: string;
  icon: React.ReactNode;
}

/** Canonical category hubs shared identically across Navbar and Homepage filter chips. */
export const CATEGORY_NAV_ITEMS: CategoryNavItem[] = [
  {
    slug: 'daily-essentials',
    href: '/category/daily-essentials',
    label: 'Daily Essentials',
    icon: <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20 shrink-0" />,
  },
  {
    slug: 'business-tools',
    href: '/category/business-tools',
    label: 'Business & Local',
    icon: <Briefcase className="w-3.5 h-3.5 text-indigo-500 shrink-0" />,
  },
  {
    slug: 'health-fitness',
    href: '/category/health-fitness',
    label: 'Health & Fitness',
    icon: <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />,
  },
  {
    slug: 'image-media-tools',
    href: '/category/image-media-tools',
    label: 'Image & Video',
    icon: <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />,
  },
  {
    slug: 'pdf-tools',
    href: '/category/pdf-tools',
    label: 'PDF Utilities',
    icon: <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />,
  },
  {
    slug: 'finance-calculators',
    href: '/category/finance-calculators',
    label: 'Finance & Calc',
    icon: <Calculator className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
  },
  {
    slug: 'developer-security-tools',
    href: '/category/developer-security-tools',
    label: 'Security & Dev',
    icon: <ShieldCheck className="w-3.5 h-3.5 text-purple-500 shrink-0" />,
  },
  {
    slug: 'india-tools',
    href: '/category/india-tools',
    label: 'India Suite',
    icon: <Flag className="w-3.5 h-3.5 text-orange-500 shrink-0" />,
  },
];

export const LEGACY_CATEGORY_TO_HUB: Record<string, string> = {
  daily: '/category/daily-essentials',
  business: '/category/business-tools',
  health: '/category/health-fitness',
  media: '/category/image-media-tools',
  pdf: '/category/pdf-tools',
  calculator: '/category/finance-calculators',
  security: '/category/developer-security-tools',
  developer: '/category/developer-security-tools',
};
