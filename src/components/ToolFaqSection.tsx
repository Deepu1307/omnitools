import React from 'react';
import { HelpCircle } from 'lucide-react';
import type { ToolFaqItem } from '@/lib/toolSeo';

export default function ToolFaqSection({
  title = 'Frequently Asked Questions',
  faqs,
}: {
  title?: string;
  faqs: ToolFaqItem[];
}) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="mt-10 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <HelpCircle className="w-5 h-5 text-indigo-600 shrink-0" />
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {faqs.map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-1.5"
          >
            <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.q}</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
