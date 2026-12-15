'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import {
  Cloud,
  ArrowLeft,
  TrendingDown,
  ChevronDown,
  Copy,
  Check,
  Download,
  Bookmark,
  Trash2,
  ScrollText,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import ShareToolButton from '@/components/ShareToolButton';

const CURRENCY_RATES: Record<string, { symbol: string; rate: number; label: string }> = {
  INR: { symbol: '₹', rate: 86.5, label: 'INR (₹)' },
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
  CAD: { symbol: 'C$', rate: 1.39, label: 'CAD (C$)' },
  AUD: { symbol: 'A$', rate: 1.55, label: 'AUD (A$)' },
};

const WORKLOAD_PRESETS = [
  { label: 'SaaS Startup', storageTB: 1, egressTB: 1.5, readOps: 5, writeOps: 1, logGB: 50, logDays: 30 },
  { label: 'Cloudflare R2 (Zero Egress)', storageTB: 5, egressTB: 50, readOps: 40, writeOps: 3, logGB: 20, logDays: 30 },
  { label: 'Media / CDN App', storageTB: 10, egressTB: 35, readOps: 30, writeOps: 2, logGB: 120, logDays: 30 },
  { label: 'AI / ML Dataset', storageTB: 25, egressTB: 5, readOps: 15, writeOps: 5, logGB: 80, logDays: 90 },
  { label: 'Log Archive Heavy', storageTB: 5, egressTB: 0.5, readOps: 2, writeOps: 10, logGB: 500, logDays: 90 },
];

interface SavedScenario {
  id: string;
  name: string;
  storageTB: number;
  egressTB: number;
  logGB: number;
  cheapestProvider: string;
  cheapestUsd: number;
}

const CLOUD_FAQS = [
  {
    q: 'How do you calculate monthly cloud object storage and egress costs?',
    a: 'Total cloud storage cost equals (Storage GB × per-GB storage rate) + (Outbound Egress GB × bandwidth rate) + (GET/PUT API operations fees) + (optional cloud logging ingestion & retention fees).',
  },
  {
    q: 'Why does Cloudflare R2 save so much on high-egress workloads?',
    a: 'Cloudflare R2 charges $0 for outbound internet egress bandwidth, whereas AWS S3 ($0.09/GB) and Google Cloud Storage ($0.12/GB) bill heavily per gigabyte downloaded.',
  },
  {
    q: 'How is cloud logging pricing factored in this estimator?',
    a: 'Toggle or adjust monthly Log Ingestion (GB/mo) and Retention Days to compare AWS CloudWatch Logs ($0.50/GB ingest + $0.03/GB/mo), GCP Cloud Logging ($0.50/GB after 50 GB free), Azure Logs, and low-cost bucket archiving.',
  },
  {
    q: 'Are saved scenarios private?',
    a: 'Yes. Saved cost baselines and calculations run 100% in your local browser and persist in localStorage only on your device.',
  },
];

export default function CloudCostCalculatorPage() {
  const [currencyCode, setCurrencyCode] = useState<string>('INR');
  const [storageTB, setStorageTB] = useState<number>(5);
  const [egressTB, setEgressTB] = useState<number>(2);
  const [readOpsMillions, setReadOpsMillions] = useState<number>(10);
  const [writeOpsMillions, setWriteOpsMillions] = useState<number>(1);
  const [logIngestGB, setLogIngestGB] = useState<number>(100);
  const [logRetentionDays, setLogRetentionDays] = useState<number>(30);
  const [horizonMonths, setHorizonMonths] = useState<1 | 12 | 36>(1);
  const [vmVCpus, setVmVCpus] = useState<number>(4);
  const [vmRamGb, setVmRamGb] = useState<number>(16);
  const [copiedMd, setCopiedMd] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('localkit_cloud_scenarios');
      if (raw) setSavedScenarios(JSON.parse(raw));
    } catch (_) {}
  }, []);

  const persistScenarios = (next: SavedScenario[]) => {
    setSavedScenarios(next);
    try {
      localStorage.setItem('localkit_cloud_scenarios', JSON.stringify(next));
    } catch (_) {}
  };

  const curr = CURRENCY_RATES[currencyCode] || CURRENCY_RATES.INR;
  const currSym = curr.symbol;
  const mult = curr.rate * horizonMonths;

  // Retained compressed logs (~25% of raw ingest size retained per month window)
  const retentionMonths = Math.max(1, logRetentionDays / 30);
  const storedLogsGB = logIngestGB * 0.25 * retentionMonths;

  // Pricing constants (Standard Tiers + Logging) in USD/mo
  const awsStorageUsd = storageTB * 1024 * 0.023;
  const awsEgressUsd = egressTB * 1024 * 0.09;
  const awsOpsUsd = readOpsMillions * 1000 * 0.0004 + writeOpsMillions * 1000 * 0.005;
  const awsLogUsd = logIngestGB * 0.5 + storedLogsGB * 0.03;

  const gcpStorageUsd = storageTB * 1024 * 0.02;
  const gcpEgressUsd = egressTB * 1024 * 0.12;
  const gcpOpsUsd = readOpsMillions * 1000 * 0.0004 + writeOpsMillions * 1000 * 0.005;
  const gcpBillableLogGB = Math.max(0, logIngestGB - 50); // 50GB free tier/mo
  const gcpLogUsd = gcpBillableLogGB * 0.5 + (logRetentionDays > 30 ? storedLogsGB * 0.01 : 0);

  const azureStorageUsd = storageTB * 1024 * 0.018;
  const azureEgressUsd = egressTB * 1024 * 0.087;
  const azureOpsUsd = readOpsMillions * 1000 * 0.0004 + writeOpsMillions * 1000 * 0.005;
  const azureLogUsd = logIngestGB * 0.5 + (logRetentionDays > 31 ? storedLogsGB * 0.1 : 0); // Basic Logs + Archive

  const r2StorageUsd = storageTB * 1024 * 0.015;
  const r2EgressUsd = 0;
  const r2OpsUsd = readOpsMillions * 0.36 + writeOpsMillions * 4.5;
  const r2LogUsd = storedLogsGB * 0.015; // R2 Logpush direct archive

  const b2StorageUsd = storageTB * 1024 * 0.006;
  const b2PaidEgressTB = Math.max(0, egressTB - storageTB * 3);
  const b2EgressUsd = b2PaidEgressTB * 1024 * 0.01;
  const b2OpsUsd = 0;
  const b2LogUsd = storedLogsGB * 0.006;

  const providers = [
    {
      name: 'Cloudflare R2',
      storage: r2StorageUsd * mult,
      egress: r2EgressUsd * mult,
      ops: r2OpsUsd * mult,
      logging: r2LogUsd * mult,
      usdMonthly: r2StorageUsd + r2EgressUsd + r2OpsUsd + r2LogUsd,
      badge: 'Zero Egress Fees',
    },
    {
      name: 'Backblaze B2',
      storage: b2StorageUsd * mult,
      egress: b2EgressUsd * mult,
      ops: b2OpsUsd * mult,
      logging: b2LogUsd * mult,
      usdMonthly: b2StorageUsd + b2EgressUsd + b2OpsUsd + b2LogUsd,
      badge: 'Lowest Base Storage',
    },
    {
      name: 'AWS S3 + CloudWatch',
      storage: awsStorageUsd * mult,
      egress: awsEgressUsd * mult,
      ops: awsOpsUsd * mult,
      logging: awsLogUsd * mult,
      usdMonthly: awsStorageUsd + awsEgressUsd + awsOpsUsd + awsLogUsd,
    },
    {
      name: 'GCP Storage + Logging',
      storage: gcpStorageUsd * mult,
      egress: gcpEgressUsd * mult,
      ops: gcpOpsUsd * mult,
      logging: gcpLogUsd * mult,
      usdMonthly: gcpStorageUsd + gcpEgressUsd + gcpOpsUsd + gcpLogUsd,
    },
    {
      name: 'Azure Blob + Logs',
      storage: azureStorageUsd * mult,
      egress: azureEgressUsd * mult,
      ops: azureOpsUsd * mult,
      logging: azureLogUsd * mult,
      usdMonthly: azureStorageUsd + azureEgressUsd + azureOpsUsd + azureLogUsd,
    },
  ]
    .map((p) => ({ ...p, total: p.storage + p.egress + p.ops + p.logging }))
    .sort((a, b) => a.total - b.total);

  const cheapest = providers[0];
  const mostExpensive = providers[providers.length - 1];
  const potentialSavings = Math.round(mostExpensive.total - cheapest.total);

  const applyPreset = (p: (typeof WORKLOAD_PRESETS)[number]) => {
    setStorageTB(p.storageTB);
    setEgressTB(p.egressTB);
    setReadOpsMillions(p.readOps);
    setWriteOpsMillions(p.writeOps);
    setLogIngestGB(p.logGB);
    setLogRetentionDays(p.logDays);
  };

  const handleSaveScenario = () => {
    const entry: SavedScenario = {
      id: Date.now().toString(),
      name: `${storageTB}TB / ${egressTB}TB Egress / ${logIngestGB}GB Logs`,
      storageTB,
      egressTB,
      logGB: logIngestGB,
      cheapestProvider: cheapest.name,
      cheapestUsd: cheapest.usdMonthly,
    };
    persistScenarios([entry, ...savedScenarios].slice(0, 6));
  };

  const handleCopyMarkdown = () => {
    const horizonLabel = horizonMonths === 1 ? 'Monthly' : horizonMonths === 12 ? '1-Year' : '3-Year';
    const rows = providers
      .map(
        (p) =>
          `| ${p.name} | ${currSym}${p.storage.toFixed(2)} | ${currSym}${p.egress.toFixed(2)} | ${currSym}${p.logging.toFixed(2)} | ${currSym}${p.total.toFixed(2)} |`
      )
      .join('\n');
    const md = `### Cloud Cost Estimate (${horizonLabel} • ${storageTB}TB Storage, ${egressTB}TB Egress, ${logIngestGB}GB/mo Logs)\n\n| Provider | Storage | Egress | Logging | Total |\n| :--- | ---: | ---: | ---: | ---: |\n${rows}`;
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleExportCsv = () => {
    const header = 'Provider,Storage,Egress,API Ops,Cloud Logging,Total\n';
    const body = providers
      .map((p) =>
        [p.name, p.storage.toFixed(2), p.egress.toFixed(2), p.ops.toFixed(2), p.logging.toFixed(2), p.total.toFixed(2)].join(',')
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloud-cost-estimate-${storageTB}tb.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="Cloud Storage, Egress & Logging Calculator" slug="cloud-cost-calculator" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200/80 mb-3">
            <Cloud className="w-3.5 h-3.5" />
            <span>Storage, Egress & Cloud Logging Estimator</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Cloud Storage, Egress & Logging Calculator</h1>
          <p className="text-sm text-slate-500 mt-1">
            Compare AWS S3, Google Cloud, Azure, Cloudflare R2, and Backblaze B2 across object storage, bandwidth egress, API ops, and cloud logging pricing.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            {([1, 12, 36] as const).map((m) => (
              <button
                key={m}
                onClick={() => setHorizonMonths(m)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  horizonMonths === m ? 'bg-white text-cyan-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 1 ? '1 Mo' : m === 12 ? '1 Yr' : '3 Yr'}
              </button>
            ))}
          </div>

          <div className="relative">
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="pl-3 pr-8 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer appearance-none shadow-2xs transition-colors"
              aria-label="Display Currency"
            >
              {Object.entries(CURRENCY_RATES).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Workload Presets */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Quick Presets:</span>
        {WORKLOAD_PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => applyPreset(preset)}
            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-cyan-400 hover:text-cyan-700 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Savings Highlight */}
      {potentialSavings > 0 && (
        <div className="mb-8 p-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 rounded-xl shrink-0">
              <TrendingDown className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base">
                Potential {horizonMonths === 1 ? 'Monthly' : horizonMonths === 12 ? '1-Year' : '3-Year'} Savings: {currSym}
                {potentialSavings.toLocaleString()}
              </h4>
              <p className="text-xs text-emerald-100">
                Switching to <strong>{cheapest.name}</strong> eliminates up to{' '}
                {mostExpensive.total > 0 ? Math.round((potentialSavings / mostExpensive.total) * 100) : 0}% vs {mostExpensive.name}.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={handleSaveScenario}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Save Scenario</span>
            </button>
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-bold transition-colors"
            >
              {copiedMd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMd ? 'Copied MD!' : 'Copy Markdown'}</span>
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-8">
        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Total Object Storage</span>
            <span>{storageTB} TB ({(storageTB * 1024).toFixed(0)} GB)</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="100"
            step="0.5"
            value={storageTB}
            onChange={(e) => setStorageTB(parseFloat(e.target.value))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
          <span className="text-[11px] text-slate-400">Standard tier data stored at rest</span>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Monthly Egress / Download</span>
            <span>{egressTB} TB ({(egressTB * 1024).toFixed(0)} GB)</span>
          </div>
          <input
            type="range"
            min="0"
            max="50"
            step="0.5"
            value={egressTB}
            onChange={(e) => setEgressTB(parseFloat(e.target.value))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
          <span className="text-[11px] text-slate-400">Outbound traffic to clients or CDN</span>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Read Operations (GET)</span>
            <span>{readOpsMillions} Million / mo</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="50"
            step="0.5"
            value={readOpsMillions}
            onChange={(e) => setReadOpsMillions(parseFloat(e.target.value))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Write Operations (PUT/POST)</span>
            <span>{writeOpsMillions} Million / mo</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="20"
            step="0.5"
            value={writeOpsMillions}
            onChange={(e) => setWriteOpsMillions(parseFloat(e.target.value))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
        </div>

        {/* Cloud Logging Estimator */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span className="inline-flex items-center gap-1.5">
              <ScrollText className="w-3.5 h-3.5 text-cyan-600" />
              <span>Cloud Logging Ingestion</span>
            </span>
            <span>{logIngestGB} GB / mo</span>
          </div>
          <input
            type="range"
            min="0"
            max="2000"
            step="10"
            value={logIngestGB}
            onChange={(e) => setLogIngestGB(parseFloat(e.target.value))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
          <span className="text-[11px] text-slate-400">App/audit logs ingested into CloudWatch, Cloud Logging, or archived</span>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
            <span>Log Retention Window</span>
            <span>{logRetentionDays} Days</span>
          </div>
          <input
            type="range"
            min="7"
            max="365"
            step="7"
            value={logRetentionDays}
            onChange={(e) => setLogRetentionDays(parseInt(e.target.value, 10))}
            className="w-full accent-cyan-600 cursor-pointer"
          />
          <span className="text-[11px] text-slate-400">Compressed archival footprint (~25% raw ratio)</span>
        </div>
      </div>

      {/* Saved Scenarios Bar */}
      {savedScenarios.length > 0 && (
        <div className="mb-8 bg-slate-50 rounded-2xl border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Saved Workloads (Local Browser)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedScenarios.map((sc) => (
              <div key={sc.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <button
                  onClick={() => {
                    setStorageTB(sc.storageTB);
                    setEgressTB(sc.egressTB);
                    setLogIngestGB(sc.logGB);
                  }}
                  className="text-left min-w-0 flex-1 hover:text-cyan-700"
                >
                  <p className="font-bold text-slate-800 truncate">{sc.name}</p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    Best: {sc.cheapestProvider} ({currSym}{(sc.cheapestUsd * mult).toFixed(2)})
                  </p>
                </button>
                <button
                  onClick={() => persistScenarios(savedScenarios.filter((x) => x.id !== sc.id))}
                  className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                  aria-label="Remove saved workload"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comparison Cards / Table */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-slate-900">
          Estimated {horizonMonths === 1 ? 'Monthly' : horizonMonths === 12 ? '1-Year' : '3-Year'} Cost Breakdown
        </h3>
        <div className="grid grid-cols-1 gap-4">
          {providers.map((p, index) => (
            <div
              key={p.name}
              className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                index === 0 ? 'bg-emerald-50/60 border-emerald-300 shadow-sm' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-base text-slate-900">{p.name}</h4>
                  {p.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                      {p.badge}
                    </span>
                  )}
                  {index === 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-600 text-white">
                      Lowest Total
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
                  <span>Storage: <strong>{currSym}{p.storage.toFixed(2)}</strong></span>
                  <span>Egress: <strong>{currSym}{p.egress.toFixed(2)}</strong></span>
                  <span>Ops: <strong>{currSym}{p.ops.toFixed(2)}</strong></span>
                  <span>Logging: <strong>{currSym}{p.logging.toFixed(2)}</strong></span>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-2xl font-black text-slate-900">
                  {currSym}{p.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs text-slate-400 block">
                  / {horizonMonths === 1 ? 'month' : horizonMonths === 12 ? '12 months' : '36 months'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Crawlable Reference Pricing Matrix for Object Storage & Cloud Logging */}
      <section className="mt-10 bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900 mb-1">
          2026 Reference Rates: Object Storage, Egress &amp; Cloud Logging Pricing
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Quick baseline rates per GB used in the formula above: Total = (Storage × Rate) + (Egress × Rate) + API Requests + Cloud Logging Ingestion/Retention.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                <th className="py-2.5 pr-4">Cloud Provider</th>
                <th className="py-2.5 px-3">Storage ($/GB/mo)</th>
                <th className="py-2.5 px-3">Outbound Egress ($/GB)</th>
                <th className="py-2.5 px-3">PUT / GET Requests</th>
                <th className="py-2.5 pl-3">Logging Ingestion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Cloudflare R2</td>
                <td className="py-2.5 px-3">$0.015</td>
                <td className="py-2.5 px-3 font-bold text-emerald-700">$0.00 (Free)</td>
                <td className="py-2.5 px-3">$4.50 / $0.36 per 1M</td>
                <td className="py-2.5 pl-3">R2 Bucket Archive</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Backblaze B2</td>
                <td className="py-2.5 px-3">$0.006</td>
                <td className="py-2.5 px-3">Free 3× storage, then $0.01</td>
                <td className="py-2.5 px-3">Low API tier</td>
                <td className="py-2.5 pl-3">Low-cost archive</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">AWS S3 + CloudWatch</td>
                <td className="py-2.5 px-3">$0.023</td>
                <td className="py-2.5 px-3">$0.09 (100 GB free)</td>
                <td className="py-2.5 px-3">$0.005/1K PUT · $0.0004/1K GET</td>
                <td className="py-2.5 pl-3">$0.50/GB + $0.03/GB/mo</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Google Cloud Storage + Logging</td>
                <td className="py-2.5 px-3">$0.020</td>
                <td className="py-2.5 px-3">$0.12 (Tiered Americas/EU)</td>
                <td className="py-2.5 px-3">Class A $0.005 · Class B $0.0004</td>
                <td className="py-2.5 pl-3">$0.50/GB (50 GB free)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold text-slate-900">Azure Blob + Monitor</td>
                <td className="py-2.5 px-3">$0.0184</td>
                <td className="py-2.5 px-3">$0.087 (100 GB free)</td>
                <td className="py-2.5 px-3">$0.0055 / $0.0004</td>
                <td className="py-2.5 pl-3">$2.30/GB Analytics</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Cloud Compute VM Cost Comparison (AWS EC2 / GCP / DigitalOcean / Hetzner) */}
      <section className="mt-8 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Cloud Compute VM Estimator (vCPU + RAM)
            </h2>
            <p className="text-xs text-slate-500">
              Compare on-demand monthly server cost across AWS EC2, Google Compute Engine, DigitalOcean, and Hetzner.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <span>vCPUs:</span>
              <input
                type="number"
                min={1}
                max={64}
                value={vmVCpus}
                onChange={(e) => setVmVCpus(Math.max(1, Math.min(64, Number(e.target.value) || 1)))}
                className="w-16 px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-slate-900"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>RAM (GB):</span>
              <input
                type="number"
                min={1}
                max={256}
                value={vmRamGb}
                onChange={(e) => setVmRamGb(Math.max(1, Math.min(256, Number(e.target.value) || 1)))}
                className="w-16 px-2.5 py-1 rounded-lg border border-slate-300 font-mono text-slate-900"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { name: 'Hetzner Cloud', usd: vmVCpus * 1.65 + vmRamGb * 0.55, tag: 'Best Value EU/US' },
            { name: 'DigitalOcean Droplet', usd: vmVCpus * 6.0 + vmRamGb * 3.0, tag: 'Predictable Tier' },
            { name: 'AWS EC2 (On-Demand)', usd: vmVCpus * 15.2 + vmRamGb * 3.8, tag: 'General Purpose t3/m6i' },
            { name: 'GCP Compute Engine', usd: vmVCpus * 14.8 + vmRamGb * 3.6, tag: 'N2 / E2 Standard' },
          ].map((vm) => (
            <div key={vm.name} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">
                {vm.tag}
              </span>
              <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">{vm.name}</h3>
              <p className="text-xl font-black text-slate-900 mt-2">
                {currSym}
                {Math.round(vm.usd * mult).toLocaleString()}
                <span className="text-xs font-semibold text-slate-400">
                  {' '}/ {horizonMonths === 1 ? 'mo' : `${horizonMonths}m`}
                </span>
              </p>
            </div>
          ))}
        </div>
      </section>

      <ToolFaqSection faqs={CLOUD_FAQS} />
      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
