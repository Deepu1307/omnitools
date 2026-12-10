'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'How are working days counted?',
    a: 'All Mondays through Fridays between your start and end date are counted while Saturdays and Sundays are excluded.',
  },
  {
    q: 'Can I add or subtract days to find an exact notice period date?',
    a: 'Yes — enter any start date and day offset in Card 2 to get the exact resulting date and weekday.',
  },
];

const formatIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function DateCalculatorPage() {
  const today = new Date();
  const nextMonth = new Date(today);
  nextMonth.setDate(today.getDate() + 45);

  const [startStr, setStartStr] = useState(formatIso(today));
  const [endStr, setEndStr] = useState(formatIso(nextMonth));

  const [baseStr, setBaseStr] = useState(formatIso(today));
  const [offsetOp, setOffsetOp] = useState<'add' | 'sub'>('add');
  const [offsetDays, setOffsetDays] = useState<number>(90);

  // Difference calculation
  const d1 = new Date(`${startStr}T00:00:00`);
  const d2 = new Date(`${endStr}T00:00:00`);
  const validRange = !Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime());
  const minD = validRange ? (d1 <= d2 ? d1 : d2) : today;
  const maxD = validRange ? (d1 <= d2 ? d2 : d1) : today;
  const totalDays = validRange ? Math.round((maxD.getTime() - minD.getTime()) / (1000 * 60 * 60 * 24)) : 0;

  let workingDays = 0;
  let weekendDays = 0;
  if (validRange && totalDays <= 20000) {
    const cur = new Date(minD);
    for (let i = 0; i < totalDays; i++) {
      const day = cur.getDay();
      if (day === 0 || day === 6) weekendDays++;
      else workingDays++;
      cur.setDate(cur.getDate() + 1);
    }
  }

  // Offset date
  const baseDate = new Date(`${baseStr}T00:00:00`);
  const targetDate = new Date(baseDate);
  if (!Number.isNaN(targetDate.getTime())) {
    const delta = (offsetOp === 'add' ? 1 : -1) * (Number(offsetDays) || 0);
    targetDate.setDate(targetDate.getDate() + delta);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Date & Working Days Calculator" slug="date-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 mb-3">
          <Calendar className="w-3.5 h-3.5" />
          <span>Calendar Days • Business Working Days</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Date Difference &amp; Working Days Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Count days and business working days between dates, or add/subtract days to plan notice periods and deadlines.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">1. Days Between Two Dates</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-600 block mb-1">Start Date</label>
              <input type="date" value={startStr} onChange={(e) => setStartStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 block mb-1">End Date</label>
              <input type="date" value={endStr} onChange={(e) => setEndStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-5 text-white space-y-2">
            <div>
              <span className="text-xs text-slate-400 block">Total Calendar Duration</span>
              <span className="text-3xl font-black font-mono">{totalDays.toLocaleString()} Days</span>
              <span className="text-xs text-indigo-300 ml-2 font-semibold">({(totalDays / 7).toFixed(1)} Weeks)</span>
            </div>
            <div className="flex justify-between text-xs pt-2 border-t border-slate-800">
              <span className="text-emerald-400 font-bold">Working Days (Mon–Fri): {workingDays}</span>
              <span className="text-slate-400">Weekends: {weekendDays}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">2. Add or Subtract Days</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-600 block mb-1">Starting Date</label>
              <input type="date" value={baseStr} onChange={(e) => setBaseStr(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={offsetOp} onChange={(e) => setOffsetOp(e.target.value as 'add' | 'sub')} className="px-3 py-2 rounded-xl border border-slate-200 font-bold bg-slate-50">
                <option value="add">+ Add Days</option>
                <option value="sub">− Subtract Days</option>
              </select>
              <input type="number" min="0" value={offsetDays} onChange={(e) => setOffsetDays(Math.max(0, Number(e.target.value)))} className="px-3 py-2 rounded-xl border border-slate-200 font-extrabold" />
            </div>
          </div>

          <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-5">
            <span className="text-xs font-bold text-indigo-600 block">Resulting Date</span>
            <p className="text-xl sm:text-2xl font-black text-indigo-950 mt-1">
              {Number.isNaN(targetDate.getTime())
                ? 'Invalid date'
                : targetDate.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
