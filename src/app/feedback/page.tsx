import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import FeedbackForm, { FEEDBACK_EMAIL } from '@/components/FeedbackForm';

export const metadata: Metadata = {
  title: 'Feedback, Report a Bug & Request New Tools',
  description:
    'Report a bug, suggest an improvement, share feedback, or request a brand-new browser tool on LocalKit.online via maadigitalsolutions01@gmail.com.',
  alternates: {
    canonical: 'https://localkit.online/feedback',
  },
  openGraph: {
    title: 'Feedback & Tool Requests | LocalKit.online',
    description:
      'Submit bug reports, feature suggestions, and new private browser tool requests directly to LocalKit.online.',
    url: 'https://localkit.online/feedback',
    siteName: 'LocalKit.online',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Feedback LocalKit.online' }],
  },
};

export default function FeedbackPage() {
  const feedbackJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Feedback & Bug Reports — LocalKit.online',
    url: 'https://localkit.online/feedback',
    mainEntity: {
      '@type': 'Organization',
      name: 'LocalKit.online',
      email: FEEDBACK_EMAIL,
      url: 'https://localkit.online',
    },
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(feedbackJsonLd) }}
      />

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to All Tools</span>
      </Link>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Bug Reports • Suggestions • New Tool Requests</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Feedback &amp; Report a Bug
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Spot a bug, want a new tool added, or have an idea to make an existing utility better? Send it straight to{' '}
          <a href={`mailto:${FEEDBACK_EMAIL}`} className="font-bold text-indigo-600 hover:underline">
            {FEEDBACK_EMAIL}
          </a>
          .
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-xs text-slate-500">
            Loading feedback form...
          </div>
        }
      >
        <FeedbackForm />
      </Suspense>
    </div>
  );
}
