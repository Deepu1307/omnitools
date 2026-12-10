'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Landmark } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'How do Indian banks compound Fixed Deposit (FD) interest?',
    a: 'Standard cumulative FDs compound quarterly (`n = 4`) via A = P × (1 + r / 4)^(4 × years).',
  },
  {
    q: 'What is the maximum annual deposit for PPF?',
    a: 'Public Provident Fund allows deposits from ₹500 up to ₹1,50,000 per financial year with EEE tax-free returns over 15+ years.',
  },
];

export default function FdPpfCalculatorPage() {
  const [tab, setTab] = useState<'fd' | 'rd' | 'ppf'>('fd');
  const [principal, setPrincipal] = useState<number>(100000);
  const [monthlyDeposit, setMonthlyDeposit] = useState<number>(5000);
  const [annualPpf, setAnnualPpf] = useState<number>(150000);
  const [rate, setRate] = useState<number>(7.1);
  const [years, setYears] = useState<number>(5);
  const [ppfYears, setPpfYears] = useState<number>(15);
  const [fdFreq, setFdFreq] = useState<number>(4); // quarterly default in India

  let invested = 0;
  let maturity = 0;

  if (tab === 'fd') {
    invested = Math.max(0, Number(principal) || 0);
    const r = (Number(rate) || 0) / 100;
    const t = Math.max(0.25, Number(years) || 1);
    maturity = invested * Math.pow(1 + r / fdFreq, fdFreq * t);
  } else if (tab === 'rd') {
    const p = Math.max(0, Number(monthlyDeposit) || 0);
    const months = Math.max(3, Math.round((Number(years) || 1) * 12));
    invested = p * months;
    const qr = (Number(rate) || 0) / 100 / 4;
    // Standard quarterly-compounded RD sum across monthly installments
    let sum = 0;
    for (let m = 0; m < months; m++) {
      const remQuarters = (months - m) / 3;
      sum += p * Math.pow(1 + qr, remQuarters);
    }
    maturity = sum;
  } else {
    const y = Math.max(15, Math.min(35, Number(ppfYears) || 15));
    const annual = Math.min(150000, Math.max(500, Number(annualPpf) || 0));
    const r = (Number(rate) || 0) / 100;
    invested = annual * y;
    let bal = 0;
    for (let i = 0; i < y; i++) {
      bal = (bal + annual) * (1 + r);
    }
    maturity = bal;
  }

  const interestEarned = Math.max(0, maturity - invested);
  const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="FD, RD & PPF Calculator (India)" slug="fd-ppf-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Landmark className="w-3.5 h-3.5" />
          <span>INR Default • Quarterly &amp; Annual Compounding</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">FD, RD &amp; PPF Calculator (India)</h1>
        <p className="text-sm text-slate-500 mt-1">
          Compute bank Fixed Deposit, Recurring Deposit, and 15-year tax-free PPF maturity returns in INR.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-3 gap-2 text-xs">
            {(
              [
                { id: 'fd', label: 'Fixed Deposit (FD)' },
                { id: 'rd', label: 'Recurring (RD)' },
                { id: 'ppf', label: 'PPF (15 Yr)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  if (t.id === 'ppf') setRate(7.1);
                }}
                className={`py-2.5 px-2 rounded-xl font-bold border cursor-pointer ${
                  tab === t.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'fd' && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">FD Deposit Amount (₹)</label>
                <input
                  type="number"
                  value={principal}
                  onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value)))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-extrabold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Compounding Frequency</label>
                <select value={fdFreq} onChange={(e) => setFdFreq(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold bg-slate-50 text-xs">
                  <option value={4}>Quarterly (Standard Indian Bank)</option>
                  <option value={12}>Monthly</option>
                  <option value={2}>Half-Yearly</option>
                  <option value={1}>Yearly</option>
                </select>
              </div>
            </>
          )}

          {tab === 'rd' && (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Monthly RD Installment (₹)</label>
              <input
                type="number"
                value={monthlyDeposit}
                onChange={(e) => setMonthlyDeposit(Math.max(0, Number(e.target.value)))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-extrabold text-slate-900"
              />
            </div>
          )}

          {tab === 'ppf' && (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Yearly PPF Investment (₹500 – ₹1,50,000)</label>
              <input
                type="number"
                min="500"
                max="150000"
                value={annualPpf}
                onChange={(e) => setAnnualPpf(Math.min(150000, Math.max(0, Number(e.target.value))))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-extrabold text-slate-900"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
              <span>Interest Rate (% p.a.)</span>
              <span className="font-mono text-indigo-600">{rate}%</span>
            </div>
            <input type="range" min="3" max="12" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-indigo-600" />
          </div>

          {tab === 'ppf' ? (
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                <span>PPF Tenure</span>
                <span className="font-mono text-indigo-600">{ppfYears} Years</span>
              </div>
              <input type="range" min="15" max="30" step="5" value={ppfYears} onChange={(e) => setPpfYears(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
          ) : (
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                <span>Tenure</span>
                <span className="font-mono text-indigo-600">{years} Years</span>
              </div>
              <input type="range" min="1" max="20" step="1" value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
          )}
        </div>

        <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col justify-between space-y-6 shadow-md">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Maturity Value</span>
            <p className="text-3xl sm:text-4xl font-black text-white mt-1 break-all">{fmt(maturity)}</p>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Total Amount Deposited</span>
              <span className="font-bold font-mono">{fmt(invested)}</span>
            </div>
            <div className="flex justify-between text-emerald-400">
              <span>Total Interest Earned</span>
              <span className="font-bold font-mono">+{fmt(interestEarned)}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-800/80 text-xs text-slate-300 leading-relaxed">
            {tab === 'ppf'
              ? 'PPF interest and maturity proceeds qualify for EEE (Exempt-Exempt-Exempt) tax status under Indian tax rules.'
              : 'Tip: Check whether 80C tax deductions help lower your tax using our New vs Old Regime Income Tax Calculator.'}
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
