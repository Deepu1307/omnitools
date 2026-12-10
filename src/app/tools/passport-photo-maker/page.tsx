'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Upload, Download, UserCheck, ShieldCheck } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

interface PhotoPreset {
  id: string;
  label: string;
  wPx: number;
  hPx: number;
  desc: string;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'india', label: 'India Passport / PAN (3.5×4.5 cm)', wPx: 413, hPx: 531, desc: '35×45 mm @ 300 DPI' },
  { id: 'us', label: 'US / OCI Visa (2×2 inch)', wPx: 600, hPx: 600, desc: '51×51 mm @ 300 DPI' },
  { id: 'stamp', label: 'Stamp / Form (2.5×3.5 cm)', wPx: 295, hPx: 413, desc: '25×35 mm @ 300 DPI' },
];

const FAQS = [
  {
    q: 'What are the standard dimensions for an Indian Passport or PAN card photo?',
    a: 'Indian Passport & PAN cards use 3.5 × 4.5 cm (413 × 531 px at 300 DPI). You can download both the single cropped photo and a printable 4×6 or A4 sheet.',
  },
  {
    q: 'Are my personal portraits uploaded to any server?',
    a: 'No. Cropping, framing, and printable sheet generation run 100% locally inside your browser.',
  },
];

export default function PassportPhotoMakerPage() {
  const [presetId, setPresetId] = useState<string>('india');
  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.05);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [sheetPaper, setSheetPaper] = useState<'4x6' | 'a4'>('4x6');
  const [copiesCount, setCopiesCount] = useState<number>(8);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const preset = PHOTO_PRESETS.find((p) => p.id === presetId) || PHOTO_PRESETS[0];

  const handleUpload = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setPhotoSrc(url);
      const img = new window.Image();
      img.onload = () => {
        setLoadedImg(img);
        setZoom(1.05);
        setOffsetX(0);
        setOffsetY(0);
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  };

  const renderCropped = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    if (!loadedImg) return;
    const baseScale = Math.max(w / loadedImg.width, h / loadedImg.height);
    const drawW = loadedImg.width * baseScale * zoom;
    const drawH = loadedImg.height * baseScale * zoom;
    const dx = (w - drawW) / 2 + (offsetX / 100) * (w * 0.6);
    const dy = (h - drawH) / 2 + (offsetY / 100) * (h * 0.6);
    ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
  };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.width = preset.wPx;
    canvas.height = preset.hPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCropped(ctx, preset.wPx, preset.hPx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedImg, preset, zoom, offsetX, offsetY, bgColor]);

  const downloadSingle = () => {
    if (!loadedImg) return;
    const c = document.createElement('canvas');
    c.width = preset.wPx;
    c.height = preset.hPx;
    const ctx = c.getContext('2d')!;
    renderCropped(ctx, preset.wPx, preset.hPx);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `passport-photo-${preset.id}.png`;
    a.click();
  };

  const downloadPrintSheet = () => {
    if (!loadedImg) return;
    // 300 DPI sheet dimensions: 4x6 in = 1800x1200 landscape, A4 = 2480x3508 portrait
    const sheetW = sheetPaper === '4x6' ? 1800 : 2480;
    const sheetH = sheetPaper === '4x6' ? 1200 : 3508;
    const sheet = document.createElement('canvas');
    sheet.width = sheetW;
    sheet.height = sheetH;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);

    const tile = document.createElement('canvas');
    tile.width = preset.wPx;
    tile.height = preset.hPx;
    renderCropped(tile.getContext('2d')!, preset.wPx, preset.hPx);

    const gap = 28;
    const cols = Math.max(1, Math.floor((sheetW - gap) / (preset.wPx + gap)));
    const startX = Math.round((sheetW - (cols * preset.wPx + (cols - 1) * gap)) / 2);
    let y = 40;
    let col = 0;
    for (let i = 0; i < copiesCount; i++) {
      const x = startX + col * (preset.wPx + gap);
      if (y + preset.hPx > sheetH - 30) break;
      ctx.drawImage(tile, x, y);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, preset.wPx, preset.hPx);
      col++;
      if (col >= cols) {
        col = 0;
        y += preset.hPx + gap;
      }
    }

    const a = document.createElement('a');
    a.href = sheet.toDataURL('image/png');
    a.download = `passport-sheet-${sheetPaper}-${preset.id}.png`;
    a.click();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Passport Size Photo Maker" slug="passport-photo-maker" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <UserCheck className="w-3.5 h-3.5" />
          <span>300 DPI Print Ready • India Passport / PAN / Visa</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Passport Size Photo Maker &amp; Print Sheet</h1>
        <p className="text-sm text-slate-500 mt-1">
          Crop portraits cleanly to official sizes and download ready-to-print 4×6 or A4 photo sheets in seconds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-2">1. Select Size Preset</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {PHOTO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPresetId(p.id)}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    presetId === p.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  <p className="font-bold">{p.label}</p>
                  <p className={`text-[11px] mt-0.5 ${presetId === p.id ? 'text-indigo-100' : 'text-slate-400'}`}>{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 rounded-2xl p-6 text-center cursor-pointer"
          >
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
            <Upload className="w-7 h-7 text-indigo-600 mx-auto mb-1.5" />
            <p className="text-sm font-bold text-slate-800">{photoSrc ? 'Upload Another Portrait Photo' : 'Upload Portrait Photo'}</p>
            <p className="text-xs text-slate-500 mt-0.5">Tip: Use Background Remover first for a clean studio backdrop</p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-bold text-slate-600 mb-1">
                <span>Zoom Framing</span>
                <span>{Math.round(zoom * 100)}%</span>
              </div>
              <input type="range" min="0.8" max="2.5" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="font-bold text-slate-600 block mb-1">Horizontal Position</span>
                <input type="range" min="-60" max="60" value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <span className="font-bold text-slate-600 block mb-1">Vertical Position</span>
                <input type="range" min="-60" max="60" value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-bold text-slate-600">Canvas Backdrop:</span>
              {['#ffffff', '#e0f2fe', '#f1f5f9'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBgColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full border cursor-pointer ${bgColor === c ? 'ring-2 ring-indigo-500 border-indigo-600' : 'border-slate-300'}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-100 pt-4">
            <div>
              <label className="font-bold text-slate-500 block mb-1">Print Sheet Paper</label>
              <select value={sheetPaper} onChange={(e) => setSheetPaper(e.target.value as '4x6' | 'a4')} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold bg-slate-50">
                <option value="4x6">4×6 inch Photo Paper</option>
                <option value="a4">A4 Full Sheet</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-500 block mb-1">Copies on Sheet</label>
              <select value={copiesCount} onChange={(e) => setCopiesCount(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold bg-slate-50">
                {[4, 6, 8, 12, 16, 24].map((n) => (
                  <option key={n} value={n}>{n} Photos</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="flex flex-col items-center">
            <span className="text-xs font-extrabold uppercase text-slate-400 mb-3">Live Passport Crop ({preset.wPx}×{preset.hPx} px)</span>
            <div className="relative rounded-2xl border-2 border-slate-200 overflow-hidden bg-slate-100 p-3">
              <canvas ref={previewCanvasRef} className="max-h-72 w-auto rounded-lg shadow-sm border border-slate-300" />
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!loadedImg}
              onClick={downloadPrintSheet}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Printable {sheetPaper.toUpperCase()} Sheet ({copiesCount}×)</span>
            </button>
            <button
              type="button"
              disabled={!loadedImg}
              onClick={downloadSingle}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Single Photo Only</span>
            </button>
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Processed 100% locally inside your browser.</span>
            </div>
          </div>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
