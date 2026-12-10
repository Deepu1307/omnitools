'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles, Upload, Download, Copy, Check } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const ICON_SIZES = [
  { size: 16, name: 'favicon-16x16.png', label: 'Browser Tab 16×16' },
  { size: 32, name: 'favicon-32x32.png', label: 'Standard 32×32' },
  { size: 180, name: 'apple-touch-icon.png', label: 'Apple Touch 180×180' },
  { size: 192, name: 'icon-192.png', label: 'PWA 192×192' },
  { size: 512, name: 'icon-512.png', label: 'PWA / Store 512×512' },
];

const FAQS = [
  {
    q: 'Which icon sizes do modern websites need?',
    a: 'Export 16×16 and 32×32 for desktop browsers, 180×180 for Apple iOS home screen bookmarks, and 192×192 & 512×512 for PWA app manifests.',
  },
  {
    q: 'Can I design a monogram favicon without a PNG logo?',
    a: 'Yes — type 1–2 letters or an emoji, choose colors & corner radius, and export every PNG size directly.',
  },
];

export default function FaviconGeneratorPage() {
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [initials, setInitials] = useState('LK');
  const [bgColor, setBgColor] = useState('#4f46e5');
  const [textColor, setTextColor] = useState('#ffffff');
  const [radiusPct, setRadiusPct] = useState(22);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImage = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new window.Image();
      img.onload = () => setLogoImg(img);
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  };

  const renderToCanvas = (size: number): string => {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const r = (size * radiusPct) / 100;

    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);

    if (logoImg) {
      const sc = Math.min(size / logoImg.width, size / logoImg.height);
      const dw = logoImg.width * sc;
      const dh = logoImg.height * sc;
      ctx.drawImage(logoImg, (size - dw) / 2, (size - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = textColor;
      ctx.font = `800 ${Math.round(size * 0.48)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((initials || 'A').slice(0, 3), size / 2, size / 2 + size * 0.03);
    }
    return canvas.toDataURL('image/png');
  };

  const downloadSize = (size: number, name: string) => {
    const a = document.createElement('a');
    a.href = renderToCanvas(size);
    a.download = name;
    a.click();
  };

  const htmlSnippet = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Favicon & App Icon Pack Generator" slug="favicon-generator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Web &amp; PWA Ready • 16px to 512px PNGs</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Favicon &amp; App Icon Generator</h1>
        <p className="text-sm text-slate-500 mt-1">
          Build crisp multi-size website favicons and Apple/PWA icons from an uploaded logo or custom monogram badge.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4 text-xs">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 rounded-2xl p-5 text-center cursor-pointer"
          >
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleImage(e.target.files?.[0])} />
            <Upload className="w-6 h-6 text-indigo-600 mx-auto mb-1" />
            <p className="font-bold text-slate-800">{logoImg ? 'Replace Uploaded Logo' : 'Upload PNG/SVG Logo (Optional)'}</p>
            {logoImg && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLogoImg(null); }}
                className="text-rose-600 underline mt-1 font-bold"
              >
                Switch Back to Monogram Badge
              </button>
            )}
          </div>

          {!logoImg && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Text / Emoji</label>
                <input type="text" maxLength={3} value={initials} onChange={(e) => setInitials(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-900" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Background</label>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200 cursor-pointer" />
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Text Color</label>
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="w-full h-9 rounded-xl border border-slate-200 cursor-pointer" />
              </div>
            </div>
          )}

          <div>
            <div className="flex justify-between font-bold text-slate-600 mb-1">
              <span>Corner Roundness</span>
              <span>{radiusPct}%</span>
            </div>
            <input type="range" min="0" max="50" value={radiusPct} onChange={(e) => setRadiusPct(Number(e.target.value))} className="w-full accent-indigo-600" />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold uppercase text-slate-400">HTML Head Tags</span>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(htmlSnippet); setCopiedHtml(true); setTimeout(() => setCopiedHtml(false), 1500); }}
                className="inline-flex items-center gap-1 font-bold text-indigo-600 cursor-pointer"
              >
                {copiedHtml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedHtml ? 'Copied' : 'Copy HTML'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 text-[10px] overflow-x-auto">{htmlSnippet}</pre>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase text-slate-400">Generated Icon Pack</span>
            <button
              type="button"
              onClick={() => ICON_SIZES.forEach((it, idx) => setTimeout(() => downloadSize(it.size, it.name), idx * 130))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download All 5 Sizes</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ICON_SIZES.map((it) => {
              const previewData = renderToCanvas(Math.min(it.size, 96));
              return (
                <div key={it.size} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {previewData && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={previewData} alt={it.label} className="w-11 h-11 rounded-lg border border-slate-200 bg-white object-contain" />
                    )}
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">{it.label}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{it.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadSize(it.size, it.name)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
