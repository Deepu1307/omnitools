'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calculator, CheckCircle2 } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'How much salaried income is tax-free under the New Tax Regime (FY 2025-26)?',
    a: 'Resident salaried taxpayers get a ₹75,000 Standard Deduction plus Section 87A rebate up to ₹12,00,000 taxable income — making up to ₹12,75,000 gross salary tax-free.',
  },
  {
    q: 'Does this include 4% Health & Education Cess?',
    a: 'Yes, both regimes add 4% Health & Education Cess on basic tax after rebate, plus marginal relief just above ₹12,00,000 taxable income in the New Regime.',
  },
];

function computeNewRegimeTax(gross: number, isSalaried: boolean) {
  const stdDed = isSalaried ? 75000 : 0;
  const taxable = Math.max(0, gross - stdDed);

  let basicTax = 0;
  if (taxable > 400000) basicTax += (Math.min(taxable, 800000) - 400000) * 0.05;
  if (taxable > 800000) basicTax += (Math.min(taxable, 1200000) - 800000) * 0.1;
  if (taxable > 1200000) basicTax += (Math.min(taxable, 1600000) - 1200000) * 0.15;
  if (taxable > 1600000) basicTax += (Math.min(taxable, 2000000) - 1600000) * 0.2;
  if (taxable > 2000000) basicTax += (Math.min(taxable, 2400000) - 2000000) * 0.25;
  if (taxable > 2400000) basicTax += (taxable - 2400000) * 0.3;

  // Section 87A rebate up to ₹12L taxable + marginal relief above ₹12L
  if (taxable <= 1200000) {
    basicTax = 0;
  } else {
    const excessAbove12L = taxable - 1200000;
    if (basicTax > excessAbove12L) {
      basicTax = excessAbove12L;
    }
  }

  const cess = basicTax * 0.04;
  return { taxable, stdDed, basicTax: Math.round(basicTax), cess: Math.round(cess), totalTax: Math.round(basicTax + cess) };
}

function computeOldRegimeTax(gross: number, isSalaried: boolean, totalDeductions: number) {
  const stdDed = isSalaried ? 50000 : 0;
  const taxable = Math.max(0, gross - stdDed - totalDeductions);

  let basicTax = 0;
  if (taxable > 250000) basicTax += (Math.min(taxable, 500000) - 250000) * 0.05;
  if (taxable > 500000) basicTax += (Math.min(taxable, 1000000) - 500000) * 0.2;
  if (taxable > 1000000) basicTax += (taxable - 1000000) * 0.3;

  if (taxable <= 500000) {
    basicTax = 0;
  }
  const cess = basicTax * 0.04;
  return { taxable, stdDed, basicTax: Math.round(basicTax), cess: Math.round(cess), totalTax: Math.round(basicTax + cess) };
}

export default function IncomeTaxCalculatorPage() {
  const [grossIncome, setGrossIncome] = useState<number>(1500000);
  const [isSalaried, setIsSalaried] = useState<boolean>(true);
  const [ded80C, setDed80C] = useState<number>(150000);
  const [ded80D, setDed80D] = useState<number>(25000);
  const [dedHraHomeLoan, setDedHraHomeLoan] = useState<number>(120000);
  const [dedNps, setDedNps] = useState<number>(50000);

  const oldDeductions = Math.min(150000, ded80C) + Math.max(0, ded80D) + Math.max(0, dedHraHomeLoan) + Math.min(50000, dedNps);
  const newRes = computeNewRegimeTax(grossIncome, isSalaried);
  const oldRes = computeOldRegimeTax(grossIncome, isSalaried, oldDeductions);
  const savings = Math.abs(oldRes.totalTax - newRes.totalTax);
  const winner = newRes.totalTax <= oldRes.totalTax ? 'New Regime' : 'Old Regime';

  const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="India Income Tax Calculator" slug="income-tax-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Calculator className="w-3.5 h-3.5" />
          <span>FY 2025-26 / AY 2026-27 • New vs Old Regime</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">India Income Tax Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Compare New Tax Regime (₹12.75L effective salaried exemption) vs Old Tax Regime deductions side-by-side in INR.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
          <div>
            <div className="flex justify-between font-bold text-slate-600 mb-1.5">
              <span>Gross Annual Income (₹)</span>
              <span className="font-mono text-indigo-600">{fmt(grossIncome)}</span>
            </div>
            <input
              type="number"
              min="0"
              step="50000"
              value={grossIncome}
              onChange={(e) => setGrossIncome(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base font-extrabold text-slate-900"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-700 cursor-pointer">
            <input type="checkbox" checked={isSalaried} onChange={(e) => setIsSalaried(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
            <span>Salaried / Pensioner (Applies Standard Deduction)</span>
          </label>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <p className="font-extrabold uppercase text-slate-400 text-[11px]">Old Regime Deductions (Optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">80C (Max ₹1.5L)</label>
                <input type="number" value={ded80C} onChange={(e) => setDed80C(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">80D Health Ins.</label>
                <input type="number" value={ded80D} onChange={(e) => setDed80D(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">HRA / 24(b) Home Loan</label>
                <input type="number" value={dedHraHomeLoan} onChange={(e) => setDedHraHomeLoan(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">NPS 80CCD(1B)</label>
                <input type="number" value={dedNps} onChange={(e) => setDedNps(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div className="text-xs sm:text-sm">
              <strong className="text-emerald-900">Recommended: {winner}</strong>
              <p className="text-emerald-700 font-medium">
                {savings === 0
                  ? 'Both regimes yield the exact same zero/equal tax liability.'
                  : `Saves ${fmt(savings)} per year (${fmt(savings / 12)}/month extra take-home).`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`rounded-3xl p-5 border ${winner === 'New Regime' ? 'bg-slate-900 text-white border-slate-800 shadow-md' : 'bg-white text-slate-900 border-slate-200'}`}>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400">New Regime (FY 25-26)</span>
              <p className="text-3xl font-black mt-1 font-mono">{fmt(newRes.totalTax)}</p>
              <div className="mt-4 pt-3 border-t border-slate-700/30 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2 opacity-80"><span>Std Deduction</span><span className="whitespace-nowrap">{fmt(newRes.stdDed)}</span></div>
                <div className="flex justify-between gap-2 opacity-80"><span>Taxable Income</span><span className="whitespace-nowrap">{fmt(newRes.taxable)}</span></div>
                <div className="flex justify-between gap-2 opacity-80"><span>Tax + 4% Cess</span><span className="whitespace-nowrap text-right">{fmt(newRes.basicTax)} + {fmt(newRes.cess)}</span></div>
                <div className="flex justify-between gap-2 font-bold text-emerald-400 pt-1"><span>Annual In-Hand</span><span className="whitespace-nowrap">{fmt(grossIncome - newRes.totalTax)}</span></div>
              </div>
            </div>

            <div className={`rounded-3xl p-5 border ${winner === 'Old Regime' ? 'bg-slate-900 text-white border-slate-800 shadow-md' : 'bg-white text-slate-900 border-slate-200'}`}>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-500">Old Regime</span>
              <p className="text-3xl font-black mt-1 font-mono">{fmt(oldRes.totalTax)}</p>
              <div className="mt-4 pt-3 border-t border-slate-700/30 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2 opacity-80"><span>Std + Deductions</span><span className="whitespace-nowrap">{fmt(oldRes.stdDed + oldDeductions)}</span></div>
                <div className="flex justify-between gap-2 opacity-80"><span>Taxable Income</span><span className="whitespace-nowrap">{fmt(oldRes.taxable)}</span></div>
                <div className="flex justify-between gap-2 opacity-80"><span>Tax + 4% Cess</span><span className="whitespace-nowrap text-right">{fmt(oldRes.basicTax)} + {fmt(oldRes.cess)}</span></div>
                <div className="flex justify-between gap-2 font-bold text-emerald-500 pt-1"><span>Annual In-Hand</span><span className="whitespace-nowrap">{fmt(grossIncome - oldRes.totalTax)}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
