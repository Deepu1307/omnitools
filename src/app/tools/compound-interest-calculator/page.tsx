'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { 
  TrendingUp, 
  ArrowLeft, 
  Sparkles, 
  Calendar, 
  Percent, 
  PiggyBank,
  CheckCircle2,
  ChevronDown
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

export default function CompoundInterestCalculatorPage() {
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');
  const [initialInvestment, setInitialInvestment] = useState<number>(10000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(500);
  const [annualRate, setAnnualRate] = useState<number>(8);
  const [years, setYears] = useState<number>(15);

  // Compounding math: Monthly compounding
  const calculateGrowth = () => {
    const monthlyRate = annualRate / 100 / 12;
    let currentBalance = initialInvestment;
    let totalInvested = initialInvestment;
    const yearlyData = [];

    for (let yr = 1; yr <= years; yr++) {
      for (let m = 0; m < 12; m++) {
        currentBalance = (currentBalance + monthlyContribution) * (1 + monthlyRate);
        totalInvested += monthlyContribution;
      }
      yearlyData.push({
        year: yr,
        totalBalance: Math.round(currentBalance),
        totalInvested: Math.round(totalInvested),
        totalInterest: Math.round(currentBalance - totalInvested),
      });
    }

    const final = yearlyData[yearlyData.length - 1] || {
      totalBalance: initialInvestment,
      totalInvested: initialInvestment,
      totalInterest: 0,
    };

    return { yearlyData, final };
  };

  const { yearlyData, final } = calculateGrowth();
  const interestPercentage = final.totalBalance > 0
    ? Math.round((final.totalInterest / final.totalBalance) * 100)
    : 0;

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Compound Interest & SIP Calculator" slug="compound-interest-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>High CPM Finance Estimator • Monthly Compounding</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Compound Interest & Investment Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">Simulate wealth accumulation with regular monthly investments and compound interest over time in your preferred currency.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Controls Column */}
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <h3 className="font-bold text-base text-slate-800">Investment Parameters</h3>
            {/* Currency Selector */}
            <div className="relative">
              <select
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="pl-2.5 pr-7 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-700 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer appearance-none shadow-2xs transition-colors"
                title="Select Currency"
              >
                {CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.symbol}>
                    {curr.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
              Initial Investment ({currencySymbol})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">{currencySymbol}</span>
              <input
                type="number"
                value={initialInvestment}
                onChange={(e) => setInitialInvestment(Math.max(0, Number(e.target.value)))}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">
              Monthly Contribution ({currencySymbol})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">{currencySymbol}</span>
              <input
                type="number"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value)))}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Expected Annual Return</span>
              <span className="text-emerald-600 font-bold">{annualRate}%</span>
            </div>
            <input
              type="range"
              min="1"
              max="20"
              step="0.5"
              value={annualRate}
              onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Time Horizon (Years)</span>
              <span className="text-emerald-600 font-bold">{years} years</span>
            </div>
            <input
              type="range"
              min="1"
              max="40"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>
        </div>

        {/* Results & Breakdown */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Balance Banner */}
          <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Total Future Wealth</span>
            <div className="mt-2 text-4xl sm:text-5xl font-black text-white tracking-tight">
              {currencySymbol}{final.totalBalance.toLocaleString()}
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-800">
              <div>
                <span className="text-[11px] text-slate-400 uppercase font-semibold">Your Contributions</span>
                <p className="text-xl font-bold text-slate-200 mt-0.5">{currencySymbol}{final.totalInvested.toLocaleString()}</p>
              </div>
              <div>
                <span className="text-[11px] text-emerald-400 uppercase font-semibold">Total Compound Returns</span>
                <p className="text-xl font-bold text-emerald-400 mt-0.5">+{currencySymbol}{final.totalInterest.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Visual Percentage Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Invested Capital ({100 - interestPercentage}%)</span>
              <span className="text-emerald-600">Pure Interest Growth ({interestPercentage}%)</span>
            </div>
            <div className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${100 - interestPercentage}%` }}
                className="h-full bg-slate-400 transition-all duration-300"
              />
              <div
                style={{ width: `${interestPercentage}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
              />
            </div>
          </div>

          {/* Milestone Table Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm overflow-hidden">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3">5-Year Growth Milestones</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-3">Year</th>
                    <th className="py-2.5 px-3">Total Invested</th>
                    <th className="py-2.5 px-3">Interest Earned</th>
                    <th className="py-2.5 px-3 text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {yearlyData
                    .filter((d) => d.year % 5 === 0 || d.year === years)
                    .map((d) => (
                      <tr key={d.year} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-800">Year {d.year}</td>
                        <td className="py-2.5 px-3 text-slate-600">{currencySymbol}{d.totalInvested.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-emerald-600 font-semibold">+{currencySymbol}{d.totalInterest.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">{currencySymbol}{d.totalBalance.toLocaleString()}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
