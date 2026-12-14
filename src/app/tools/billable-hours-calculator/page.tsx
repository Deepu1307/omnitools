'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Receipt,
  ShieldCheck,
  Printer,
  ChevronDown,
  Play,
  Pause,
  RotateCcw,
  Download,
  Bookmark,
  Check,
  Copy,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import ShareToolButton from '@/components/ShareToolButton';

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

type RoundingIncrement = 1 | 6 | 15;

interface BillingItem {
  id: string;
  description: string;
  hours: number;
  minutes: number;
}

interface SavedTimesheet {
  id: string;
  clientName: string;
  currencySymbol: string;
  hourlyRate: number;
  retainerPaid: number;
  taxPercent: number;
  incrementMins: RoundingIncrement;
  items: BillingItem[];
  savedAt: string;
}

const BILLABLE_FAQS = [
  {
    q: 'How do 6-minute (0.1 hour) legal billing increments work?',
    a: 'An hour has 60 minutes, so each tenth of an hour (0.1 hr) equals 6 minutes. For example, 1 to 6 minutes rounds up to 0.1 hrs, 15 minutes rounds up to 0.3 hrs, and 45 minutes rounds up to 0.8 hrs.',
  },
  {
    q: 'Can I switch between exact minutes and 15-minute consulting increments?',
    a: 'Yes. Switch anytime between 1 min (Exact), 6 min (0.1 hr Legal), or 15 min (0.25 hr Consulting) — every row total recalculates automatically.',
  },
  {
    q: 'Can I track live client work with the built-in stopwatch?',
    a: 'Click Start Timer while working on a task, then click Log Time to Sheet to append that exact tracked session straight into your itemized billable sheet.',
  },
];

function computeRoundedHours(hours: number, minutes: number, incrementMins: RoundingIncrement): number {
  const safeH = Math.max(0, hours || 0);
  const safeM = Math.max(0, minutes || 0);
  if (incrementMins === 1) return safeH + safeM / 60;
  if (incrementMins === 15) return safeH + (Math.ceil(safeM / 15) * 0.25);
  return safeH + Math.ceil(safeM / 6) / 10;
}

function formatTimer(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function BillableHoursCalculatorPage() {
  const [currencySymbol, setCurrencySymbol] = useState<string>('₹');
  const [hourlyRate, setHourlyRate] = useState<number>(2500);
  const [retainerPaid, setRetainerPaid] = useState<number>(5000);
  const [taxPercent, setTaxPercent] = useState<number>(0);
  const [incrementMins, setIncrementMins] = useState<RoundingIncrement>(6);
  const [clientName, setClientName] = useState<string>('Acme Legal Matter #104');
  const [items, setItems] = useState<BillingItem[]>([
    { id: '1', description: 'Contract review & clause markup', hours: 2, minutes: 15 },
    { id: '2', description: 'Client consultation & discovery call', hours: 1, minutes: 30 },
    { id: '3', description: 'Drafting response & compliance notes', hours: 0, minutes: 45 },
  ]);

  // Live work stopwatch
  const [timerTask, setTimerTask] = useState<string>('Live Work Session');
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [copiedSlip, setCopiedSlip] = useState<boolean>(false);
  const [savedSheets, setSavedSheets] = useState<SavedTimesheet[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('localkit_billable_sheets');
      if (raw) setSavedSheets(JSON.parse(raw));
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const persistSheets = (next: SavedTimesheet[]) => {
    setSavedSheets(next);
    try {
      localStorage.setItem('localkit_billable_sheets', JSON.stringify(next));
    } catch (_) {}
  };

  const handleLogTimer = () => {
    if (elapsedSec <= 0) return;
    const totalMins = Math.max(1, Math.ceil(elapsedSec / 60));
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    setItems((prev) => [
      ...prev,
      { id: Date.now().toString(), description: timerTask.trim() || 'Live Tracked Session', hours: h, minutes: m },
    ]);
    setTimerRunning(false);
    setElapsedSec(0);
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: Date.now().toString(), description: 'Research & documentation', hours: 1, minutes: 0 },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateItem = (id: string, field: keyof BillingItem, val: string | number) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: val } : item)));
  };

  const totalDecimalHours = items.reduce(
    (sum, item) => sum + computeRoundedHours(item.hours, item.minutes, incrementMins),
    0
  );
  const subtotalFees = totalDecimalHours * hourlyRate;
  const taxAmount = (subtotalFees * Math.max(0, taxPercent)) / 100;
  const grossWithTax = subtotalFees + taxAmount;
  const balanceDue = grossWithTax - retainerPaid;

  const handleSaveSheet = () => {
    const entry: SavedTimesheet = {
      id: Date.now().toString(),
      clientName: clientName || 'Untitled Client',
      currencySymbol,
      hourlyRate,
      retainerPaid,
      taxPercent,
      incrementMins,
      items,
      savedAt: new Date().toLocaleDateString(),
    };
    persistSheets([entry, ...savedSheets].slice(0, 6));
  };

  const handleExportCsv = () => {
    const header = 'Task Description,Hours,Minutes,Billed Decimal Hrs,Line Amount\n';
    const body = items
      .map((item) => {
        const dec = computeRoundedHours(item.hours, item.minutes, incrementMins);
        const amt = dec * hourlyRate;
        const safeDesc = `"${item.description.replace(/"/g, '""')}"`;
        return `${safeDesc},${item.hours},${item.minutes},${dec.toFixed(2)},${amt.toFixed(2)}`;
      })
      .join('\n');
    const footer = `\nSubtotal,,,${totalDecimalHours.toFixed(2)},${subtotalFees.toFixed(2)}\nTax (${taxPercent}%),,,,${taxAmount.toFixed(2)}\nLess Retainer,,,,-${retainerPaid.toFixed(2)}\nBalance Due,,,,${Math.max(0, balanceDue).toFixed(2)}`;
    const blob = new Blob([header + body + footer], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(clientName || 'timesheet').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = () => {
    const text = `Client: ${clientName}\nTotal Hours: ${totalDecimalHours.toFixed(2)} hrs (${incrementMins}-min increment)\nSubtotal: ${currencySymbol}${subtotalFees.toFixed(2)}\nTax (${taxPercent}%): ${currencySymbol}${taxAmount.toFixed(2)}\nRetainer Applied: -${currencySymbol}${retainerPaid.toFixed(2)}\nBalance Due: ${currencySymbol}${Math.max(0, balanceDue).toFixed(2)}`;
    navigator.clipboard.writeText(text);
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 2000);
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex items-center justify-between gap-2 mb-6 print:hidden">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="Billable Hours & Legal Fee Calculator" slug="billable-hours-calculator" />
      </div>

      <div className="mb-6 print:hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 mb-3">
          <Receipt className="w-3.5 h-3.5" />
          <span>Live Work Timer • 1 / 6 / 15-Min Increments • Retainer &amp; Tax</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Billable Hours, Timer &amp; Increment Chart Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Track active sessions live, round by 6-minute (0.1 hr) legal or 15-minute consulting increments, save client sheets locally, and export CSV or PDF statements.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          <button
            type="button"
            onClick={() => {
              setClientName('Legal Advisory Matter #104');
              setIncrementMins(6);
              setHourlyRate(3500);
              setRetainerPaid(5000);
              setTaxPercent(18);
              setItems([
                { id: 'l1', description: 'Contract Review & Redlines', hours: 1, minutes: 24 },
                { id: 'l2', description: 'Client Strategy Call', hours: 0, minutes: 18 },
              ]);
            }}
            className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors"
          >
            Legal 6-Min Preset
          </button>
          <button
            type="button"
            onClick={() => {
              setClientName('Product Sprint Consulting');
              setIncrementMins(15);
              setHourlyRate(2000);
              setRetainerPaid(0);
              setTaxPercent(18);
              setItems([
                { id: 'c1', description: 'UI Architecture & Workshop', hours: 2, minutes: 30 },
                { id: 'c2', description: 'QA & Performance Review', hours: 1, minutes: 15 },
              ]);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
          >
            Consulting 15-Min Preset
          </button>
        </div>
      </div>

      {/* Live Work Session Stopwatch */}
      <div className="mb-6 bg-slate-900 text-white rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
          <div className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 font-mono text-xl font-black text-amber-400 text-center shrink-0">
            {formatTimer(elapsedSec)}
          </div>
          <input
            type="text"
            value={timerTask}
            onChange={(e) => setTimerTask(e.target.value)}
            placeholder="What are you working on right now?"
            aria-label="Live session task name"
            className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setTimerRunning((r) => !r)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              timerRunning ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
            }`}
          >
            {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
          </button>
          <button
            onClick={handleLogTimer}
            disabled={elapsedSec === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log to Sheet</span>
          </button>
          <button
            onClick={() => {
              setTimerRunning(false);
              setElapsedSec(0);
            }}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Reset stopwatch"
            aria-label="Reset stopwatch"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Inputs Section */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 print:border-none print:shadow-none print:p-0">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-3 print:hidden">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                {([
                  { val: 1 as RoundingIncrement, label: 'Exact (1m)' },
                  { val: 6 as RoundingIncrement, label: '0.1 hr (6m Legal)' },
                  { val: 15 as RoundingIncrement, label: '0.25 hr (15m)' },
                ]).map((opt) => (
                  <button
                    key={opt.val}
                    onClick={() => setIncrementMins(opt.val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      incrementMins === opt.val ? 'bg-white text-amber-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <select
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  className="pl-2.5 pr-7 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-700 hover:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer appearance-none shadow-2xs transition-colors"
                  aria-label="Select Currency"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-4 border-b border-slate-100">
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="text-xs font-semibold text-slate-500 block mb-1">Client / Matter</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Rate ({currencySymbol}/hr)</label>
                <input
                  type="number"
                  min="0"
                  value={hourlyRate || ''}
                  onChange={(e) => setHourlyRate(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Retainer ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  value={retainerPaid || ''}
                  onChange={(e) => setRetainerPaid(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1">Tax / GST (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={taxPercent || ''}
                  onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Itemized Tasks */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Itemized Time Entries</span>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    onClick={handleSaveSheet}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-all"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save Sheet</span>
                  </button>
                  <button
                    onClick={addItem}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Entry</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                {items.map((item) => {
                  const decimal = computeRoundedHours(item.hours, item.minutes, incrementMins);
                  const lineTotal = decimal * hourlyRate;

                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center gap-3"
                    >
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        placeholder="Task description..."
                        className="flex-1 w-full sm:w-auto px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 bg-white"
                      />

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <input
                            type="number"
                            min="0"
                            value={item.hours}
                            onChange={(e) => updateItem(item.id, 'hours', parseInt(e.target.value, 10) || 0)}
                            aria-label="Hours"
                            className="w-12 px-1.5 py-1 rounded border border-slate-300 text-center font-bold text-slate-800 bg-white"
                          />
                          <span>h</span>
                          <input
                            type="number"
                            min="0"
                            max="59"
                            value={item.minutes}
                            onChange={(e) => updateItem(item.id, 'minutes', parseInt(e.target.value, 10) || 0)}
                            aria-label="Minutes"
                            className="w-12 px-1.5 py-1 rounded border border-slate-300 text-center font-bold text-slate-800 bg-white"
                          />
                          <span>m</span>
                        </div>

                        <span className="text-xs font-bold text-slate-700 w-16 text-right font-mono">
                          {decimal.toFixed(2)} h
                        </span>

                        <span className="text-xs font-bold text-indigo-700 w-24 text-right font-mono">
                          {currencySymbol}{lineTotal.toFixed(2)}
                        </span>

                        {items.length > 1 && (
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 transition-colors print:hidden"
                            aria-label="Remove entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Saved Client Sheets */}
          {savedSheets.length > 0 && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 print:hidden">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Saved Client Timesheets</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {savedSheets.map((sheet) => (
                  <div key={sheet.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                    <button
                      onClick={() => {
                        setClientName(sheet.clientName);
                        setCurrencySymbol(sheet.currencySymbol);
                        setHourlyRate(sheet.hourlyRate);
                        setRetainerPaid(sheet.retainerPaid);
                        setTaxPercent(sheet.taxPercent);
                        setIncrementMins(sheet.incrementMins);
                        setItems(sheet.items);
                      }}
                      className="text-left min-w-0 flex-1 hover:text-indigo-600"
                    >
                      <p className="font-bold text-slate-800 truncate">{sheet.clientName}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {sheet.items.length} entries • {sheet.currencySymbol}{sheet.hourlyRate}/hr • {sheet.savedAt}
                      </p>
                    </button>
                    <button
                      onClick={() => persistSheets(savedSheets.filter((s) => s.id !== sheet.id))}
                      className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                      aria-label="Delete saved sheet"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Fee Summary Slip */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 shrink-0">Fee Statement</span>
              <span className="text-[11px] font-medium text-slate-400 truncate">{clientName || 'General'}</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center gap-2 text-slate-300">
                <span>Billable Hours ({incrementMins}m):</span>
                <span className="font-bold text-white text-base font-mono whitespace-nowrap">
                  {totalDecimalHours.toFixed(2)} hrs
                </span>
              </div>
              <div className="flex justify-between items-center gap-2 text-slate-300">
                <span>Hourly Rate:</span>
                <span className="font-bold text-white font-mono whitespace-nowrap">
                  {currencySymbol}{hourlyRate.toFixed(2)}/hr
                </span>
              </div>
              <div className="flex justify-between items-center gap-2 text-slate-300">
                <span>Subtotal Fees:</span>
                <span className="font-bold text-white font-mono whitespace-nowrap">
                  {currencySymbol}{subtotalFees.toFixed(2)}
                </span>
              </div>
              {taxPercent > 0 && (
                <div className="flex justify-between items-center gap-2 text-slate-300">
                  <span>Tax / GST ({taxPercent}%):</span>
                  <span className="font-bold text-white font-mono whitespace-nowrap">
                    +{currencySymbol}{taxAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center gap-2 text-emerald-400">
                <span>Less Retainer:</span>
                <span className="font-bold font-mono whitespace-nowrap">-{currencySymbol}{retainerPaid.toFixed(2)}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <span className="text-xs text-slate-400 block">Total Balance Due</span>
              <div className="text-3xl font-extrabold text-amber-400 mt-1 font-mono">
                {currencySymbol}{Math.max(0, balanceDue).toFixed(2)}
              </div>
              {balanceDue < 0 && (
                <p className="text-xs text-emerald-400 mt-1">
                  Retainer Credit Remaining: {currencySymbol}{Math.abs(balanceDue).toFixed(2)}
                </p>
              )}
            </div>

            <div className="space-y-2 print:hidden">
              <button
                onClick={() => window.print()}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save Fee Slip PDF</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleExportCsv}
                  className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={handleCopySummary}
                  className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedSlip ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSlip ? 'Copied!' : 'Copy Slip'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-2 text-xs text-slate-600 print:hidden">
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Client Confidential</span>
            </h4>
            <p className="leading-relaxed">
              Client matters, rates, saved sheets, and live timers stay strictly in your local browser memory — never transmitted to external servers.
            </p>
          </div>
        </div>
      </div>

      {/* Crawlable 6-Minute (0.1 hr) Legal Billable Hours Chart */}
      <section className="mt-10 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm print:hidden">
        <h2 className="text-lg font-extrabold text-slate-900 mb-1">
          6-Minute (0.1 Hour) Legal Billable Hours Conversion Chart
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Standard Tenth-of-an-Hour reference used by law firms, consultants, and freelancers to convert exact worked minutes into decimal billable hours.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {[
            { mins: '1 – 6 min', dec: '0.1 hr' },
            { mins: '7 – 12 min', dec: '0.2 hr' },
            { mins: '13 – 18 min', dec: '0.3 hr' },
            { mins: '19 – 24 min', dec: '0.4 hr' },
            { mins: '25 – 30 min', dec: '0.5 hr' },
            { mins: '31 – 36 min', dec: '0.6 hr' },
            { mins: '37 – 42 min', dec: '0.7 hr' },
            { mins: '43 – 48 min', dec: '0.8 hr' },
            { mins: '49 – 54 min', dec: '0.9 hr' },
            { mins: '55 – 60 min', dec: '1.0 hr' },
          ].map((row) => (
            <div key={row.dec} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-600">{row.mins}</span>
              <span className="font-extrabold font-mono text-indigo-700">{row.dec}</span>
            </div>
          ))}
        </div>
      </section>

      <ToolFaqSection faqs={BILLABLE_FAQS} />
      <div className="mt-8 print:hidden">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
