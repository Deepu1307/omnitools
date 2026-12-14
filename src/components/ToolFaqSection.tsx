import React from 'react';
import { HelpCircle, BookOpen } from 'lucide-react';
import type { ToolFaqItem } from '@/lib/toolSeo';

const DEFAULT_STEPS = [
  'Enter your values, upload a file, or pick a quick preset in the workspace above.',
  'Customize any options, units, or settings — results update live in your browser.',
  'Copy, export, or print your result directly. Everything stays 100% private on your device.',
];

export default function ToolFaqSection({
  title = 'Frequently Asked Questions',
  faqs,
  steps = DEFAULT_STEPS,
}: {
  title?: string;
  faqs: ToolFaqItem[];
  steps?: string[];
}) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="mt-10 space-y-6">
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-emerald-600 shrink-0" />
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">How to Use</h2>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {steps.map((step, idx) => (
            <li
              key={idx}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm">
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
    </div>
  );
}
