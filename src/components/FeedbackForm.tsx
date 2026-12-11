'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { TOOLS } from '@/types/tools';
import {
  Bug,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Megaphone,
  Mail,
  Send,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

export const FEEDBACK_EMAIL = 'maadigitalsolutions01@gmail.com';

const CATEGORIES = [
  { id: 'bug', label: 'Report a Bug', icon: Bug, color: 'text-rose-600' },
  { id: 'new-tool', label: 'Request New Tool', icon: Sparkles, color: 'text-indigo-600' },
  { id: 'suggestion', label: 'Feature Suggestion', icon: Lightbulb, color: 'text-amber-600' },
  { id: 'feedback', label: 'General Feedback', icon: MessageSquare, color: 'text-emerald-600' },
  { id: 'ads', label: 'Ads / Partnership', icon: Megaphone, color: 'text-sky-600' },
] as const;

export default function FeedbackForm() {
  const searchParams = useSearchParams();
  const [category, setCategory] = useState<string>('bug');
  const [toolSlug, setToolSlug] = useState<string>('general');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [includeDevice, setIncludeDevice] = useState<boolean>(true);
  const [deviceInfo, setDeviceInfo] = useState<string>('');
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [submittedState, setSubmittedState] = useState<'idle' | 'ready'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    const qTool = searchParams.get('tool');
    const qType = searchParams.get('type');
    if (qTool && TOOLS.some((t) => t.slug === qTool)) {
      setToolSlug(qTool);
    }
    if (qType && CATEGORIES.some((c) => c.id === qType)) {
      setCategory(qType);
    }
    if (typeof window !== 'undefined') {
      setDeviceInfo(`${window.innerWidth}×${window.innerHeight} | ${navigator.userAgent}`);
    }
  }, [searchParams]);

  const activeCategoryLabel = CATEGORIES.find((c) => c.id === category)?.label || 'Feedback';
  const selectedToolName =
    toolSlug === 'general'
      ? 'General / Whole Site'
      : TOOLS.find((t) => t.slug === toolSlug)?.name || toolSlug;

  const formattedEmailSubject = useMemo(() => {
    const cleanTitle = subject.trim() || `${activeCategoryLabel}: ${selectedToolName}`;
    return `[LocalKit.online] ${cleanTitle}`;
  }, [subject, activeCategoryLabel, selectedToolName]);

  const formattedEmailBody = useMemo(() => {
    const lines = [
      `Type: ${activeCategoryLabel}`,
      `Tool: ${selectedToolName}${toolSlug !== 'general' ? ` (/tools/${toolSlug})` : ''}`,
      name.trim() ? `From: ${name.trim()}` : '',
      email.trim() ? `Reply-To: ${email.trim()}` : '',
      '',
      'Details:',
      message.trim(),
      '',
      includeDevice && deviceInfo ? `Browser / Screen: ${deviceInfo}` : '',
    ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''));
    return lines.join('\n');
  }, [activeCategoryLabel, selectedToolName, toolSlug, name, email, message, includeDevice, deviceInfo]);

  const mailtoHref = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    formattedEmailSubject
  )}&body=${encodeURIComponent(formattedEmailBody)}`;

  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    FEEDBACK_EMAIL
  )}&su=${encodeURIComponent(formattedEmailSubject)}&body=${encodeURIComponent(formattedEmailBody)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setErrorMsg('Please write your bug report, feedback, or tool idea first.');
      return;
    }
    setErrorMsg('');

    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: activeCategoryLabel,
          toolSlug,
          name,
          email,
          subject: formattedEmailSubject,
          message,
          deviceInfo: includeDevice ? deviceInfo : '',
        }),
      });
    } catch {
      // Best-effort log; direct email actions below always work client-side
    }

    setSubmittedState('ready');
  };

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {}
  };

  const copyFormatted = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${FEEDBACK_EMAIL}\nSubject: ${formattedEmailSubject}\n\n${formattedEmailBody}`
      );
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {}
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        {submittedState === 'ready' ? (
          <div className="space-y-5 py-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600" />
                <span>Message Prepared for {FEEDBACK_EMAIL}</span>
              </h3>
              <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                Click one of the buttons below to deliver your message straight to our inbox via Gmail or your default mail app with all details pre-filled.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>Send via Gmail (Recommended)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={mailtoHref}
                className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Open Default Mail App</span>
              </a>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Formatted Summary
                </span>
                <button
                  type="button"
                  onClick={copyFormatted}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  {copiedSummary ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedSummary ? 'Copied!' : 'Copy Full Message'}</span>
                </button>
              </div>
              <pre className="text-xs text-slate-700 whitespace-pre-wrap font-mono bg-white p-3 rounded-xl border border-slate-200">
                To: {FEEDBACK_EMAIL}
                {'\n'}Subject: {formattedEmailSubject}
                {'\n\n'}
                {formattedEmailBody}
              </pre>
            </div>

            <button
              type="button"
              onClick={() => {
                setSubmittedState('idle');
                setMessage('');
                setSubject('');
              }}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              ← Write another report or tool request
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {errorMsg}
              </div>
            )}

            {/* Category Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                1. What would you like to share?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`p-2.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-all ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : c.color}`} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tool Selector */}
            <div>
              <label htmlFor="feedback-tool" className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                2. Related Tool (Optional)
              </label>
              <select
                id="feedback-tool"
                value={toolSlug}
                onChange={(e) => setToolSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800"
              >
                <option value="general">General Feedback / Request a Brand-New Tool</option>
                {TOOLS.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} (/tools/{t.slug})
                  </option>
                ))}
              </select>
            </div>

            {/* Name & Reply Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="feedback-name" className="text-xs font-semibold text-slate-600 block mb-1">
                  Your Name (Optional)
                </label>
                <input
                  id="feedback-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
                />
              </div>
              <div>
                <label htmlFor="feedback-email" className="text-xs font-semibold text-slate-600 block mb-1">
                  Your Email for Reply (Optional)
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
                />
              </div>
            </div>

            {/* Short Summary */}
            <div>
              <label htmlFor="feedback-subject" className="text-xs font-semibold text-slate-600 block mb-1">
                Short Summary / Title
              </label>
              <input
                id="feedback-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  category === 'bug'
                    ? 'e.g. Background remover edge issue on transparent PNG'
                    : category === 'new-tool'
                      ? 'e.g. Add HEIC to JPG converter or EXIF cleaner'
                      : 'e.g. Suggestion to improve mobile export flow'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
              />
            </div>

            {/* Message */}
            <div>
              <label htmlFor="feedback-message" className="text-xs font-semibold text-slate-600 block mb-1">
                Details *
              </label>
              <textarea
                id="feedback-message"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  category === 'bug'
                    ? 'What happened, what did you expect, and which browser/device were you using?'
                    : 'Tell us the exact tool, calculation, file format, or workflow you would like added or improved.'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-800"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDevice}
                  onChange={(e) => setIncludeDevice(e.target.checked)}
                  className="accent-indigo-600"
                />
                <span>Include browser &amp; screen width (helpful for bug fixes)</span>
              </label>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>Please do not paste passwords, private documents, or sensitive ID numbers inside bug reports.</span>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Prepare &amp; Send Feedback to {FEEDBACK_EMAIL}</span>
            </button>
          </form>
        )}
      </div>

      {/* Direct Email Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-slate-900 text-white rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-200 text-[11px] font-bold">
            <Mail className="w-3.5 h-3.5" />
            <span>Direct Support Inbox</span>
          </div>
          <h3 className="text-lg font-extrabold leading-snug">
            Email Us Directly Anytime
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every bug report, tool request, and sponsorship inquiry goes directly to our team email:
          </p>
          <div className="p-3 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between gap-2">
            <a
              href={`mailto:${FEEDBACK_EMAIL}`}
              className="text-xs font-bold text-indigo-200 hover:text-white break-all"
            >
              {FEEDBACK_EMAIL}
            </a>
            <button
              type="button"
              onClick={copyAddress}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold shrink-0"
            >
              {copiedEmail ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(FEEDBACK_EMAIL)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold text-center"
            >
              Open Gmail
            </a>
            <a
              href={`mailto:${FEEDBACK_EMAIL}`}
              className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center"
            >
              Mail App
            </a>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5 text-xs text-slate-600">
          <h4 className="font-bold text-slate-900 text-sm">What helps us ship faster</h4>
          <ul className="space-y-1.5 list-disc pl-4">
            <li>For <strong>bugs</strong>: tell us which tool, file type/size (e.g. 4MB PDF), and phone or desktop browser.</li>
            <li>For <strong>new tool ideas</strong>: tell us your goal or file format so we can build it cleanly with zero uploads.</li>
            <li>For <strong>existing tools</strong>: suggest missing currencies, units, paper sizes, or export presets.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
