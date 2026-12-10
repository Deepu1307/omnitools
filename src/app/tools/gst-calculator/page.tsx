'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Receipt, Copy, Check } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'What is the formula for GST Exclusive vs GST Inclusive?',
    a: 'To add GST (Exclusive): GST = Base Amount × (Rate / 100). To extract GST from a GST-inclusive price: Base = Total / (1 + Rate / 100), and GST = Total − Base.',
  },
  {
    q: 'How is GST split between CGST, SGST, and IGST?',
    a: 'For intra-state supplies, total GST splits 50/50 into Central GST (CGST) and State GST (SGST). For inter-state supplies, the entire tax is charged as Integrated GST (IGST).',
  },
];

const SLABS = [0, 3, 5, 12, 18, 28];

export default function GstCalculatorPage() {
  const [amount, setAmount] = useState<number>(10000);
  const [gstRate, setGstRate] = useState<number>(18);
  const [mode, setMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [supplyType, setSupplyType] = useState<'intrastate' | 'interstate'>('intrastate');
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');
  const [copied, setCopied] = useState(false);

  const safeAmt = Math.max(0, Number(amount) || 0);
  const basePrice = mode === 'exclusive' ? safeAmt : safeAmt / (1 + gstRate / 100);
  const gstAmount = mode === 'exclusive' ? (safeAmt * gstRate) / 100 : safeAmt - basePrice;
  const totalPrice = mode === 'exclusive' ? safeAmt + gstAmount : safeAmt;

  const fmt = (n: number) =>
    `${currencySymbol}${n.toLocaleString(currencySymbol === '₹' ? 'en-IN' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const handleCopy = () => {
    const summary = `Tax Mode: ${mode === 'exclusive' ? 'GST Exclusive (Added)' : 'GST Inclusive (Removed)'} @ ${gstRate}%\nTaxable Value: ${fmt(basePrice)}\n${
      supplyType === 'intrastate'
        ? `CGST (${gstRate / 2}%): ${fmt(gstAmount / 2)}\nSGST (${gstRate / 2}%): ${fmt(gstAmount / 2)}`
        : `IGST (${gstRate}%): ${fmt(gstAmount)}`
    }\nTotal Invoice Amount: ${fmt(totalPrice)}`;
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="GST Calculator India" slug="gst-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Receipt className="w-3.5 h-3.5" />
          <span>India GST Slabs • CGST / SGST / IGST</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">GST Calculator (Add or Remove GST)</h1>
        <p className="text-sm text-slate-500 mt-1">
          Compute net taxable value, CGST + SGST or IGST tax splits, and final invoice totals instantly in INR.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Inputs */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase text-slate-500">Tax Calculation Type</span>
            <select
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              aria-label="Select Currency"
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50"
            >
              <option value="₹">INR (₹)</option>
              <option value="$">USD ($)</option>
              <option value="€">EUR (€)</option>
              <option value="£">GBP (£)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setMode('exclusive')}
              className={`py-2.5 px-3 rounded-xl font-bold border cursor-pointer ${
                mode === 'exclusive' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              + Add GST (Exclusive)
            </button>
            <button
              type="button"
              onClick={() => setMode('inclusive')}
              className={`py-2.5 px-3 rounded-xl font-bold border cursor-pointer ${
                mode === 'inclusive' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              − Remove GST (Inclusive)
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
              {mode === 'exclusive' ? `Original Amount (${currencySymbol})` : `Total GST-Inclusive Amount (${currencySymbol})`}
            </label>
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-lg font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-2">GST Tax Slab (%)</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
              {SLABS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setGstRate(s)}
                  className={`py-2 rounded-xl font-bold border cursor-pointer ${
                    gstRate === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {s}%
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Custom %:</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={gstRate}
                onChange={(e) => setGstRate(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Supply Region</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSupplyType('intrastate')}
                className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
                  supplyType === 'intrastate' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Intra-State (CGST + SGST)
              </button>
              <button
                type="button"
                onClick={() => setSupplyType('interstate')}
                className={`py-2 px-3 rounded-xl font-bold border cursor-pointer ${
                  supplyType === 'interstate' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Inter-State (IGST)
              </button>
            </div>
          </div>
        </div>

        {/* Result Breakdown */}
        <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col justify-between space-y-6 shadow-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Invoice Tax Breakdown</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Breakdown'}</span>
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-400">Net Invoice Total</p>
              <p className="text-3xl sm:text-4xl font-black text-white mt-0.5 break-all">{fmt(totalPrice)}</p>
            </div>

            <div className="space-y-2.5 border-t border-slate-800 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Net Taxable Base Amount</span>
                <span className="font-bold font-mono">{fmt(basePrice)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Total GST ({gstRate}%)</span>
                <span className="font-bold font-mono">{fmt(gstAmount)}</span>
              </div>
              {supplyType === 'intrastate' ? (
                <>
                  <div className="flex justify-between text-xs text-slate-300 pl-3 border-l border-slate-700">
                    <span>CGST ({gstRate / 2}%)</span>
                    <span className="font-mono font-semibold">{fmt(gstAmount / 2)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-300 pl-3 border-l border-slate-700">
                    <span>SGST ({gstRate / 2}%)</span>
                    <span className="font-mono font-semibold">{fmt(gstAmount / 2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-xs text-slate-300 pl-3 border-l border-slate-700">
                  <span>IGST ({gstRate}%)</span>
                  <span className="font-mono font-semibold">{fmt(gstAmount)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 text-xs text-slate-300">
            Need a printable GST invoice? Open{' '}
            <Link href="/tools/invoice-generator" className="text-indigo-400 underline font-bold">
              Instant Invoice Maker
            </Link>
            .
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
