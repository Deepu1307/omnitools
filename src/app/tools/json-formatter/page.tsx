'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Code2, Copy, Check, Download, Minimize2, Sparkles } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const SAMPLE_JSON = `[
  { "id": 101, "customer": "Aarav Sharma", "city": "Patna", "totalInr": 4500, "paid": true },
  { "id": 102, "customer": "Priya Verma", "city": "Bengaluru", "totalInr": 12900, "paid": true }
]`;

const FAQS = [
  {
    q: 'Does this JSON formatter keep confidential API payloads private?',
    a: 'Yes. All parsing, formatting, validation, and CSV conversion happen 100% locally inside your browser tab.',
  },
  {
    q: 'Can I convert between JSON arrays and CSV?',
    a: 'Yes! Click JSON → CSV to flatten an array of objects into spreadsheet rows, or paste CSV text and click CSV → JSON.',
  },
];

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
    }
    return out;
  }
  return val;
}

export default function JsonFormatterPage() {
  const [input, setInput] = useState<string>(SAMPLE_JSON);
  const [indent, setIndent] = useState<2 | 4>(2);
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleFormat = (sort = false) => {
    setError('');
    try {
      const parsed = JSON.parse(input);
      const val = sort ? sortKeysDeep(parsed) : parsed;
      setInput(JSON.stringify(val, null, indent));
    } catch (e: any) {
      setError(e?.message || 'Invalid JSON syntax');
    }
  };

  const handleMinify = () => {
    setError('');
    try {
      setInput(JSON.stringify(JSON.parse(input)));
    } catch (e: any) {
      setError(e?.message || 'Invalid JSON syntax');
    }
  };

  const handleJsonToCsv = () => {
    setError('');
    try {
      const parsed = JSON.parse(input);
      const rows: Record<string, unknown>[] = Array.isArray(parsed) ? parsed : [parsed];
      if (rows.length === 0) return;
      const headers = Array.from(new Set(rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : []))));
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r?.[h])).join(','))].join('\n');
      setInput(csv);
    } catch (e: any) {
      setError(e?.message || 'JSON must be valid to convert to CSV');
    }
  };

  const handleCsvToJson = () => {
    setError('');
    try {
      const lines = input.trim().split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) {
        setError('Provide at least a CSV header line and one data row.');
        return;
      }
      const splitCsvLine = (line: string) => {
        const vals: string[] = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"' && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else if (ch === '"') {
            inQuotes = !inQuotes;
          } else if (ch === ',' && !inQuotes) {
            vals.push(cur);
            cur = '';
          } else {
            cur += ch;
          }
        }
        vals.push(cur);
        return vals.map((s) => s.trim());
      };
      const headers = splitCsvLine(lines[0]);
      const data = lines.slice(1).map((line) => {
        const cols = splitCsvLine(line);
        const obj: Record<string, unknown> = {};
        headers.forEach((h, idx) => {
          const raw = cols[idx] ?? '';
          if (raw === 'true') obj[h] = true;
          else if (raw === 'false') obj[h] = false;
          else if (raw !== '' && !Number.isNaN(Number(raw))) obj[h] = Number(raw);
          else obj[h] = raw;
        });
        return obj;
      });
      setInput(JSON.stringify(data, null, indent));
    } catch (e: any) {
      setError(e?.message || 'Could not parse CSV');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = () => {
    const isJson = input.trim().startsWith('{') || input.trim().startsWith('[');
    const blob = new Blob([input], { type: isJson ? 'application/json' : 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = isJson ? 'formatted.json' : 'converted.csv';
    a.click();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="JSON Formatter & CSV Converter" slug="json-formatter" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Code2 className="w-3.5 h-3.5" />
          <span>Developer Utility • Zero API Telemetry</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">JSON Formatter, Validator &amp; CSV Converter</h1>
        <p className="text-sm text-slate-500 mt-1">
          Format, validate, sort keys, minify, and convert between JSON and CSV spreadsheets offline.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => handleFormat(false)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Format / Validate</span>
            </button>
            <button type="button" onClick={() => handleFormat(true)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer">
              Sort Keys
            </button>
            <button type="button" onClick={handleMinify} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer">
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Minify</span>
            </button>
            <button type="button" onClick={handleJsonToCsv} className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 font-bold text-emerald-800 cursor-pointer">
              JSON → CSV
            </button>
            <button type="button" onClick={handleCsvToJson} className="px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 font-bold text-sky-800 cursor-pointer">
              CSV → JSON
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select value={indent} onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)} className="px-2.5 py-2 rounded-xl border border-slate-200 font-bold bg-slate-50">
              <option value={2}>2 Spaces</option>
              <option value={4}>4 Spaces</option>
            </select>
            <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 cursor-pointer">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={14}
          spellCheck={false}
          className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-950 text-emerald-300 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Paste raw JSON or CSV here..."
        />

        {error ? (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700">
            Syntax Error: {error}
          </div>
        ) : (
          <div className="text-xs text-slate-500 font-medium">
            Characters: {input.length.toLocaleString()} • Lines: {input.split(/\r?\n/).length}
          </div>
        )}
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
