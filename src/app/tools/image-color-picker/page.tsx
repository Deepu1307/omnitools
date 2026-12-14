'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Pipette,
  Upload,
  Copy,
  Check,
  Download,
  Eye,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

interface PickedColor {
  hex: string;
  rgb: string;
  hsl: string;
  r: number;
  g: number;
  b: number;
  contrastWhite: number;
  contrastBlack: number;
}

const FAQS = [
  {
    q: 'Are my logos or UI mockups uploaded to extract colors?',
    a: 'Never. Pixel sampling and dominant palette quantization run locally inside an HTML5 Canvas inside your browser.',
  },
  {
    q: 'Can I download the color palette as a shareable card?',
    a: 'Yes. Click Export Palette Card PNG (or Copy CSS Variables) to save a clean visual swatch strip with every HEX code.',
  },
];

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const chan = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

function buildPickedColor(r: number, g: number, b: number): PickedColor {
  const lum = relativeLuminance(r, g, b);
  return {
    r,
    g,
    b,
    hex: `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: rgbToHsl(r, g, b),
    contrastWhite: Number(((1 + 0.05) / (lum + 0.05)).toFixed(2)),
    contrastBlack: Number(((lum + 0.05) / 0.05).toFixed(2)),
  };
}

function extractDominantPalette(canvas: HTMLCanvasElement, count = 6): PickedColor[] {
  const sampleSize = 64;
  const s = document.createElement('canvas');
  s.width = sampleSize;
  s.height = sampleSize;
  const sctx = s.getContext('2d')!;
  sctx.drawImage(canvas, 0, 0, sampleSize, sampleSize);
  const data = sctx.getImageData(0, 0, sampleSize, sampleSize).data;

  // Coarse quantized buckets (24-step) so similar shades merge naturally
  const buckets = new Map<string, { rSum: number; gSum: number; bSum: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = `${Math.round(r / 28)}_${Math.round(g / 28)}_${Math.round(b / 28)}`;
    const prev = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, n: 0 };
    prev.rSum += r;
    prev.gSum += g;
    prev.bSum += b;
    prev.n += 1;
    buckets.set(key, prev);
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.n - a.n);
  const chosen: PickedColor[] = [];
  for (const bkt of sorted) {
    const r = Math.round(bkt.rSum / bkt.n);
    const g = Math.round(bkt.gSum / bkt.n);
    const b = Math.round(bkt.bSum / bkt.n);
    // Enforce minimum color distance from already selected swatches
    const tooClose = chosen.some(
      (c) => Math.hypot(c.r - r, c.g - g, c.b - b) < 48
    );
    if (!tooClose) {
      chosen.push(buildPickedColor(r, g, b));
    }
    if (chosen.length >= count) break;
  }
  return chosen;
}

export default function ImageColorPickerPage() {
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [activeColor, setActiveColor] = useState<PickedColor>(buildPickedColor(79, 70, 229));
  const [hoverColor, setHoverColor] = useState<PickedColor | null>(null);
  const [palette, setPalette] = useState<PickedColor[]>([
    buildPickedColor(79, 70, 229),
    buildPickedColor(14, 165, 233),
    buildPickedColor(16, 185, 129),
    buildPickedColor(245, 158, 11),
    buildPickedColor(15, 23, 42),
    buildPickedColor(248, 250, 252),
  ]);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [customFilename, setCustomFilename] = useState<string>('brand-palette');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const drawImageToStage = (img: HTMLImageElement, stem: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maxW = 1000;
    const scale = Math.min(1, maxW / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 600) * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    setImgLoaded(true);
    setCustomFilename(`${stem}-palette`);
    const extracted = extractDominantPalette(canvas, 6);
    if (extracted.length > 0) {
      setPalette(extracted);
      setActiveColor(extracted[0]);
    }
  };

  const handleFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const stem = file.name.replace(/\.[^.]+$/, '') || 'photo';
      drawImageToStage(img, stem);
    };
    img.src = url;
  };

  const loadSampleCanvas = () => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 460;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 720, 460);
    grad.addColorStop(0, '#4f46e5');
    grad.addColorStop(0.35, '#0ea5e9');
    grad.addColorStop(0.7, '#10b981');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 460);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(60, 140, 260, 180, 24);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(520, 230, 110, 0, Math.PI * 2);
    ctx.fill();

    const img = new Image();
    img.onload = () => drawImageToStage(img, 'sample-brand');
    img.src = c.toDataURL('image/png');
  };

  const sampleAtPointer = (e: React.PointerEvent<HTMLCanvasElement>): PickedColor | null => {
    const canvas = canvasRef.current;
    if (!canvas || !imgLoaded) return null;
    const rect = canvas.getBoundingClientRect();
    const cx = Math.min(canvas.width - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width)));
    const cy = Math.min(canvas.height - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height)));
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const px = ctx.getImageData(cx, cy, 1, 1).data;
    return buildPickedColor(px[0], px[1], px[2]);
  };

  const copyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch (_) {}
  };

  const buildPaletteCardBlob = (): Promise<Blob> => {
    const cardW = 1200;
    const cardH = 440;
    const c = document.createElement('canvas');
    c.width = cardW;
    c.height = cardH;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cardW, cardH);

    const cols = Math.max(1, palette.length);
    const pad = 32;
    const gap = 16;
    const tileW = (cardW - pad * 2 - gap * (cols - 1)) / cols;
    const tileH = 290;

    palette.forEach((sw, i) => {
      const x = pad + i * (tileW + gap);
      ctx.fillStyle = sw.hex;
      ctx.beginPath();
      ctx.roundRect(x, 36, tileW, tileH, 16);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 22px monospace';
      ctx.fillText(sw.hex, x, 366);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(sw.rgb, x, 392);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px sans-serif';
    ctx.fillText('Generated privately on LocalKit.online', pad, 422);

    return new Promise((res, rej) =>
      c.toBlob((b) => (b ? res(b) : rej(new Error('Palette PNG failed'))), 'image/png')
    );
  };

  const handleDownloadCard = async () => {
    const blob = await buildPaletteCardBlob();
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${(customFilename || 'brand-palette').trim()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const handlePreviewCard = async () => {
    const blob = await buildPaletteCardBlob();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    setPreviewOpen(true);
  };

  const displayColor = hoverColor || activeColor;

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Image Color Picker & Palette Extractor" slug="image-color-picker" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Pipette className="w-3.5 h-3.5" />
          <span>Pixel Eyedropper • Auto Brand Palette • WCAG Contrast • CSS Export</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Image Color Picker &amp; Palette Extractor
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Click or tap any pixel on a photo or logo to grab exact HEX, RGB, HSL codes, auto-extract dominant colors, and export a CSS/PNG palette.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Photo or Logo</span>
            </button>
            <button
              type="button"
              onClick={loadSampleCanvas}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Try Sample Image</span>
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <span className="text-[11px] font-semibold text-slate-500">
            Hover to inspect • Click canvas to lock color
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Canvas Stage */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-100 p-3 flex items-center justify-center min-h-[280px] relative">
            <canvas
              ref={canvasRef}
              onPointerMove={(e) => {
                const c = sampleAtPointer(e);
                if (c) setHoverColor(c);
              }}
              onPointerLeave={() => setHoverColor(null)}
              onPointerDown={(e) => {
                const c = sampleAtPointer(e);
                if (c) setActiveColor(c);
              }}
              className={`${imgLoaded ? 'block' : 'hidden'} max-w-full max-h-[460px] rounded-xl cursor-crosshair shadow-sm touch-none`}
            />
            {!imgLoaded && (
              <div
                onClick={() => inputRef.current?.click()}
                className="cursor-pointer text-center p-8 space-y-2"
              >
                <Pipette className="w-9 h-9 text-indigo-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800">Drop an image here, or tap to pick colors</p>
                <p className="text-xs text-slate-500">JPG, PNG, WebP, SVG • 100% browser processing</p>
              </div>
            )}
          </div>

          {/* Right Inspector + Palette */}
          <div className="lg:col-span-5 space-y-4">
            {/* Active Swatch Box */}
            <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-2xl border border-slate-300 shadow-inner shrink-0"
                  style={{ backgroundColor: displayColor.hex }}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {hoverColor ? 'Live Pixel Under Cursor' : 'Selected Color'}
                  </p>
                  <p className="text-xl font-extrabold font-mono text-slate-900">{displayColor.hex}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                    <span>vs White: {displayColor.contrastWhite}:1 ({displayColor.contrastWhite >= 4.5 ? 'AA Pass' : 'Low'})</span>
                    <span>•</span>
                    <span>vs Black: {displayColor.contrastBlack}:1 ({displayColor.contrastBlack >= 4.5 ? 'AA Pass' : 'Low'})</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { key: 'hex', val: activeColor.hex },
                  { key: 'rgb', val: activeColor.rgb },
                  { key: 'hsl', val: activeColor.hsl },
                ].map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => copyText(row.val, row.key)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-mono font-bold text-slate-800"
                  >
                    <span>{row.val}</span>
                    {copiedKey === row.key ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto Extracted Brand Palette */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Dominant Palette ({palette.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const css = palette.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n');
                    copyText(`:root {\n${css}\n}`, 'css');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  {copiedKey === 'css' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'css' ? 'Copied CSS' : 'Copy CSS Vars'}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {palette.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => {
                      setActiveColor(c);
                      copyText(c.hex, c.hex);
                    }}
                    className="group text-left space-y-1"
                    title={`Select & copy ${c.hex}`}
                  >
                    <div
                      className="w-full h-11 rounded-xl border border-slate-300 group-hover:scale-105 transition-transform shadow-2xs"
                      style={{ backgroundColor: c.hex }}
                    />
                    <p className="text-[10px] font-mono font-bold text-slate-700 text-center">
                      {copiedKey === c.hex ? 'Copied!' : c.hex}
                    </p>
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension="png"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handlePreviewCard}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCard}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save Palette PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Client-side HTML5 Canvas pixel sampling • Zero image uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Color Palette Card Preview"
        mediaType="image"
        previewUrl={previewUrl}
        filename={customFilename}
        extension="png"
        onFilenameChange={setCustomFilename}
        onDownload={handleDownloadCard}
      />
    </div>
  );
}
