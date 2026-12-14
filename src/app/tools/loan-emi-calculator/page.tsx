'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import {
  ArrowLeft,
  Landmark,
  SlidersHorizontal,
  GitCompare,
  Sparkles,
  Download,
  Copy,
  Check,
  ChevronDown,
  TrendingDown,
  AlertCircle,
  ShieldCheck,
  Calendar,
  Percent,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import {
  InterestMode,
  calculateLoanDetails,
  calculateRemainingPrincipal,
  computeProcessingFees,
} from '@/lib/loanMath';

const CURRENCIES = [
  { symbol: '₹', code: 'INR', label: 'INR (₹)', locale: 'en-IN' },
  { symbol: '$', code: 'USD', label: 'USD ($)', locale: 'en-US' },
  { symbol: '€', code: 'EUR', label: 'EUR (€)', locale: 'en-US' },
  { symbol: '£', code: 'GBP', label: 'GBP (£)', locale: 'en-GB' },
  { symbol: 'C$', code: 'CAD', label: 'CAD (C$)', locale: 'en-US' },
  { symbol: 'A$', code: 'AUD', label: 'AUD (A$)', locale: 'en-US' },
  { symbol: '¥', code: 'JPY', label: 'JPY (¥)', locale: 'en-US' },
  { symbol: 'AED', code: 'AED', label: 'AED (د.إ)', locale: 'en-US' },
  { symbol: 'SAR', code: 'SAR', label: 'SAR (﷼)', locale: 'en-US' },
  { symbol: 'CHF', code: 'CHF', label: 'CHF', locale: 'en-US' },
  { symbol: 'S$', code: 'SGD', label: 'SGD (S$)', locale: 'en-US' },
  { symbol: 'NZ$', code: 'NZD', label: 'NZD (NZ$)', locale: 'en-US' },
];

type MainTab = 'single' | 'compare';
type ComplexityMode = 'basic' | 'advanced';
type TenureUnit = 'years' | 'months';
type ScheduleView = 'yearly' | 'monthly';

export default function LoanEmiCalculatorPage() {
  // Global controls
  const [mainTab, setMainTab] = useState<MainTab>('single');
  const [complexityMode, setComplexityMode] = useState<ComplexityMode>('basic');
  const [currencyCode, setCurrencyCode] = useState<string>('INR');

  const activeCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const formatMoney = (amount: number, decimals = 0) => {
    const safe = Number.isFinite(amount) ? amount : 0;
    const formatted = Math.abs(safe).toLocaleString(activeCurrency.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${safe < 0 ? '-' : ''}${activeCurrency.symbol}${formatted}`;
  };

  const formatMonths = (totalMonths: number) => {
    const m = Math.max(0, Math.round(totalMonths));
    const yrs = Math.floor(m / 12);
    const rem = m % 12;
    if (yrs === 0) return `${rem} mo${rem === 1 ? '' : 's'}`;
    if (rem === 0) return `${yrs} yr${yrs === 1 ? '' : 's'}`;
    return `${yrs}y ${rem}m`;
  };

  // ================= SINGLE LOAN STATE =================
  const [principal, setPrincipal] = useState<number>(2500000);
  const [annualRate, setAnnualRate] = useState<number>(8.5);
  const [tenureValue, setTenureValue] = useState<number>(20);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years');

  // Advanced Single Loan options
  const [interestMode, setInterestMode] = useState<InterestMode>('reducing');
  const [compoundFrequency, setCompoundFrequency] = useState<1 | 4 | 12>(12);
  const [extraMonthly, setExtraMonthly] = useState<number>(0);
  const [extraYearly, setExtraYearly] = useState<number>(0);
  const [lumpSumAmount, setLumpSumAmount] = useState<number>(0);
  const [lumpSumMonth, setLumpSumMonth] = useState<number>(12);
  const [stepUpPercent, setStepUpPercent] = useState<number>(0);
  const [processingFeeType, setProcessingFeeType] = useState<'percent' | 'fixed'>('percent');
  const [processingFeeValue, setProcessingFeeValue] = useState<number>(0.5);
  const [otherFees, setOtherFees] = useState<number>(0);

  // Schedule UI state
  const [scheduleView, setScheduleView] = useState<ScheduleView>('yearly');
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const tenureMonths = tenureUnit === 'years' ? Math.max(1, Math.round((tenureValue || 0) * 12)) : Math.max(1, Math.round(tenureValue || 0));

  const singleResult = useMemo(() => {
    const isAdv = complexityMode === 'advanced';
    return calculateLoanDetails({
      principal: principal || 0,
      annualRate: annualRate || 0,
      tenureMonths,
      interestMode: isAdv ? interestMode : 'reducing',
      compoundFrequency: isAdv ? compoundFrequency : 12,
      extraMonthly: isAdv ? extraMonthly : 0,
      extraYearly: isAdv ? extraYearly : 0,
      lumpSumAmount: isAdv ? lumpSumAmount : 0,
      lumpSumMonth: isAdv ? lumpSumMonth : 12,
      stepUpPercent: isAdv ? stepUpPercent : 0,
      processingFeeType: isAdv ? processingFeeType : 'fixed',
      processingFeeValue: isAdv ? processingFeeValue : 0,
      otherFees: isAdv ? otherFees : 0,
    });
  }, [
    complexityMode,
    principal,
    annualRate,
    tenureMonths,
    interestMode,
    compoundFrequency,
    extraMonthly,
    extraYearly,
    lumpSumAmount,
    lumpSumMonth,
    stepUpPercent,
    processingFeeType,
    processingFeeValue,
    otherFees,
  ]);

  const applyPreset = (preset: 'home' | 'car' | 'personal' | 'edu') => {
    const isInr = currencyCode === 'INR';
    setTenureUnit('years');
    if (preset === 'home') {
      setPrincipal(isInr ? 5000000 : 350000);
      setAnnualRate(isInr ? 8.5 : 6.5);
      setTenureValue(20);
    } else if (preset === 'car') {
      setPrincipal(isInr ? 1000000 : 35000);
      setAnnualRate(isInr ? 9.2 : 6.9);
      setTenureValue(5);
    } else if (preset === 'personal') {
      setPrincipal(isInr ? 500000 : 15000);
      setAnnualRate(isInr ? 11.5 : 10.5);
      setTenureValue(3);
    } else if (preset === 'edu') {
      setPrincipal(isInr ? 1500000 : 50000);
      setAnnualRate(isInr ? 9.0 : 7.5);
      setTenureValue(10);
    }
  };

  const handleTenureUnitSwitch = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    if (nextUnit === 'months') {
      setTenureValue(Math.max(1, Math.round((tenureValue || 0) * 12)));
    } else {
      setTenureValue(Math.max(1, Math.round(((tenureValue || 12) / 12) * 10) / 10));
    }
    setTenureUnit(nextUnit);
  };

  const handleDownloadCsv = () => {
    const rows =
      scheduleView === 'yearly'
        ? [
            ['Year', 'Opening Balance', 'Principal Paid', 'Interest Paid', 'Extra Paid', 'Total Payment', 'Closing Balance'].join(','),
            ...singleResult.yearlySchedule.map((r) =>
              [
                r.year,
                r.openingBalance.toFixed(2),
                r.principalPaid.toFixed(2),
                r.interestPaid.toFixed(2),
                r.extraPaid.toFixed(2),
                r.totalPayment.toFixed(2),
                r.closingBalance.toFixed(2),
              ].join(',')
            ),
          ]
        : [
            ['Month', 'Opening Balance', 'EMI Paid', 'Principal Paid', 'Interest Paid', 'Extra Paid', 'Total Payment', 'Closing Balance'].join(','),
            ...singleResult.monthlySchedule.map((r) =>
              [
                r.month,
                r.openingBalance.toFixed(2),
                r.emiPaid.toFixed(2),
                r.principalPaid.toFixed(2),
                r.interestPaid.toFixed(2),
                r.extraPaid.toFixed(2),
                r.totalPayment.toFixed(2),
                r.closingBalance.toFixed(2),
              ].join(',')
            ),
          ];

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LocalKit_Loan_Schedule_${scheduleView}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleCopySummary = () => {
    const lines = [
      `Loan Summary (${activeCurrency.code})`,
      `Principal: ${formatMoney(principal)}`,
      `Rate: ${annualRate}% p.a. (${complexityMode === 'advanced' ? interestMode : 'reducing'})`,
      `Tenure: ${formatMonths(tenureMonths)}`,
      `Monthly EMI: ${formatMoney(singleResult.baseEmi, 2)}`,
      `Total Interest: ${formatMoney(singleResult.totalInterest)}`,
      `Total Payable: ${formatMoney(singleResult.totalPaymentWithPrincipal)}`,
      singleResult.upfrontFees > 0 ? `Upfront Fees: ${formatMoney(singleResult.upfrontFees)} (Effective APR: ${singleResult.effectiveApr.toFixed(2)}%)` : '',
      singleResult.interestSaved > 0 ? `Prepayment Savings: ${formatMoney(singleResult.interestSaved)} saved (${formatMonths(singleResult.monthsSaved)} faster)` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(lines);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  // ================= LOAN-TO-LOAN COMPARISON STATE =================
  const [compareScenario, setCompareScenario] = useState<'new_offers' | 'refinance'>('new_offers');

  // Loan A
  const [loanAPrincipal, setLoanAPrincipal] = useState<number>(3000000);
  const [loanARate, setLoanARate] = useState<number>(9.25);
  const [loanATenureVal, setLoanATenureVal] = useState<number>(20);
  const [loanATenureUnit, setLoanATenureUnit] = useState<TenureUnit>('years');
  const [loanAMode, setLoanAMode] = useState<'reducing' | 'flat'>('reducing');
  const [loanAFeeType, setLoanAFeeType] = useState<'percent' | 'fixed'>('percent');
  const [loanAFeeVal, setLoanAFeeVal] = useState<number>(0.5);
  const [loanAPaidMonths, setLoanAPaidMonths] = useState<number>(24);

  // Loan B
  const [syncPrincipalB, setSyncPrincipalB] = useState<boolean>(true);
  const [loanBPrincipal, setLoanBPrincipal] = useState<number>(3000000);
  const [loanBRate, setLoanBRate] = useState<number>(8.35);
  const [loanBTenureVal, setLoanBTenureVal] = useState<number>(18);
  const [loanBTenureUnit, setLoanBTenureUnit] = useState<TenureUnit>('years');
  const [loanBMode, setLoanBMode] = useState<'reducing' | 'flat'>('reducing');
  const [loanBFeeType, setLoanBFeeType] = useState<'percent' | 'fixed'>('percent');
  const [loanBFeeVal, setLoanBFeeVal] = useState<number>(0.5);
  const [topUpAmount, setTopUpAmount] = useState<number>(0);

  const loanATotalMonths =
    loanATenureUnit === 'years'
      ? Math.max(1, Math.round((loanATenureVal || 0) * 12))
      : Math.max(1, Math.round(loanATenureVal || 0));

  const loanBTotalMonths =
    loanBTenureUnit === 'years'
      ? Math.max(1, Math.round((loanBTenureVal || 0) * 12))
      : Math.max(1, Math.round(loanBTenureVal || 0));

  const comparison = useMemo(() => {
    if (compareScenario === 'refinance') {
      const paid = Math.max(0, Math.min(loanATotalMonths - 1, Math.round(loanAPaidMonths || 0)));
      const remainingMonthsA = Math.max(1, loanATotalMonths - paid);
      const rem = calculateRemainingPrincipal(loanAPrincipal, loanARate, loanATotalMonths, paid, loanAMode);

      // Evaluate continuing Loan A for its remaining months (no extra upfront fee now)
      const calcA = calculateLoanDetails({
        principal: rem.remainingPrincipal,
        annualRate: loanARate,
        tenureMonths: remainingMonthsA,
        interestMode: loanAMode,
        processingFeeType: 'fixed',
        processingFeeValue: 0,
      });

      const targetPrincipalB = rem.remainingPrincipal + Math.max(0, topUpAmount || 0);
      const effectiveBPrincipal = syncPrincipalB ? targetPrincipalB : loanBPrincipal;
      const calcB = calculateLoanDetails({
        principal: effectiveBPrincipal,
        annualRate: loanBRate,
        tenureMonths: loanBTotalMonths,
        interestMode: loanBMode,
        processingFeeType: loanBFeeType,
        processingFeeValue: loanBFeeVal,
      });

      const emiDiff = calcA.baseEmi - calcB.baseEmi;
      const totalOutflowA = calcA.totalPaymentWithPrincipal;
      const totalOutflowB = calcB.totalCostIncludingFees;
      const interestDiff = calcA.totalInterest - calcB.totalInterest;
      const netSavingsB = totalOutflowA - totalOutflowB;
      const breakEvenMonths =
        emiDiff > 0 && calcB.upfrontFees > 0 ? Math.ceil(calcB.upfrontFees / emiDiff) : 0;

      return {
        remainingPrincipalA: rem.remainingPrincipal,
        remainingMonthsA,
        effectivePrincipalA: rem.remainingPrincipal,
        effectivePrincipalB: effectiveBPrincipal,
        calcA,
        calcB,
        emiDiff,
        interestDiff,
        netSavingsB,
        breakEvenMonths,
      };
    }

    // New Loan A vs New Loan B
    const calcA = calculateLoanDetails({
      principal: loanAPrincipal,
      annualRate: loanARate,
      tenureMonths: loanATotalMonths,
      interestMode: loanAMode,
      processingFeeType: loanAFeeType,
      processingFeeValue: loanAFeeVal,
    });

    const effectiveBPrincipal = syncPrincipalB ? loanAPrincipal : loanBPrincipal;
    const calcB = calculateLoanDetails({
      principal: effectiveBPrincipal,
      annualRate: loanBRate,
      tenureMonths: loanBTotalMonths,
      interestMode: loanBMode,
      processingFeeType: loanBFeeType,
      processingFeeValue: loanBFeeVal,
    });

    const emiDiff = calcA.baseEmi - calcB.baseEmi;
    const totalOutflowA = calcA.totalCostIncludingFees;
    const totalOutflowB = calcB.totalCostIncludingFees;
    const interestDiff = calcA.totalInterest - calcB.totalInterest;
    const netSavingsB = totalOutflowA - totalOutflowB;
    const feeDiff = Math.max(0, calcB.upfrontFees - calcA.upfrontFees);
    const breakEvenMonths = emiDiff > 0 && feeDiff > 0 ? Math.ceil(feeDiff / emiDiff) : 0;

    return {
      remainingPrincipalA: loanAPrincipal,
      remainingMonthsA: loanATotalMonths,
      effectivePrincipalA: loanAPrincipal,
      effectivePrincipalB: effectiveBPrincipal,
      calcA,
      calcB,
      emiDiff,
      interestDiff,
      netSavingsB,
      breakEvenMonths,
    };
  }, [
    compareScenario,
    loanAPrincipal,
    loanARate,
    loanATotalMonths,
    loanAMode,
    loanAFeeType,
    loanAFeeVal,
    loanAPaidMonths,
    syncPrincipalB,
    loanBPrincipal,
    loanBRate,
    loanBTotalMonths,
    loanBMode,
    loanBFeeType,
    loanBFeeVal,
    topUpAmount,
  ]);

  const flatVsReducingApproxApr = useMemo(() => {
    if (complexityMode !== 'advanced' || interestMode !== 'flat') return 0;
    return singleResult.effectiveApr;
  }, [complexityMode, interestMode, singleResult.effectiveApr]);

  const principalPercent =
    singleResult.totalPaymentWithPrincipal > 0
      ? Math.round((singleResult.totalPrincipal / singleResult.totalPaymentWithPrincipal) * 100)
      : 100;
  const interestPercent = 100 - principalPercent;

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Loan, EMI, Interest & Loan-to-Loan Calculator" slug="loan-emi-calculator" />
      </div>

      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            <span>Basic &amp; Pro Finance • 100% Client-Side Privacy</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Loan, EMI, Interest &amp; Loan-to-Loan Calculator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Calculate monthly EMI, compare Loan A vs Loan B (or balance transfer), simulate prepayments, and export amortization schedules.
          </p>
        </div>

        {/* Currency Selector */}
        <div className="relative shrink-0 self-start md:self-auto">
          <select
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value)}
            className="pl-3 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer appearance-none shadow-2xs transition-colors"
            title="Select Currency"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Primary Feature Tabs: EMI & Interest vs Loan-to-Loan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="inline-flex flex-wrap p-1 rounded-2xl bg-slate-100 border border-slate-200/90 shadow-2xs max-w-full">
          <button
            type="button"
            onClick={() => setMainTab('single')}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'single'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Percent className="w-3.5 h-3.5 shrink-0" />
            <span>EMI &amp; Interest</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab('compare')}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mainTab === 'compare'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5 shrink-0" />
            <span>Loan to Loan (Compare &amp; Refinance)</span>
          </button>
        </div>

        {/* Basic vs Advanced Switcher inside Single Mode */}
        {mainTab === 'single' && (
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setComplexityMode('basic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                complexityMode === 'basic'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Basic Mode
            </button>
            <button
              type="button"
              onClick={() => setComplexityMode('advanced')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                complexityMode === 'advanced'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Advanced</span>
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: SINGLE LOAN (BASIC & ADVANCED)                                 */}
      {/* ===================================================================== */}
      {mainTab === 'single' && (
        <div className="space-y-8">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-semibold mr-1">Quick Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('home')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              🏠 Home Loan
            </button>
            <button
              type="button"
              onClick={() => applyPreset('car')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              🚗 Car Loan
            </button>
            <button
              type="button"
              onClick={() => applyPreset('personal')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              💳 Personal Loan
            </button>
            <button
              type="button"
              onClick={() => applyPreset('edu')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 font-semibold transition-colors cursor-pointer"
            >
              🎓 Education Loan
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
            {/* LEFT COLUMN: INPUTS */}
            <div className="lg:col-span-5 space-y-6 min-w-0">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-base text-slate-800">Loan Details</h3>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {complexityMode === 'basic' ? 'Basic' : 'Advanced'}
                  </span>
                </div>

                {/* Principal Amount */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Loan Amount
                    </label>
                    <span className="text-xs font-bold text-emerald-700">
                      {formatMoney(principal)}
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">
                      {activeCurrency.symbol}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={principal || ''}
                      onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value)))}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                  <input
                    type="range"
                    min={currencyCode === 'INR' ? 50000 : 1000}
                    max={currencyCode === 'INR' ? 20000000 : 1000000}
                    step={currencyCode === 'INR' ? 50000 : 1000}
                    value={Math.min(currencyCode === 'INR' ? 20000000 : 1000000, principal || 0)}
                    onChange={(e) => setPrincipal(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {/* Annual Interest Rate */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Interest Rate (% p.a.)
                    </label>
                    <span className="text-xs font-bold text-emerald-700">{annualRate}%</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.05"
                      value={annualRate}
                      onChange={(e) => setAnnualRate(Math.max(0, Math.min(100, Number(e.target.value))))}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-900 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3.5 top-3 text-xs font-bold text-slate-400">%</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    step="0.1"
                    value={Math.min(30, annualRate || 0)}
                    onChange={(e) => setAnnualRate(parseFloat(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {/* Loan Tenure */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Loan Tenure
                    </label>
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-[11px] bg-slate-50">
                      <button
                        type="button"
                        onClick={() => handleTenureUnitSwitch('years')}
                        className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                          tenureUnit === 'years' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        Years
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTenureUnitSwitch('months')}
                        className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                          tenureUnit === 'months' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                        }`}
                      >
                        Months
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max={tenureUnit === 'years' ? 40 : 480}
                      step={tenureUnit === 'years' ? '0.5' : '1'}
                      value={tenureValue || ''}
                      onChange={(e) => setTenureValue(Math.max(1, Number(e.target.value)))}
                      className="w-full px-4 py-2.5 pr-16 rounded-xl border border-slate-300 text-slate-900 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3.5 top-3 text-xs font-semibold text-slate-400">
                      {tenureUnit === 'years' ? 'yrs' : 'mos'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max={tenureUnit === 'years' ? 30 : 360}
                    step="1"
                    value={Math.min(tenureUnit === 'years' ? 30 : 360, tenureValue || 1)}
                    onChange={(e) => setTenureValue(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>

                {/* ADVANCED CONTROLS PANEL */}
                {complexityMode === 'advanced' && (
                  <div className="pt-4 border-t border-slate-100 space-y-5">
                    {/* Calculation Type */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-indigo-700 block">
                        Interest Calculation Method
                      </label>
                      <div className="relative">
                        <select
                          value={interestMode}
                          onChange={(e) => setInterestMode(e.target.value as InterestMode)}
                          className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none cursor-pointer"
                        >
                          <option value="reducing">Reducing Balance (Standard Bank EMI)</option>
                          <option value="flat">Flat Interest Rate (Dealer / Fixed EMI)</option>
                          <option value="simple">Simple Interest (SI = P × R × T)</option>
                          <option value="compound">Compound Interest (CI Accumulation)</option>
                        </select>
                        <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      </div>
                    </div>

                    {interestMode === 'compound' && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600 block">
                          Compounding Frequency
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { val: 12 as const, label: 'Monthly' },
                            { val: 4 as const, label: 'Quarterly' },
                            { val: 1 as const, label: 'Yearly' },
                          ].map((f) => (
                            <button
                              key={f.val}
                              type="button"
                              onClick={() => setCompoundFrequency(f.val)}
                              className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                compoundFrequency === f.val
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Prepayments (Reducing balance only) */}
                    {interestMode === 'reducing' && (
                      <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Prepayments &amp; EMI Step-Up (Save Interest)</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Extra Monthly ({activeCurrency.symbol})
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={extraMonthly || ''}
                              placeholder="0"
                              onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value)))}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Extra Yearly ({activeCurrency.symbol})
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={extraYearly || ''}
                              placeholder="0"
                              onChange={(e) => setExtraYearly(Math.max(0, Number(e.target.value)))}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              One-Time Lump Sum ({activeCurrency.symbol})
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={lumpSumAmount || ''}
                              placeholder="0"
                              onChange={(e) => setLumpSumAmount(Math.max(0, Number(e.target.value)))}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Pay Lump Sum at Month #
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={tenureMonths}
                              value={lumpSumMonth || ''}
                              onChange={(e) => setLumpSumMonth(Math.max(1, Number(e.target.value)))}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                            <span>Annual EMI Step-Up (% increase / yr)</span>
                            <span className="font-bold text-indigo-700">{stepUpPercent}%</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="25"
                            step="1"
                            value={stepUpPercent}
                            onChange={(e) => setStepUpPercent(Number(e.target.value))}
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </div>
                      </div>
                    )}

                    {/* Processing & Upfront Fees */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                      <span className="text-xs font-bold text-slate-700 block">
                        Processing Fee &amp; Upfront Charges (Effective APR)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-slate-600">
                              Processing Fee
                            </label>
                            <div className="inline-flex rounded border border-slate-200 text-[10px] bg-white">
                              <button
                                type="button"
                                onClick={() => setProcessingFeeType('percent')}
                                className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                                  processingFeeType === 'percent' ? 'bg-slate-800 text-white' : 'text-slate-500'
                                }`}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                onClick={() => setProcessingFeeType('fixed')}
                                className={`px-1.5 py-0.5 font-bold cursor-pointer ${
                                  processingFeeType === 'fixed' ? 'bg-slate-800 text-white' : 'text-slate-500'
                                }`}
                              >
                                {activeCurrency.symbol}
                              </button>
                            </div>
                          </div>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={processingFeeValue || ''}
                            placeholder="0"
                            onChange={(e) => setProcessingFeeValue(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                            Other Charges ({activeCurrency.symbol})
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={otherFees || ''}
                            placeholder="0"
                            onChange={(e) => setOtherFees(Math.max(0, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: RESULTS & SCHEDULE */}
            <div className="lg:col-span-7 space-y-6 min-w-0">
              {/* Primary Banner */}
              <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-5 sm:p-7 text-white shadow-lg space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {complexityMode === 'advanced' && interestMode === 'compound'
                      ? 'Total Maturity Amount'
                      : 'Monthly EMI Payment'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-emerald-200 border border-white/15">
                      {formatMonths(singleResult.actualMonths)}
                    </span>
                    {complexityMode === 'advanced' && (singleResult.upfrontFees > 0 || interestMode === 'flat' || interestMode === 'compound') && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        Effective APR: {singleResult.effectiveApr.toFixed(2)}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div className="text-3xl sm:text-5xl font-black tracking-tight break-all">
                    {complexityMode === 'advanced' && interestMode === 'compound'
                      ? formatMoney(singleResult.totalPaymentWithPrincipal)
                      : formatMoney(singleResult.baseEmi, singleResult.baseEmi < 1000 ? 2 : 0)}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
                  >
                    {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSummary ? 'Copied!' : 'Copy Summary'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-white/10">
                  <div>
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                      Principal Amount
                    </span>
                    <span className="text-lg font-bold text-white mt-0.5 block">
                      {formatMoney(singleResult.totalPrincipal)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-amber-300 uppercase font-semibold block">
                      Total Interest Payable
                    </span>
                    <span className="text-lg font-bold text-amber-300 mt-0.5 block">
                      {formatMoney(singleResult.totalInterest)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-emerald-300 uppercase font-semibold block">
                      Total Amount ({singleResult.upfrontFees > 0 ? 'incl. Fees' : 'P + I'})
                    </span>
                    <span className="text-lg font-bold text-emerald-300 mt-0.5 block">
                      {formatMoney(
                        singleResult.upfrontFees > 0
                          ? singleResult.totalCostIncludingFees
                          : singleResult.totalPaymentWithPrincipal
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Prepayment Savings Banner */}
              {singleResult.interestSaved > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-white/20 shrink-0">
                      <TrendingDown className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm sm:text-base">
                        You Save {formatMoney(singleResult.interestSaved)} in Interest!
                      </h4>
                      <p className="text-xs text-emerald-100 mt-0.5">
                        Debt-free <strong>{formatMonths(singleResult.monthsSaved)} faster</strong> (in{' '}
                        {formatMonths(singleResult.actualMonths)} instead of {formatMonths(tenureMonths)}).
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Flat Rate Educational Warning */}
              {complexityMode === 'advanced' && interestMode === 'flat' && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-amber-800">Flat Rate vs True Reducing APR</strong>
                    <p className="mt-0.5 text-amber-700 leading-relaxed">
                      A <strong>{annualRate}% Flat Rate</strong> calculates interest on the original principal for the full tenure, which equals a true reducing-balance APR of{' '}
                      <strong>{flatVsReducingApproxApr.toFixed(2)}% p.a.</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Principal vs Interest Visual Breakdown Bar */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
                  <span className="text-slate-700">
                    Principal ({principalPercent}%) • {formatMoney(singleResult.totalPrincipal)}
                  </span>
                  <span className="text-amber-600">
                    Interest ({interestPercent}%) • {formatMoney(singleResult.totalInterest)}
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    style={{ width: `${principalPercent}%` }}
                    className="h-full bg-emerald-500 transition-all duration-300"
                  />
                  <div
                    style={{ width: `${interestPercent}%` }}
                    className="h-full bg-amber-400 transition-all duration-300"
                  />
                </div>
                {singleResult.upfrontFees > 0 && (
                  <div className="text-[11px] text-slate-500 pt-1">
                    Upfront Processing &amp; Other Fees: <strong>{formatMoney(singleResult.upfrontFees)}</strong>
                  </div>
                )}
              </div>

              {/* Amortization Schedule */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">Repayment Amortization Schedule</h4>
                    <p className="text-[11px] text-slate-400">
                      {scheduleView === 'yearly'
                        ? `${singleResult.yearlySchedule.length} yearly periods`
                        : `${singleResult.monthlySchedule.length} monthly installments`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setScheduleView('yearly')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                          scheduleView === 'yearly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        Yearly
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleView('monthly')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                          scheduleView === 'monthly' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        Monthly
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-96 rounded-xl border border-slate-100">
                  <table className="w-full text-xs text-left whitespace-nowrap">
                    <thead className="bg-slate-50 text-slate-500 uppercase sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">{scheduleView === 'yearly' ? 'Year' : 'Month'}</th>
                        <th className="py-2.5 px-3">Opening</th>
                        <th className="py-2.5 px-3">Principal</th>
                        <th className="py-2.5 px-3">Interest</th>
                        {singleResult.interestSaved > 0 && <th className="py-2.5 px-3">Extra Paid</th>}
                        <th className="py-2.5 px-3 text-right">Closing Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scheduleView === 'yearly'
                        ? singleResult.yearlySchedule.map((row) => (
                            <tr key={row.year} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-3 font-bold text-slate-800">Year {row.year}</td>
                              <td className="py-2.5 px-3 text-slate-600">{formatMoney(row.openingBalance)}</td>
                              <td className="py-2.5 px-3 text-emerald-700 font-semibold">{formatMoney(row.principalPaid)}</td>
                              <td className="py-2.5 px-3 text-amber-700 font-semibold">{formatMoney(row.interestPaid)}</td>
                              {singleResult.interestSaved > 0 && (
                                <td className="py-2.5 px-3 text-indigo-600 font-semibold">{formatMoney(row.extraPaid)}</td>
                              )}
                              <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                {formatMoney(row.closingBalance)}
                              </td>
                            </tr>
                          ))
                        : singleResult.monthlySchedule.map((row) => (
                            <tr key={row.month} className="hover:bg-slate-50/80">
                              <td className="py-2 px-3 font-bold text-slate-800">Mo {row.month}</td>
                              <td className="py-2 px-3 text-slate-600">{formatMoney(row.openingBalance)}</td>
                              <td className="py-2 px-3 text-emerald-700 font-semibold">{formatMoney(row.principalPaid)}</td>
                              <td className="py-2 px-3 text-amber-700 font-semibold">{formatMoney(row.interestPaid)}</td>
                              {singleResult.interestSaved > 0 && (
                                <td className="py-2 px-3 text-indigo-600 font-semibold">{formatMoney(row.extraPaid)}</td>
                              )}
                              <td className="py-2 px-3 text-right font-bold text-slate-900">
                                {formatMoney(row.closingBalance)}
                              </td>
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: LOAN TO LOAN COMPARISON & REFINANCE                            */}
      {/* ===================================================================== */}
      {mainTab === 'compare' && (
        <div className="space-y-6">
          {/* Scenario Sub-Toggle: New Offer vs Balance Transfer / Refinance */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Loan-to-Loan Comparison Type</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare two new bank offers side-by-side, or calculate savings when transferring an existing loan.
              </p>
            </div>

            <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setCompareScenario('new_offers')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  compareScenario === 'new_offers'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Offer A vs Offer B
              </button>
              <button
                type="button"
                onClick={() => setCompareScenario('refinance')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  compareScenario === 'refinance'
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Refinance / Balance Transfer
              </button>
            </div>
          </div>

          {/* Side-by-side Loan A & Loan B Input Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LOAN A */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4 min-w-0">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    A
                  </span>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900">
                    {compareScenario === 'refinance' ? 'Current Existing Loan A' : 'Loan Offer A'}
                  </h4>
                </div>
                <select
                  value={loanAMode}
                  onChange={(e) => setLoanAMode(e.target.value as 'reducing' | 'flat')}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <option value="reducing">Reducing EMI</option>
                  <option value="flat">Flat Rate</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-semibold uppercase text-slate-500 block mb-1">
                    {compareScenario === 'refinance' ? 'Original Principal' : 'Loan Amount'} ({activeCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={loanAPrincipal || ''}
                    onChange={(e) => setLoanAPrincipal(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase text-slate-500 block mb-1">
                    Interest Rate (% p.a.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={loanARate}
                    onChange={(e) => setLoanARate(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-500">
                      {compareScenario === 'refinance' ? 'Original Tenure' : 'Tenure'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setLoanATenureUnit(loanATenureUnit === 'years' ? 'months' : 'years')}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {loanATenureUnit === 'years' ? 'Switch to Months' : 'Switch to Years'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={loanATenureVal || ''}
                      onChange={(e) => setLoanATenureVal(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2 pr-12 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">
                      {loanATenureUnit === 'years' ? 'yrs' : 'mos'}
                    </span>
                  </div>
                </div>

                {compareScenario === 'new_offers' ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold uppercase text-slate-500">
                        Processing Fee
                      </label>
                      <button
                        type="button"
                        onClick={() => setLoanAFeeType(loanAFeeType === 'percent' ? 'fixed' : 'percent')}
                        className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {loanAFeeType === 'percent' ? 'In %' : `In ${activeCurrency.symbol}`}
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={loanAFeeVal || ''}
                      placeholder="0"
                      onChange={(e) => setLoanAFeeVal(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-semibold uppercase text-slate-500 block mb-1">
                      Months Already Paid
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={Math.max(0, loanATotalMonths - 1)}
                      value={loanAPaidMonths}
                      onChange={(e) => setLoanAPaidMonths(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                    />
                  </div>
                )}
              </div>

              {compareScenario === 'refinance' && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-600">Remaining Balance on Loan A:</span>
                  <span className="font-extrabold text-slate-900">
                    {formatMoney(comparison.remainingPrincipalA)} ({formatMonths(comparison.remainingMonthsA)} left)
                  </span>
                </div>
              )}
            </div>

            {/* LOAN B */}
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 sm:p-6 shadow-sm space-y-4 min-w-0">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    B
                  </span>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900">
                    {compareScenario === 'refinance' ? 'New Balance Transfer / Loan B' : 'Loan Offer B'}
                  </h4>
                </div>
                <select
                  value={loanBMode}
                  onChange={(e) => setLoanBMode(e.target.value as 'reducing' | 'flat')}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <option value="reducing">Reducing EMI</option>
                  <option value="flat">Flat Rate</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1 gap-2">
                    <label className="text-[11px] font-semibold uppercase text-slate-500">
                      Loan B Amount ({activeCurrency.symbol})
                    </label>
                    <label className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={syncPrincipalB}
                        onChange={(e) => setSyncPrincipalB(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span>{compareScenario === 'refinance' ? 'Auto Balance' : 'Same as A'}</span>
                    </label>
                  </div>
                  <input
                    type="number"
                    min="0"
                    disabled={syncPrincipalB}
                    value={syncPrincipalB ? Math.round(comparison.effectivePrincipalB) : loanBPrincipal || ''}
                    onChange={(e) => setLoanBPrincipal(Math.max(0, Number(e.target.value)))}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm font-bold ${
                      syncPrincipalB
                        ? 'border-slate-200 bg-slate-50 text-slate-500'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase text-slate-500 block mb-1">
                    New Interest Rate (% p.a.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={loanBRate}
                    onChange={(e) => setLoanBRate(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-500">
                      New Tenure
                    </label>
                    <button
                      type="button"
                      onClick={() => setLoanBTenureUnit(loanBTenureUnit === 'years' ? 'months' : 'years')}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {loanBTenureUnit === 'years' ? 'Switch to Months' : 'Switch to Years'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={loanBTenureVal || ''}
                      onChange={(e) => setLoanBTenureVal(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2 pr-12 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-semibold">
                      {loanBTenureUnit === 'years' ? 'yrs' : 'mos'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-semibold uppercase text-slate-500">
                      {compareScenario === 'refinance' ? 'Transfer Fee' : 'Processing Fee'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setLoanBFeeType(loanBFeeType === 'percent' ? 'fixed' : 'percent')}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      {loanBFeeType === 'percent' ? 'In %' : `In ${activeCurrency.symbol}`}
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={loanBFeeVal || ''}
                    placeholder="0"
                    onChange={(e) => setLoanBFeeVal(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                  />
                </div>
              </div>

              {compareScenario === 'refinance' && (
                <div>
                  <label className="text-[11px] font-semibold uppercase text-slate-500 block mb-1">
                    Optional Top-Up Loan Amount ({activeCurrency.symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={topUpAmount || ''}
                    placeholder="0"
                    onChange={(e) => setTopUpAmount(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Winner Verdict Banner */}
          <div
            className={`rounded-2xl p-5 sm:p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              Math.abs(comparison.netSavingsB) < 1
                ? 'bg-slate-800'
                : comparison.netSavingsB > 0
                ? 'bg-gradient-to-r from-emerald-600 to-teal-700'
                : 'bg-gradient-to-r from-slate-900 to-indigo-950'
            }`}
          >
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/80 block">
                Loan-to-Loan Net Verdict (After All Interest &amp; Fees)
              </span>
              <h3 className="text-xl sm:text-2xl font-black">
                {Math.abs(comparison.netSavingsB) < 1
                  ? 'Both Loans Have Nearly Equal Total Cost'
                  : comparison.netSavingsB > 0
                  ? `Loan B Saves You ${formatMoney(comparison.netSavingsB)} Overall!`
                  : `Loan A is Cheaper by ${formatMoney(Math.abs(comparison.netSavingsB))}`}
              </h3>
              <p className="text-xs text-white/85">
                {comparison.emiDiff > 0
                  ? `Monthly EMI drops by ${formatMoney(comparison.emiDiff)}/mo with Loan B.`
                  : comparison.emiDiff < 0
                  ? `Loan B monthly EMI is ${formatMoney(Math.abs(comparison.emiDiff))}/mo higher (often due to shorter tenure).`
                  : 'Both loans have the same monthly EMI.'}
                {comparison.breakEvenMonths > 0 && ` Fee break-even: ${comparison.breakEvenMonths} months.`}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-xl bg-white/15 backdrop-blur-xs text-xs">
                <span className="text-white/75 block">Interest Difference</span>
                <span className="font-extrabold text-base">
                  {comparison.interestDiff >= 0 ? 'Save ' : '+'}
                  {formatMoney(Math.abs(comparison.interestDiff))}
                </span>
              </div>
            </div>
          </div>

          {/* Side-by-side Metrics Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h4 className="font-bold text-sm text-slate-900 mb-4">Side-by-Side Financial Breakdown</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Metric</th>
                    <th className="py-3 px-4">
                      {compareScenario === 'refinance' ? 'Loan A (Continue)' : 'Loan Offer A'}
                    </th>
                    <th className="py-3 px-4 text-indigo-700">
                      {compareScenario === 'refinance' ? 'Loan B (Transfer)' : 'Loan Offer B'}
                    </th>
                    <th className="py-3 px-4 text-right">Difference (B vs A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-700">Principal Evaluated</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{formatMoney(comparison.effectivePrincipalA)}</td>
                    <td className="py-3 px-4 font-bold text-indigo-700">{formatMoney(comparison.effectivePrincipalB)}</td>
                    <td className="py-3 px-4 text-right text-slate-500">
                      {formatMoney(comparison.effectivePrincipalB - comparison.effectivePrincipalA)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-700">Monthly EMI</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{formatMoney(comparison.calcA.baseEmi, 2)}</td>
                    <td className="py-3 px-4 font-bold text-indigo-700">{formatMoney(comparison.calcB.baseEmi, 2)}</td>
                    <td
                      className={`py-3 px-4 text-right font-bold ${
                        comparison.emiDiff > 0 ? 'text-emerald-600' : comparison.emiDiff < 0 ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      {comparison.emiDiff > 0 ? '-' : comparison.emiDiff < 0 ? '+' : ''}
                      {formatMoney(Math.abs(comparison.emiDiff), 2)}/mo
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-700">Total Interest Payable</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{formatMoney(comparison.calcA.totalInterest)}</td>
                    <td className="py-3 px-4 font-bold text-indigo-700">{formatMoney(comparison.calcB.totalInterest)}</td>
                    <td
                      className={`py-3 px-4 text-right font-bold ${
                        comparison.interestDiff > 0 ? 'text-emerald-600' : comparison.interestDiff < 0 ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      {comparison.interestDiff > 0 ? 'Save ' : '+'}
                      {formatMoney(Math.abs(comparison.interestDiff))}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-700">Processing / Transfer Fees</td>
                    <td className="py-3 px-4 text-slate-700">{formatMoney(comparison.calcA.upfrontFees)}</td>
                    <td className="py-3 px-4 text-slate-700">{formatMoney(comparison.calcB.upfrontFees)}</td>
                    <td className="py-3 px-4 text-right text-slate-500">
                      {formatMoney(comparison.calcB.upfrontFees - comparison.calcA.upfrontFees)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-700">Effective True APR</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{comparison.calcA.effectiveApr.toFixed(2)}%</td>
                    <td className="py-3 px-4 font-semibold text-indigo-700">{comparison.calcB.effectiveApr.toFixed(2)}%</td>
                    <td className="py-3 px-4 text-right text-slate-500">
                      {(comparison.calcB.effectiveApr - comparison.calcA.effectiveApr).toFixed(2)}%
                    </td>
                  </tr>
                  <tr className="bg-slate-50/70">
                    <td className="py-3 px-4 font-extrabold text-slate-900">Total Cost (P + I + Fees)</td>
                    <td className="py-3 px-4 font-extrabold text-slate-900">
                      {formatMoney(
                        compareScenario === 'refinance'
                          ? comparison.calcA.totalPaymentWithPrincipal
                          : comparison.calcA.totalCostIncludingFees
                      )}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-indigo-700">
                      {formatMoney(comparison.calcB.totalCostIncludingFees)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-extrabold ${
                        comparison.netSavingsB > 0 ? 'text-emerald-600' : comparison.netSavingsB < 0 ? 'text-rose-600' : 'text-slate-600'
                      }`}
                    >
                      {comparison.netSavingsB > 0 ? 'Save ' : '+'}
                      {formatMoney(Math.abs(comparison.netSavingsB))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Notice */}
      <div className="mt-8 bg-slate-50 rounded-2xl border border-slate-200 p-5 flex items-start gap-3 text-xs text-slate-600">
        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-800 block">100% Private In-Browser Calculations</strong>
          <p className="mt-0.5 leading-relaxed">
            Your loan figures, interest rates, prepayments, and refinance comparisons never leave your device. Zero tracking, zero signups.
          </p>
        </div>
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
