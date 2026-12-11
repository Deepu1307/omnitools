import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Mail } from 'lucide-react';
import FeedbackForm, { FEEDBACK_EMAIL } from '@/components/FeedbackForm';

export const metadata: Metadata = {
  title: 'Contact LocalKit.online — Feedback, Bugs & Partnerships',
  description: `Contact LocalKit.online at ${FEEDBACK_EMAIL} for bug reports, tool requests, feedback, or advertising inquiries.`,
  alternates: {
    canonical: 'https://localkit.online/contact',
  },
};

export default function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to All Tools</span>
      </Link>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Mail className="w-3.5 h-3.5" />
          <span>Direct Support &amp; Sponsorship Inquiries</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Contact LocalKit.online
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Reach us directly at{' '}
          <a href={`mailto:${FEEDBACK_EMAIL}`} className="font-bold text-indigo-600 hover:underline">
            {FEEDBACK_EMAIL}
          </a>{' '}
          or use the structured form below for bug reports, new tool suggestions, feedback, or partnerships.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-xs text-slate-500">
            Loading contact form...
          </div>
        }
      >
        <FeedbackForm />
      </Suspense>
    </div>
  );
}
