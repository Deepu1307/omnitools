'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Layers,
  Upload,
  Download,
  Eye,
  Trash2,
  Loader2,
  CheckCircle2,
  Archive,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import {
  compressCanvasToTarget,
  convertUnitToPx,
  formatFileBytes,
  type DimensionUnit,
  type ImageExportFormat,
} from '@/lib/imageCompression';
import { buildZipBlob } from '@/lib/zipBuilder';

type ResizeStrategy = 'max_box' | 'percent' | 'exact' | 'max_kb';
type BatchFormatChoice = 'original' | ImageExportFormat;

interface BatchItem {
  id: string;
  file: File;
  origW: number;
  origH: number;
  origUrl: string;
  outUrl: string | null;
  outBlob: Blob | null;
  outW: number;
  outH: number;
  outExt: string;
  customName: string;
}

const FAQS = [
  {
    q: 'How does the filename pattern work?',
    a: 'Use {name} for the original filename (without extension) and {n} for zero-padded numbering like 01, 02, 03. You can also edit any individual filename after processing.',
  },
  {
    q: 'Does Maintain Aspect Ratio avoid stretching?',
    a: 'Yes. In Max Width/Height and Percentage modes, every photo scales proportionally without distortion. Exact Dimensions mode also lets you toggle Center Crop so exact thumbnails stay crisp.',
  },
];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to read ${file.name}`));
    };
    img.src = url;
  });
}

function resolveMimeAndExt(choice: BatchFormatChoice, file: File): { mime: ImageExportFormat; ext: string } {
  if (choice === 'image/jpeg') return { mime: 'image/jpeg', ext: 'jpg' };
  if (choice === 'image/png') return { mime: 'image/png', ext: 'png' };
  if (choice === 'image/webp') return { mime: 'image/webp', ext: 'webp' };
  const t = file.type.toLowerCase();
  if (t === 'image/png') return { mime: 'image/png', ext: 'png' };
  if (t === 'image/webp') return { mime: 'image/webp', ext: 'webp' };
  return { mime: 'image/jpeg', ext: 'jpg' };
}

function buildPatternName(pattern: string, originalFilename: string, index: number): string {
  const stem = originalFilename.replace(/\.[^.]+$/, '') || 'image';
  const padded = String(index + 1).padStart(2, '0');
  const raw = (pattern || '{name}-resized').replace(/\{name\}/gi, stem).replace(/\{n\}/gi, padded);
  return raw.trim() || `${stem}-${padded}`;
}

export default function BulkImageResizerPage() {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [strategy, setStrategy] = useState<ResizeStrategy>('max_box');
  const [unit, setUnit] = useState<DimensionUnit>('px');
  const [dpi, setDpi] = useState<number>(300);
  const [targetW, setTargetW] = useState<number>(1200);
  const [targetH, setTargetH] = useState<number>(1200);
  const [percent, setPercent] = useState<number>(50);
  const [maxKb, setMaxKb] = useState<number>(100);
  const [cropExact, setCropExact] = useState<boolean>(true);
  const [formatChoice, setFormatChoice] = useState<BatchFormatChoice>('original');
  const [qualityPct, setQualityPct] = useState<number>(85);
  const [namePattern, setNamePattern] = useState<string>('{name}-resized');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [previewItem, setPreviewItem] = useState<BatchItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      items.forEach((it) => {
        URL.revokeObjectURL(it.origUrl);
        if (it.outUrl) URL.revokeObjectURL(it.outUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const baseIdx = items.length;
    const loaded: BatchItem[] = await Promise.all(
      valid.map(async (f, i) => {
        let w = 0;
        let h = 0;
        try {
          const img = await loadImage(f);
          w = img.naturalWidth || img.width;
          h = img.naturalHeight || img.height;
        } catch (_) {}
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          origW: w,
          origH: h,
          origUrl: URL.createObjectURL(f),
          outUrl: null,
          outBlob: null,
          outW: 0,
          outH: 0,
          outExt: 'jpg',
          customName: buildPatternName(namePattern, f.name, baseIdx + i),
        };
      })
    );
    setItems((prev) => [...prev, ...loaded]);
  };

  const applyPatternToAll = (pattern: string) => {
    setNamePattern(pattern);
    setItems((prev) =>
      prev.map((it, idx) => ({
        ...it,
        customName: buildPatternName(pattern, it.file.name, idx),
      }))
    );
  };

  const handleProcessAll = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);

    try {
      const updated = [...items];
      const wPx = convertUnitToPx(targetW, unit, dpi);
      const hPx = convertUnitToPx(targetH, unit, dpi);

      for (let i = 0; i < updated.length; i++) {
        const it = updated[i];
        setProgressText(`Processing ${i + 1} of ${updated.length}: ${it.file.name}`);
        const img = await loadImage(it.file);
        const origW = img.naturalWidth || img.width || 800;
        const origH = img.naturalHeight || img.height || 600;
        const { mime, ext } = resolveMimeAndExt(formatChoice, it.file);

        let outW = origW;
        let outH = origH;
        let drawSource: CanvasImageSource = img;

        if (strategy === 'percent') {
          const factor = Math.max(0.05, Math.min(4, percent / 100));
          outW = Math.max(1, Math.round(origW * factor));
          outH = Math.max(1, Math.round(origH * factor));
        } else if (strategy === 'max_box') {
          const scale = Math.min(wPx / origW, hPx / origH, 1);
          outW = Math.max(1, Math.round(origW * scale));
          outH = Math.max(1, Math.round(origH * scale));
        } else if (strategy === 'exact') {
          outW = Math.max(1, wPx);
          outH = Math.max(1, hPx);
          if (cropExact) {
            const cropCanvas = document.createElement('canvas');
            cropCanvas.width = outW;
            cropCanvas.height = outH;
            const cctx = cropCanvas.getContext('2d')!;
            cctx.imageSmoothingEnabled = true;
            cctx.imageSmoothingQuality = 'high';
            if (mime === 'image/jpeg') {
              cctx.fillStyle = '#ffffff';
              cctx.fillRect(0, 0, outW, outH);
            }
            const srcAspect = origW / origH;
            const dstAspect = outW / outH;
            let sx = 0,
              sy = 0,
              sw = origW,
              sh = origH;
            if (srcAspect > dstAspect) {
              sw = origH * dstAspect;
              sx = (origW - sw) / 2;
            } else {
              sh = origW / dstAspect;
              sy = (origH - sh) / 2;
            }
            cctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
            drawSource = cropCanvas;
          }
        }

        const compressed = await compressCanvasToTarget({
          source: drawSource,
          width: outW,
          height: outH,
          format: mime,
          qualityPct,
          targetKb: strategy === 'max_kb' ? Math.max(5, maxKb) : undefined,
        });

        const finalExt =
          compressed.usedFormat === 'image/jpeg'
            ? 'jpg'
            : compressed.usedFormat === 'image/png'
            ? 'png'
            : 'webp';

        if (it.outUrl) URL.revokeObjectURL(it.outUrl);
        updated[i] = {
          ...it,
          outUrl: URL.createObjectURL(compressed.blob),
          outBlob: compressed.blob,
          outW: compressed.width,
          outH: compressed.height,
          outExt: finalExt || ext,
          customName: buildPatternName(namePattern, it.file.name, i),
        };
      }
      setItems(updated);
    } finally {
      setIsProcessing(false);
      setProgressText('');
    }
  };

  const downloadOne = (it: BatchItem) => {
    if (!it.outUrl) return;
    const a = document.createElement('a');
    a.href = it.outUrl;
    a.download = `${(it.customName || 'resized').trim()}.${it.outExt}`;
    a.click();
  };

  const downloadAllZip = async () => {
    const ready = items.filter((it) => it.outBlob);
    if (ready.length === 0) return;
    const entries = await Promise.all(
      ready.map(async (it, idx) => ({
        filename: `${(it.customName || `photo-${idx + 1}`).trim()}.${it.outExt}`,
        data: new Uint8Array(await it.outBlob!.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-bulk-resized-${ready.length}-images.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) {
        URL.revokeObjectURL(target.origUrl);
        if (target.outUrl) URL.revokeObjectURL(target.outUrl);
      }
      return prev.filter((x) => x.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((it) => {
      URL.revokeObjectURL(it.origUrl);
      if (it.outUrl) URL.revokeObjectURL(it.outUrl);
    });
    setItems([]);
  };

  const readyCount = items.filter((it) => it.outBlob).length;
  const totalOrigBytes = items.reduce((s, x) => s + x.file.size, 0);
  const totalOutBytes = items.reduce((s, x) => s + (x.outBlob?.size || 0), 0);

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Bulk Image Resizer & ZIP Converter" slug="bulk-image-resizer" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold mb-3">
          <Layers className="w-3.5 h-3.5" />
          <span>No 10-File Cap • Pattern Rename • Batch ZIP Export</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Bulk Image Resizer &amp; ZIP Converter
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Resize, compress under target KB, convert between JPG/PNG/WebP, and batch rename dozens of photos simultaneously inside your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* Dropzone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            Drop multiple photos here (10, 50, 100+ files), or click to select
          </p>
          <p className="text-xs text-slate-500 mt-1">
            JPG, PNG, WebP, GIF frames • Processed 100% locally with zero upload wait
          </p>
        </div>

        {/* Strategy Tabs */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">Resize Mode</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'max_box', label: 'Max Box (Keep Ratio)' },
              { id: 'percent', label: 'Scale % (25–150%)' },
              { id: 'exact', label: 'Exact Dimensions' },
              { id: 'max_kb', label: 'Target Max KB' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setStrategy(m.id as ResizeStrategy)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                  strategy === m.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
          {(strategy === 'max_box' || strategy === 'exact') && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as DimensionUnit)}
                  aria-label="Dimension unit"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="px">Pixels (px)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="mm">Millimeters (mm)</option>
                  <option value="in">Inches (in)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {strategy === 'max_box' ? `Max Width (${unit})` : `Width (${unit})`}
                </label>
                <input
                  type="number"
                  min={1}
                  step={unit === 'px' ? 10 : 0.1}
                  value={targetW}
                  onChange={(e) => setTargetW(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {strategy === 'max_box' ? `Max Height (${unit})` : `Height (${unit})`}
                </label>
                <input
                  type="number"
                  min={1}
                  step={unit === 'px' ? 10 : 0.1}
                  value={targetH}
                  onChange={(e) => setTargetH(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
              {unit !== 'px' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Print DPI</label>
                  <select
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value))}
                    aria-label="Print DPI"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value={96}>96 DPI (Screen)</option>
                    <option value={150}>150 DPI (Standard)</option>
                    <option value={300}>300 DPI (High Print)</option>
                  </select>
                </div>
              ) : strategy === 'exact' ? (
                <div className="flex items-end">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-300 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cropExact}
                      onChange={(e) => setCropExact(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span className="text-xs font-bold text-slate-700">Center Crop Fit</span>
                  </label>
                </div>
              ) : null}
            </>
          )}

          {strategy === 'percent' && (
            <div className="sm:col-span-2 lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Scale Percentage</span>
                <span className="text-indigo-600">{percent}% of original dimensions</span>
              </div>
              <input
                type="range"
                min={10}
                max={200}
                step={5}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
              <div className="flex flex-wrap gap-1.5">
                {[25, 50, 75, 100, 150].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPercent(p)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      percent === p
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {strategy === 'max_kb' && (
            <div className="sm:col-span-2 lg:col-span-4 space-y-2">
              <label className="block text-xs font-bold text-slate-700">Maximum File Size per Image (KB)</label>
              <div className="flex flex-wrap items-center gap-2">
                {[20, 50, 100, 200, 500].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMaxKb(k)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      maxKb === k
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    Under {k} KB
                  </button>
                ))}
                <input
                  type="number"
                  min={5}
                  max={10000}
                  value={maxKb}
                  onChange={(e) => setMaxKb(Math.max(5, Number(e.target.value) || 5))}
                  aria-label="Custom max KB"
                  className="w-28 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
            </div>
          )}
        </div>

        {/* Output Format, Quality & Batch Filename Pattern */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Output Format</label>
            <select
              value={formatChoice}
              onChange={(e) => setFormatChoice(e.target.value as BatchFormatChoice)}
              aria-label="Batch output format"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value="original">Keep Original Format</option>
              <option value="image/jpeg">Convert All to JPG</option>
              <option value="image/webp">Convert All to WebP</option>
              <option value="image/png">Convert All to PNG</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Quality ({qualityPct}%)
            </label>
            <input
              type="range"
              min={15}
              max={100}
              value={qualityPct}
              disabled={strategy === 'max_kb'}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-indigo-600 mt-2"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Batch Rename Pattern (<code className="text-[11px]">{'{name}'}</code>, <code className="text-[11px]">{'{n}'}</code>)
            </label>
            <input
              type="text"
              value={namePattern}
              onChange={(e) => applyPatternToAll(e.target.value)}
              placeholder="{name}-resized"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            />
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {items.length > 0
                ? `${items.length} file${items.length === 1 ? '' : 's'} queued (${formatFileBytes(totalOrigBytes)})`
                : 'Zero server latency • Works offline too'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-bold text-slate-600 transition-colors"
              >
                Clear All
              </button>
            )}
            {readyCount > 0 && (
              <button
                type="button"
                onClick={downloadAllZip}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Archive className="w-4 h-4" />
                <span>
                  Download ZIP ({readyCount}) • {formatFileBytes(totalOutBytes)}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleProcessAll}
              disabled={items.length === 0 || isProcessing}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{progressText || 'Processing Batch...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Resize {items.length > 0 ? `${items.length} Photos` : 'Batch'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Item Queue */}
      {items.length > 0 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((it) => {
            const savedPct =
              it.outBlob && it.file.size > 0
                ? Math.round(((it.file.size - it.outBlob.size) / it.file.size) * 100)
                : null;
            return (
              <div
                key={it.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={it.outUrl || it.origUrl}
                      alt={it.file.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{it.file.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Before: {it.origW}×{it.origH} • {formatFileBytes(it.file.size)}
                      </p>
                      {it.outBlob && (
                        <p className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          After: {it.outW}×{it.outH} • {formatFileBytes(it.outBlob.size)}
                          {savedPct !== null && savedPct > 0 ? ` (-${savedPct}%)` : ''}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    aria-label={`Remove ${it.file.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {it.outUrl && (
                  <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100">
                    <div className="flex-1 min-w-[140px]">
                      <FilenameInput
                        label="Filename"
                        value={it.customName}
                        extension={it.outExt}
                        onChange={(next) =>
                          setItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, customName: next } : x))
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(it)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadOne(it)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={Boolean(previewItem && previewItem.outUrl)}
        onClose={() => setPreviewItem(null)}
        title="Resized Photo Preview"
        mediaType="image"
        previewUrl={previewItem?.outUrl || null}
        filename={previewItem?.customName || 'resized'}
        extension={previewItem?.outExt || 'jpg'}
        details={
          previewItem && previewItem.outBlob
            ? `${previewItem.outW}×${previewItem.outH}px • ${formatFileBytes(previewItem.outBlob.size)}`
            : undefined
        }
        onFilenameChange={(next) => {
          if (!previewItem) return;
          setPreviewItem({ ...previewItem, customName: next });
          setItems((prev) =>
            prev.map((x) => (x.id === previewItem.id ? { ...x, customName: next } : x))
          );
        }}
        onDownload={() => previewItem && downloadOne(previewItem)}
      />
    </div>
  );
}
