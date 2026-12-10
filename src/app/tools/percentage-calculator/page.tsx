'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BadgePercent } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'How do I calculate percentage marks scored in an exam?',
    a: 'Use Card 2 ("X is what % of Y"): enter your obtained marks in the first box and maximum marks in the second box to see your exact percentage.',
  },
  {
    q: 'How does percentage increase vs decrease work?',
    a: 'Percentage Change = ((New − Old) / |Old|) × 100. Positive means growth; negative shows a percentage reduction.',
  },
];

export default function PercentageCalculatorPage() {
  // Card 1: What is X% of Y
  const [p1X, setP1X] = useState<number>(18);
  const [p1Y, setP1Y] = useState<number>(5000);
  const res1 = ((Number(p1X) || 0) / 100) * (Number(p1Y) || 0);

  // Card 2: X is what % of Y (Marks / Share)
  const [p2X, setP2X] = useState<number>(435);
  const [p2Y, setP2Y] = useState<number>(500);
  const res2 = Number(p2Y) ? ((Number(p2X) || 0) / Number(p2Y)) * 100 : 0;

  // Card 3: % Change from A to B
  const [p3A, setP3A] = useState<number>(1200);
  const [p3B, setP3B] = useState<number>(1500);
  const res3 = Number(p3A) ? (((Number(p3B) || 0) - Number(p3A)) / Math.abs(Number(p3A))) * 100 : 0;

  // Card 4: Discount Calculator (INR)
  const [origPrice, setOrigPrice] = useState<number>(2499);
  const [discPct, setDiscPct] = useState<number>(25);
  const savedAmt = ((Number(discPct) || 0) / 100) * (Number(origPrice) || 0);
  const finalPrice = Math.max(0, (Number(origPrice) || 0) - savedAmt);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Percentage Calculator" slug="percentage-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <BadgePercent className="w-3.5 h-3.5" />
          <span>Instant Math • 4-in-1 Percentage Suite</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">All-in-One Percentage Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Calculate percentages, exam marks %, price changes, and sale discounts in one clean screen.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. X% of Y */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">1. What is X% of Y?</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
            <span>What is</span>
            <input
              type="number"
              value={p1X}
              onChange={(e) => setP1X(parseFloat(e.target.value) || 0)}
              className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
            <span>% of</span>
            <input
              type="number"
              value={p1Y}
              onChange={(e) => setP1Y(parseFloat(e.target.value) || 0)}
              className="w-28 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
            <span>?</span>
          </div>
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
            <span className="text-xs font-semibold text-indigo-600 block">Result</span>
            <span className="text-2xl font-black text-indigo-950 font-mono">{res1.toLocaleString('en-IN', { maximumFractionDigits: 4 })}</span>
          </div>
        </div>

        {/* 2. X is what % of Y */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">2. Marks / Share Percentage</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
            <input
              type="number"
              value={p2X}
              onChange={(e) => setP2X(parseFloat(e.target.value) || 0)}
              className="w-24 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
            <span>is what % of</span>
            <input
              type="number"
              value={p2Y}
              onChange={(e) => setP2Y(parseFloat(e.target.value) || 0)}
              className="w-28 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
            <span>?</span>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <span className="text-xs font-semibold text-emerald-700 block">Percentage</span>
            <span className="text-2xl font-black text-emerald-950 font-mono">{res2.toFixed(2)}%</span>
          </div>
        </div>

        {/* 3. Percentage Increase / Decrease */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">3. % Increase / Decrease</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
            <span>From</span>
            <input
              type="number"
              value={p3A}
              onChange={(e) => setP3A(parseFloat(e.target.value) || 0)}
              className="w-28 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
            <span>to</span>
            <input
              type="number"
              value={p3B}
              onChange={(e) => setP3B(parseFloat(e.target.value) || 0)}
              className="w-28 px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900"
            />
          </div>
          <div className={`p-4 rounded-2xl border ${res3 >= 0 ? 'bg-emerald-50/70 border-emerald-100' : 'bg-rose-50/70 border-rose-100'}`}>
            <span className="text-xs font-semibold text-slate-600 block">
              {res3 >= 0 ? 'Percentage Increase' : 'Percentage Decrease'}
            </span>
            <span className={`text-2xl font-black font-mono ${res3 >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {res3 >= 0 ? `+${res3.toFixed(2)}%` : `${res3.toFixed(2)}%`}
            </span>
          </div>
        </div>

        {/* 4. Discount Calculator (INR) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">4. Sale Discount Calculator (INR)</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-500 mb-1">MRP / Original (₹)</label>
              <input
                type="number"
                value={origPrice}
                onChange={(e) => setOrigPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">Discount (%)</label>
              <input
                type="number"
                value={discPct}
                onChange={(e) => setDiscPct(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900 text-sm"
              />
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-2">
            <div>
              <span className="text-xs text-slate-400 block">Final Sale Price</span>
              <span className="text-2xl font-black font-mono">₹{finalPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-emerald-400 block font-bold">You Save</span>
              <span className="text-sm font-bold font-mono text-emerald-300">₹{savedAmt.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
