'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { 
  BadgePercent, 
  ArrowLeft, 
  Sparkles, 
  TrendingUp, 
  ShoppingBag,
  Info,
  ChevronDown,
  Coins
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';

const CURRENCIES = [
  { symbol: '₹', code: 'INR', label: 'INR (₹)' },
  { symbol: '$', code: 'USD', label: 'USD ($)' },
  { symbol: '€', code: 'EUR', label: 'EUR (€)' },
  { symbol: '£', code: 'GBP', label: 'GBP (£)' },
  { symbol: 'C$', code: 'CAD', label: 'CAD (C$)' },
  { symbol: 'A$', code: 'AUD', label: 'AUD (A$)' },
  { symbol: '¥', code: 'JPY', label: 'JPY (¥)' },
  { symbol: 'AED', code: 'AED', label: 'AED (د.إ)' },
  { symbol: 'SAR', code: 'SAR', label: 'SAR (﷼)' },
  { symbol: 'CHF', code: 'CHF', label: 'CHF' },
  { symbol: 'S$', code: 'SGD', label: 'SGD (S$)' },
  { symbol: 'NZ$', code: 'NZD', label: 'NZD (NZ$)' },
];

export default function ProfitMarginCalculatorPage() {
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');
  const [costPrice, setCostPrice] = useState<number | ''>(40);
  const [sellingPrice, setSellingPrice] = useState<number | ''>(100);

  const numCost = Number(costPrice) || 0;
  const numSelling = Number(sellingPrice) || 0;

  // Calculations
  const grossProfit = numSelling - numCost;
  const profitMarginPercent = numSelling > 0 ? (grossProfit / numSelling) * 100 : 0;
  const markupPercent = numCost > 0 ? (grossProfit / numCost) * 100 : 0;

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Profit Margin & Markup Calculator" slug="profit-margin-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <BadgePercent className="w-3.5 h-3.5" />
          <span>Retail & Small Business Essential • Instant Pricing Math</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Profit Margin & Markup Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">Calculate your gross profit, profit margin percentage, and markup rate for products and services in any currency.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <h3 className="font-bold text-base text-slate-800">Cost & Revenue Inputs</h3>
            {/* Currency Selector */}
            <div className="relative">
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="pl-3 pr-8 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-700 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer appearance-none shadow-2xs transition-colors"
                title="Select Currency"
              >
                {CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.symbol}>
                    {curr.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
              Cost of Goods / Service Cost ({currencySymbol})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">{currencySymbol}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={costPrice}
                placeholder="40"
                onChange={(e) => setCostPrice(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-lg font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">What it costs you to manufacture, buy, or deliver.</span>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
              Selling Price ({currencySymbol})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">{currencySymbol}</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={sellingPrice}
                placeholder="100"
                onChange={(e) => setSellingPrice(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-lg font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">What you charge your client or customer.</span>
          </div>
        </div>

        {/* Results Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Profit Breakdown</span>

            <div className={`p-4 rounded-2xl border ${grossProfit >= 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'}`}>
              <span className={`text-xs font-bold uppercase block ${grossProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                {grossProfit >= 0 ? 'Gross Profit' : 'Gross Loss'}
              </span>
              <span className={`text-3xl font-black mt-1 block ${grossProfit >= 0 ? 'text-emerald-950' : 'text-rose-950'}`}>
                {grossProfit >= 0 ? `${currencySymbol}${grossProfit.toFixed(2)}` : `-${currencySymbol}${Math.abs(grossProfit).toFixed(2)}`}
              </span>
              <span className={`text-[11px] ${grossProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {grossProfit >= 0 ? 'Net revenue remaining after product cost' : 'Warning: Currently selling below cost price (Loss)'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                <span className="text-[11px] font-bold text-indigo-800 uppercase block">Profit Margin</span>
                <span className="text-2xl font-black text-indigo-950 mt-0.5 block">
                  {profitMarginPercent.toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-400">Profit as % of revenue</span>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                <span className="text-[11px] font-bold text-amber-800 uppercase block">Markup Rate</span>
                <span className="text-2xl font-black text-amber-950 mt-0.5 block">
                  {markupPercent.toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-400">Profit as % of your cost</span>
              </div>
            </div>
          </div>

          {/* Quick Pricing Rule of Thumb */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-600">
            <strong>Pro Tip:</strong> Margin can never exceed 100%, whereas Markup can be 200%, 300% or higher. For healthy retail, aim for at least <strong>50%–60% margin</strong>.
          </div>
        </div>
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
