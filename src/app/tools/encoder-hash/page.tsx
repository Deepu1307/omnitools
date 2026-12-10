'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Key, Copy, Check } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const FAQS = [
  {
    q: 'Does Base64 encoding handle UTF-8 / Hindi / Emoji text safely?',
    a: 'Yes. Inputs are encoded via TextEncoder UTF-8 byte arrays so Unicode symbols never fail.',
  },
  {
    q: 'Are secret strings or API keys hashed locally?',
    a: 'Yes. Your browser’s native Web Crypto subtle digest calculates all SHA hashes offline.',
  },
];

export default function EncoderHashPage() {
  const [mode, setMode] = useState<'base64' | 'url' | 'hash'>('base64');
  const [input, setInput] = useState('LocalKit.online — 100% Private Browser Tools');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    let active = true;
    const compute = async () => {
      if (typeof window === 'undefined' || !window.crypto?.subtle) return;
      const bytes = new TextEncoder().encode(input);
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
      const map: Record<string, string> = {};
      for (const alg of algos) {
        const digest = await window.crypto.subtle.digest(alg, bytes);
        map[alg] = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
      if (active) setHashes(map);
    };
    compute();
    return () => { active = false; };
  }, [input]);

  const encodeBase64 = () => {
    setError('');
    const bytes = new TextEncoder().encode(input);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    setOutput(btoa(bin));
  };

  const decodeBase64 = () => {
    setError('');
    try {
      const bin = atob(input.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      setOutput(new TextDecoder().decode(bytes));
    } catch {
      setError('Invalid Base64 input string.');
    }
  };

  const copyVal = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Base64, URL & Hash Generator" slug="encoder-hash" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 mb-3">
          <Key className="w-3.5 h-3.5" />
          <span>UTF-8 Base64 • URL • Web Crypto SHA Hashes</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Base64, URL &amp; SHA-256 Hash Generator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Encode/decode Base64 &amp; URL strings cleanly or verify SHA-1 / SHA-256 / SHA-512 checksums offline.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              { id: 'base64', label: 'Base64 Encode / Decode' },
              { id: 'url', label: 'URL Encode / Decode' },
              { id: 'hash', label: 'SHA Checksum Hashes' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setMode(t.id); setError(''); }}
              className={`px-4 py-2 rounded-xl font-bold border cursor-pointer ${
                mode === t.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Input Text</label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            className="w-full p-3.5 rounded-2xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {mode === 'base64' && (
          <div className="flex flex-wrap gap-2 text-xs">
            <button type="button" onClick={encodeBase64} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
              Encode to Base64
            </button>
            <button type="button" onClick={decodeBase64} className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold cursor-pointer">
              Decode from Base64
            </button>
          </div>
        )}

        {mode === 'url' && (
          <div className="flex flex-wrap gap-2 text-xs">
            <button type="button" onClick={() => { setError(''); setOutput(encodeURIComponent(input)); }} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
              URL Encode (encodeURIComponent)
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                try { setOutput(decodeURIComponent(input)); } catch { setError('Malformed URI sequence.'); }
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold cursor-pointer"
            >
              URL Decode
            </button>
          </div>
        )}

        {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700">{error}</div>}

        {mode !== 'hash' ? (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase text-slate-500">Output Result</label>
              {output && (
                <button type="button" onClick={() => copyVal('out', output)} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 cursor-pointer">
                  {copiedKey === 'out' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'out' ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
            <textarea
              readOnly
              value={output}
              rows={4}
              placeholder="Output appears here..."
              className="w-full p-3.5 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-xs sm:text-sm text-slate-900"
            />
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(hashes).map(([alg, digest]) => (
              <div key={alg} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-700">{alg}</span>
                  <button type="button" onClick={() => copyVal(alg, digest)} className="inline-flex items-center gap-1 font-bold text-indigo-600 cursor-pointer">
                    {copiedKey === alg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === alg ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="font-mono text-[11px] text-slate-600 break-all select-all">{digest}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
