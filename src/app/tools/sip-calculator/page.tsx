'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, TrendingUp } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'How does Step-Up SIP increase my wealth?',
    a: 'With Step-Up SIP, your monthly SIP contribution grows by a fixed percentage (for example 10%) every year as your income rises, dramatically compounding long-term returns.',
  },
  {
    q: 'How is Mutual Fund SIP calculated?',
    a: 'Monthly SIP compounds monthly using your expected annual return rate across each contribution month, updating annually when Step-Up % is active.',
  },
];

export default function SipCalculatorPage() {
  const [tab, setTab] = useState<'sip' | 'lumpsum'>('sip');
  const [monthlySip, setMonthlySip] = useState<number>(10000);
  const [stepUpPct, setStepUpPct] = useState<number>(10);
  const [lumpsumAmount, setLumpsumAmount] = useState<number>(200000);
  const [expectedRate, setExpectedRate] = useState<number>(12);
  const [years, setYears] = useState<number>(15);
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');

  const safeYears = Math.max(1, Math.min(50, Number(years) || 1));
  const monthlyRate = (Number(expectedRate) || 0) / 100 / 12;
  const annualRate = (Number(expectedRate) || 0) / 100;

  // Compute year-by-year projection
  const schedule: Array<{ year: number; invested: number; returns: number; value: number }> = [];
  let totalInvested = 0;
  let currentBalance = tab === 'lumpsum' ? Math.max(0, Number(lumpsumAmount) || 0) : 0;
  if (tab === 'lumpsum') totalInvested = currentBalance;
  let activeMonthlySip = Math.max(0, Number(monthlySip) || 0);

  for (let yr = 1; yr <= safeYears; yr++) {
    if (tab === 'sip') {
      for (let m = 0; m < 12; m++) {
        currentBalance = (currentBalance + activeMonthlySip) * (1 + monthlyRate);
        totalInvested += activeMonthlySip;
      }
      activeMonthlySip = activeMonthlySip * (1 + (Number(stepUpPct) || 0) / 100);
    } else {
      currentBalance = currentBalance * (1 + annualRate);
    }
    schedule.push({
      year: yr,
      invested: Math.round(totalInvested),
      value: Math.round(currentBalance),
      returns: Math.round(currentBalance - totalInvested),
    });
  }

  const final = schedule[schedule.length - 1] || { invested: 0, returns: 0, value: 0 };
  const investedShare = final.value > 0 ? (final.invested / final.value) * 100 : 100;

  const fmt = (n: number) =>
    `${currencySymbol}${Math.round(n).toLocaleString(currencySymbol === '₹' ? 'en-IN' : 'en-US')}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="SIP & Mutual Fund Calculator" slug="sip-calculator" />
      </div>

      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Step-Up SIP • Mutual Fund Planner</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">SIP &amp; Lumpsum Calculator</h1>
          <p className="text-sm text-slate-500 mt-1">
            Project long-term mutual fund wealth with annual Step-Up SIP % and Lumpsum compounding in INR.
          </p>
        </div>

        <select
          value={currencySymbol}
          onChange={(e) => setCurrencySymbol(e.target.value)}
          aria-label="Select Currency"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold self-start sm:self-auto"
        >
          <option value="₹">INR (₹)</option>
          <option value="$">USD ($)</option>
          <option value="€">EUR (€)</option>
          <option value="£">GBP (£)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setTab('sip')}
              className={`py-2.5 rounded-xl font-bold border cursor-pointer ${
                tab === 'sip' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              Monthly SIP
            </button>
            <button
              type="button"
              onClick={() => setTab('lumpsum')}
              className={`py-2.5 rounded-xl font-bold border cursor-pointer ${
                tab === 'lumpsum' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              One-Time Lumpsum
            </button>
          </div>

          {tab === 'sip' ? (
            <>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
                  <span>Monthly SIP ({currencySymbol})</span>
                  <span className="text-indigo-600 font-mono">{fmt(monthlySip)}/mo</span>
                </div>
                <input
                  type="number"
                  min="500"
                  step="500"
                  value={monthlySip}
                  onChange={(e) => setMonthlySip(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-extrabold text-slate-900"
                />
                <input
                  type="range"
                  min="500"
                  max="200000"
                  step="500"
                  value={Math.min(200000, monthlySip)}
                  onChange={(e) => setMonthlySip(Number(e.target.value))}
                  className="w-full accent-indigo-600 mt-2"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
                  <span>Annual Step-Up (% per year)</span>
                  <span className="text-emerald-600 font-mono">+{stepUpPct}%/yr</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  step="1"
                  value={stepUpPct}
                  onChange={(e) => setStepUpPct(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>
            </>
          ) : (
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
                <span>Lumpsum Investment ({currencySymbol})</span>
                <span className="text-indigo-600 font-mono">{fmt(lumpsumAmount)}</span>
              </div>
              <input
                type="number"
                min="1000"
                step="5000"
                value={lumpsumAmount}
                onChange={(e) => setLumpsumAmount(Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-extrabold text-slate-900"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
              <span>Expected Annual Return (CAGR)</span>
              <span className="text-indigo-600 font-mono">{expectedRate}% p.a.</span>
            </div>
            <input
              type="range"
              min="1"
              max="30"
              step="0.5"
              value={expectedRate}
              onChange={(e) => setExpectedRate(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
              <span>Investment Horizon</span>
              <span className="text-indigo-600 font-mono">{years} Years</span>
            </div>
            <input
              type="range"
              min="1"
              max="40"
              step="1"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-md space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Projected Maturity Value ({safeYears} Yrs)
              </span>
              <p className="text-3xl sm:text-4xl font-black text-white mt-1 break-all">{fmt(final.value)}</p>
            </div>

            <div className="w-full h-3 rounded-full overflow-hidden bg-slate-800 flex">
              <div className="bg-indigo-500 h-full" style={{ width: `${Math.min(100, investedShare)}%` }} />
              <div className="bg-emerald-400 h-full flex-1" />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1 text-sm">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  Total Invested
                </span>
                <p className="font-extrabold text-lg text-white mt-0.5">{fmt(final.invested)}</p>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  Est. Wealth Gained
                </span>
                <p className="font-extrabold text-lg text-emerald-400 mt-0.5">+{fmt(final.returns)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 px-3">Invested</th>
                  <th className="py-2 px-3">Est. Gain</th>
                  <th className="py-2 pl-3 text-right">Portfolio Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedule.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-bold text-slate-700">Yr {row.year}</td>
                    <td className="py-2 px-3 text-slate-600 font-mono">{fmt(row.invested)}</td>
                    <td className="py-2 px-3 text-emerald-600 font-bold font-mono">+{fmt(row.returns)}</td>
                    <td className="py-2 pl-3 text-right font-extrabold text-slate-900 font-mono">{fmt(row.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
