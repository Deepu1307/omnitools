'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import {
  compressCanvasToTarget,
  convertPxToUnit,
  convertUnitToPx,
  formatFileBytes,
  type DimensionUnit,
  type ImageExportFormat,
} from '@/lib/imageCompression';
import { buildZipBlob } from '@/lib/zipBuilder';
import {
  Upload,
  Download,
  Lock,
  Unlock,
  Sparkles,
  RefreshCw,
  Eye,
  Trash2,
  Plus,
  Archive,
  ShieldCheck,
  Target,
  Sliders,
} from 'lucide-react';

interface QueueItem {
  id: string;
  file: File;
  baseName: string;
  srcUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  originalSize: number;
  outputUrl: string | null;
  outputBlob: Blob | null;
  outputSize: number;
  outputWidth: number;
  outputHeight: number;
  usedFormat: ImageExportFormat;
  usedQualityPct: number;
}

interface ImageResizerStudioProps {
  slug: string;
  toolName: string;
  badgeText: string;
  heading: string;
  subtitle: string;
  initialMode?: 'quality' | 'target_kb';
  initialTargetKb?: number;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = src;
  });
}

export default function ImageResizerStudio({
  slug,
  toolName,
  badgeText,
  heading,
  subtitle,
  initialMode = 'quality',
  initialTargetKb = 50,
}: ImageResizerStudioProps) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [compressionMode, setCompressionMode] = useState<'quality' | 'target_kb'>(initialMode);
  const [qualityPct, setQualityPct] = useState<number>(85);
  const [targetSizeVal, setTargetSizeVal] = useState<number>(initialTargetKb);
  const [targetSizeUnit, setTargetSizeUnit] = useState<'KB' | 'MB'>('KB');

  const [dimUnit, setDimUnit] = useState<DimensionUnit>('px');
  const [dpi, setDpi] = useState<96 | 300>(300);
  const [resizeScalePct, setResizeScalePct] = useState<number>(100);
  const [customWidthVal, setCustomWidthVal] = useState<number>(0);
  const [customHeightVal, setCustomHeightVal] = useState<number>(0);
  const [useExplicitDims, setUseExplicitDims] = useState<boolean>(false);
  const [lockAspectRatio, setLockAspectRatio] = useState<boolean>(true);
  const [format, setFormat] = useState<ImageExportFormat>(
    initialMode === 'target_kb' ? 'image/jpeg' : 'image/jpeg'
  );

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<QueueItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.srcUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      }
    };
  }, []);

  const primaryItem = items[0] || null;

  const effectiveTargetKb =
    compressionMode === 'target_kb'
      ? Math.max(5, Math.round(targetSizeUnit === 'MB' ? targetSizeVal * 1024 : targetSizeVal))
      : 0;

  const processBatch = useCallback(
    async (
      sourceList: QueueItem[],
      opts?: {
        mode?: 'quality' | 'target_kb';
        qPct?: number;
        tKb?: number;
        fmt?: ImageExportFormat;
        explicitDims?: boolean;
        wVal?: number;
        hVal?: number;
        u?: DimensionUnit;
        curDpi?: 96 | 300;
        scalePct?: number;
      }
    ) => {
      if (sourceList.length === 0) return;
      setIsProcessing(true);

      const mode = opts?.mode ?? compressionMode;
      const qPct = opts?.qPct ?? qualityPct;
      const tKb = opts?.tKb ?? (mode === 'target_kb' ? effectiveTargetKb : 0);
      const fmt = opts?.fmt ?? format;
      const explicit = opts?.explicitDims ?? useExplicitDims;
      const wVal = opts?.wVal ?? customWidthVal;
      const hVal = opts?.hVal ?? customHeightVal;
      const unit = opts?.u ?? dimUnit;
      const curDpi = opts?.curDpi ?? dpi;
      const scalePct = opts?.scalePct ?? resizeScalePct;

      const updated: QueueItem[] = [];

      for (const item of sourceList) {
        try {
          const img = await loadHtmlImage(item.srcUrl);
          let wPx = Math.max(1, Math.round((item.naturalWidth * scalePct) / 100));
          let hPx = Math.max(1, Math.round((item.naturalHeight * scalePct) / 100));

          if (explicit && wVal > 0 && hVal > 0) {
            wPx = convertUnitToPx(wVal, unit, curDpi);
            hPx = convertUnitToPx(hVal, unit, curDpi);
          }

          const res = await compressCanvasToTarget({
            source: img,
            width: wPx,
            height: hPx,
            format: fmt,
            qualityPct: qPct,
            targetKb: tKb > 0 ? tKb : undefined,
          });

          if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
          const nextUrl = URL.createObjectURL(res.blob);

          updated.push({
            ...item,
            outputUrl: nextUrl,
            outputBlob: res.blob,
            outputSize: res.blob.size,
            outputWidth: res.width,
            outputHeight: res.height,
            usedFormat: res.usedFormat,
            usedQualityPct: res.usedQualityPct,
          });
        } catch {
          updated.push(item);
        }
      }

      setItems(updated);
      setIsProcessing(false);
    },
    [
      compressionMode,
      qualityPct,
      effectiveTargetKb,
      format,
      useExplicitDims,
      customWidthVal,
      customHeightVal,
      dimUnit,
      dpi,
      resizeScalePct,
    ]
  );

  const handleFilesAdded = async (fileList: FileList | File[]) => {
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      setErrorMessage('Please select valid image files (PNG, JPG, WebP, or GIF).');
      return;
    }
    setErrorMessage('');

    const newEntries: QueueItem[] = [];
    for (const file of valid) {
      const srcUrl = URL.createObjectURL(file);
      try {
        const img = await loadHtmlImage(srcUrl);
        const cleanBase = file.name.replace(/\.[^.]+$/, '') || 'image';
        newEntries.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          baseName: `${cleanBase}-${compressionMode === 'target_kb' ? `${effectiveTargetKb}kb` : 'resized'}`,
          srcUrl,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          originalSize: file.size,
          outputUrl: null,
          outputBlob: null,
          outputSize: 0,
          outputWidth: img.naturalWidth,
          outputHeight: img.naturalHeight,
          usedFormat: format,
          usedQualityPct: qualityPct,
        });
      } catch {
        URL.revokeObjectURL(srcUrl);
      }
    }

    if (newEntries.length === 0) return;

    const merged = [...items, ...newEntries];
    if (items.length === 0) {
      const first = newEntries[0];
      setCustomWidthVal(convertPxToUnit(first.naturalWidth, dimUnit, dpi));
      setCustomHeightVal(convertPxToUnit(first.naturalHeight, dimUnit, dpi));
    }

    setItems(merged);
    await processBatch(merged);
  };

  const handleLoadSamplePhoto = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 750);
      sky.addColorStop(0, '#1d4ed8');
      sky.addColorStop(0.6, '#38bdf8');
      sky.addColorStop(1, '#fef08a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 1600, 1200);

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(1220, 270, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, 820);
      ctx.lineTo(380, 420);
      ctx.lineTo(780, 790);
      ctx.lineTo(1160, 390);
      ctx.lineTo(1600, 810);
      ctx.lineTo(1600, 1200);
      ctx.lineTo(0, 1200);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, 800, 1600, 400);

      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('LOCALKIT.ONLINE SAMPLE 1600x1200', 90, 1080);
    }
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], 'sample-landscape-photo.png', { type: 'image/png' });
      handleFilesAdded([file]);
    }, 'image/png');
  };

  const handleUnitChange = (nextUnit: DimensionUnit) => {
    if (primaryItem) {
      const currentPxW = useExplicitDims
        ? convertUnitToPx(customWidthVal || primaryItem.naturalWidth, dimUnit, dpi)
        : Math.round((primaryItem.naturalWidth * resizeScalePct) / 100);
      const currentPxH = useExplicitDims
        ? convertUnitToPx(customHeightVal || primaryItem.naturalHeight, dimUnit, dpi)
        : Math.round((primaryItem.naturalHeight * resizeScalePct) / 100);
      setCustomWidthVal(convertPxToUnit(currentPxW, nextUnit, dpi));
      setCustomHeightVal(convertPxToUnit(currentPxH, nextUnit, dpi));
    }
    setDimUnit(nextUnit);
  };

  const handleWidthInput = (raw: number) => {
    const val = Math.max(0.01, raw || 0);
    setUseExplicitDims(true);
    setCustomWidthVal(val);
    if (lockAspectRatio && primaryItem) {
      const wPx = convertUnitToPx(val, dimUnit, dpi);
      const hPx = Math.max(1, Math.round(wPx * (primaryItem.naturalHeight / primaryItem.naturalWidth)));
      setCustomHeightVal(convertPxToUnit(hPx, dimUnit, dpi));
    }
  };

  const handleHeightInput = (raw: number) => {
    const val = Math.max(0.01, raw || 0);
    setUseExplicitDims(true);
    setCustomHeightVal(val);
    if (lockAspectRatio && primaryItem) {
      const hPx = convertUnitToPx(val, dimUnit, dpi);
      const wPx = Math.max(1, Math.round(hPx * (primaryItem.naturalWidth / primaryItem.naturalHeight)));
      setCustomWidthVal(convertPxToUnit(wPx, dimUnit, dpi));
    }
  };

  const handleDownloadAllZip = async () => {
    const ready = items.filter((it) => it.outputBlob);
    if (ready.length === 0) return;

    const usedNames = new Map<string, number>();
    const entries = await Promise.all(
      ready.map(async (it) => {
        const ext = it.usedFormat.replace('image/', '') === 'jpeg' ? 'jpg' : it.usedFormat.replace('image/', '');
        const cleanBase = it.baseName.trim() || 'image';
        const key = `${cleanBase}.${ext}`;
        const count = usedNames.get(key) || 0;
        usedNames.set(key, count + 1);
        const uniqueName = count === 0 ? key : `${cleanBase}-${count + 1}.${ext}`;
        const buffer = await it.outputBlob!.arrayBuffer();
        return { filename: uniqueName, data: new Uint8Array(buffer) };
      })
    );

    const zipBlob = buildZipBlob(entries);
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-images-${Date.now()}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const removeItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target) {
      URL.revokeObjectURL(target.srcUrl);
      if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearAll = () => {
    for (const item of items) {
      URL.revokeObjectURL(item.srcUrl);
      if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
    }
    setItems([]);
  };

  const activePreviewItem = items.find((i) => i.id === previewItemId) || null;
  const totalOriginalBytes = items.reduce((acc, i) => acc + i.originalSize, 0);
  const totalOutputBytes = items.reduce((acc, i) => acc + (i.outputSize || 0), 0);
  const totalSavingsPct =
    totalOriginalBytes > 0 && totalOutputBytes > 0
      ? Math.round(((totalOriginalBytes - totalOutputBytes) / totalOriginalBytes) * 100)
      : 0;

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName={toolName} slug={slug} />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{badgeText}</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">{heading}</h1>
        <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
      </div>

      {/* Upload Box */}
      {items.length === 0 && (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) handleFilesAdded(e.dataTransfer.files);
          }}
          className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-3xl p-10 sm:p-12 text-center cursor-pointer bg-white transition-all shadow-sm hover:bg-slate-50/50"
        >
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={(e) => e.target.files?.length && handleFilesAdded(e.target.files)}
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
          />
          {errorMessage && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
              {errorMessage}
            </div>
          )}
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Upload className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-lg text-slate-800">Select or Drop One or Multiple Images</h3>
          <p className="text-xs text-slate-400 mt-1.5">
            Supports batch PNG, JPG, and WebP • Target exact KB sizes (20KB, 50KB, 100KB) or px/cm/mm/in dimensions
          </p>
          <button
            type="button"
            className="mt-5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow"
          >
            Browse Images
          </button>
          <div className="mt-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleLoadSamplePhoto();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Try Sample 1600×1200 Photo</span>
            </button>
          </div>
        </div>
      )}

      {/* In-tool Ad Banner */}
      <AdBanner slot="in-tool" />

      {/* Editing & Batch Results */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Resize &amp; Size Controls</h3>
                <p className="text-[11px] text-slate-400">
                  Compressed on your device. Nothing was uploaded.
                </p>
              </div>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-slate-400 hover:text-rose-600"
              >
                Clear All
              </button>
            </div>

            {/* Compression Mode Switch */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Compression Mode
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setCompressionMode('target_kb');
                    const kb = Math.max(5, Math.round(targetSizeUnit === 'MB' ? targetSizeVal * 1024 : targetSizeVal));
                    processBatch(items, { mode: 'target_kb', tKb: kb });
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                    compressionMode === 'target_kb'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>Exact Target KB</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompressionMode('quality');
                    processBatch(items, { mode: 'quality', tKb: 0 });
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                    compressionMode === 'quality'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Quality Slider %</span>
                </button>
              </div>

              {compressionMode === 'target_kb' ? (
                <div className="space-y-2.5 p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200/80">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Maximum File Size
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={20000}
                        value={targetSizeVal}
                        onChange={(e) => {
                          const v = Math.max(1, Number(e.target.value) || 1);
                          setTargetSizeVal(v);
                        }}
                        className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
                      />
                    </div>
                    <div className="w-24">
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Unit</label>
                      <select
                        value={targetSizeUnit}
                        onChange={(e) => setTargetSizeUnit(e.target.value as 'KB' | 'MB')}
                        className="w-full px-2.5 py-2 text-sm font-bold border border-slate-300 rounded-lg bg-white text-slate-900"
                      >
                        <option value="KB">KB</option>
                        <option value="MB">MB</option>
                      </select>
                    </div>
                  </div>

                  {/* Portal Presets */}
                  <div className="flex flex-wrap gap-1.5">
                    {[20, 50, 100, 200, 500].map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => {
                          setTargetSizeUnit('KB');
                          setTargetSizeVal(kb);
                          processBatch(items, { mode: 'target_kb', tKb: kb });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                          targetSizeUnit === 'KB' && targetSizeVal === kb
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {kb} KB
                      </button>
                    ))}
                  </div>
                  {format === 'image/png' && (
                    <p className="text-[11px] text-amber-700 font-medium">
                      Note: Exact KB targeting automatically exports JPEG/WebP so file weight compresses reliably.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                    <span>Output Quality</span>
                    <span>{qualityPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={qualityPct}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setQualityPct(val);
                      processBatch(items, { mode: 'quality', qPct: val, tKb: 0 });
                    }}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Dimensions with PX / CM / MM / IN */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Dimensions
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={dimUnit}
                    onChange={(e) => handleUnitChange(e.target.value as DimensionUnit)}
                    className="px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 text-[11px] font-bold text-slate-700"
                    aria-label="Dimension unit"
                  >
                    <option value="px">Pixels (px)</option>
                    <option value="cm">Centimeters (cm)</option>
                    <option value="mm">Millimeters (mm)</option>
                    <option value="in">Inches (in)</option>
                  </select>
                  {dimUnit !== 'px' && (
                    <select
                      value={dpi}
                      onChange={(e) => setDpi(Number(e.target.value) as 96 | 300)}
                      className="px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 text-[11px] font-bold text-slate-700"
                      aria-label="Print DPI"
                    >
                      <option value={300}>300 DPI</option>
                      <option value={96}>96 DPI</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => setLockAspectRatio(!lockAspectRatio)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg ${
                      lockAspectRatio ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {lockAspectRatio ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    <span>Lock</span>
                  </button>
                </div>
              </div>

              {/* Scale Presets */}
              <div className="grid grid-cols-4 gap-1.5">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      setUseExplicitDims(false);
                      setResizeScalePct(pct);
                      if (primaryItem) {
                        const wPx = Math.round((primaryItem.naturalWidth * pct) / 100);
                        const hPx = Math.round((primaryItem.naturalHeight * pct) / 100);
                        setCustomWidthVal(convertPxToUnit(wPx, dimUnit, dpi));
                        setCustomHeightVal(convertPxToUnit(hPx, dimUnit, dpi));
                      }
                      processBatch(items, { explicitDims: false, scalePct: pct });
                    }}
                    className={`py-1.5 text-[11px] font-bold rounded-lg transition-colors ${
                      !useExplicitDims && resizeScalePct === pct
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">Width ({dimUnit})</span>
                  <input
                    type="number"
                    step={dimUnit === 'px' ? 1 : 0.1}
                    value={customWidthVal}
                    onChange={(e) => handleWidthInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">Height ({dimUnit})</span>
                  <input
                    type="number"
                    step={dimUnit === 'px' ? 1 : 0.1}
                    value={customHeightVal}
                    onChange={(e) => handleHeightInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Output Format */}
            <div className="pt-2 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                Output Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['image/jpeg', 'image/png', 'image/webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setFormat(fmt);
                      processBatch(items, { fmt });
                    }}
                    className={`py-2 text-xs font-bold rounded-lg uppercase transition-all ${
                      format === fmt
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {fmt === 'image/jpeg' ? 'JPG' : fmt.replace('image/', '')}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => processBatch(items)}
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
              <span>{isProcessing ? 'Compressing Locally...' : 'Apply & Compress Images'}</span>
            </button>

            <input
              type="file"
              multiple
              ref={fileInputRef}
              onChange={(e) => e.target.files?.length && handleFilesAdded(e.target.files)}
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add More Photos to Batch</span>
            </button>
          </div>

          {/* Batch Results & Previews */}
          <div className="lg:col-span-7 space-y-4">
            {/* Summary Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <span className="text-[11px] text-slate-400 block uppercase font-medium">
                    Original ({items.length} {items.length === 1 ? 'file' : 'files'})
                  </span>
                  <span className="font-bold text-slate-800 text-sm">{formatFileBytes(totalOriginalBytes)}</span>
                </div>
                <span className="text-slate-300">→</span>
                <div>
                  <span className="text-[11px] text-indigo-500 block uppercase font-semibold">Output Total</span>
                  <span className="font-bold text-indigo-700 text-sm">{formatFileBytes(totalOutputBytes)}</span>
                </div>
                {totalSavingsPct > 0 && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    {totalSavingsPct}% Smaller
                  </span>
                )}
              </div>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadAllZip}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  <span>Download All (.ZIP)</span>
                </button>
              )}
            </div>

            {/* Individual Result Cards */}
            <div className="space-y-3">
              {items.map((item) => {
                const ext =
                  item.usedFormat === 'image/jpeg' ? 'jpg' : item.usedFormat.replace('image/', '');
                const itemSavings =
                  item.originalSize > 0 && item.outputSize > 0
                    ? Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100)
                    : 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                      <div className="w-full sm:w-28 h-28 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                        {item.outputUrl ? (
                          <img
                            src={item.outputUrl}
                            alt={item.baseName}
                            className="max-w-full max-h-full object-contain"
                          />
                        ) : (
                          <RefreshCw className="w-5 h-5 text-slate-400 animate-spin" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 w-full space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-slate-800 truncate">{item.file.name}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {formatFileBytes(item.originalSize)} ({item.naturalWidth}×{item.naturalHeight}) →{' '}
                              <span className="font-bold text-indigo-700">
                                {formatFileBytes(item.outputSize)} ({item.outputWidth}×{item.outputHeight} px)
                              </span>
                              {itemSavings > 0 && (
                                <span className="ml-1.5 text-emerald-700 font-bold">-{itemSavings}%</span>
                              )}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Remove file"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-end gap-2">
                          <FilenameInput
                            value={item.baseName}
                            onChange={(next) =>
                              setItems((prev) =>
                                prev.map((x) => (x.id === item.id ? { ...x, baseName: next } : x))
                              )
                            }
                            extension={ext}
                            label="Filename"
                            className="flex-1 min-w-[160px]"
                          />
                          <button
                            type="button"
                            onClick={() => setPreviewItemId(item.id)}
                            disabled={!item.outputUrl}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>
                          {item.outputUrl && (
                            <a
                              href={item.outputUrl}
                              download={`${item.baseName.trim() || 'image'}.${ext}`}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Compressed 100% locally in your browser. Zero uploads, zero watermarks.</span>
            </div>
          </div>
        </div>
      )}

      {activePreviewItem && (
        <OutputPreviewModal
          isOpen={Boolean(activePreviewItem)}
          onClose={() => setPreviewItemId(null)}
          title="Compressed Image Preview"
          mediaType="image"
          previewUrl={activePreviewItem.outputUrl}
          filename={activePreviewItem.baseName}
          extension={
            activePreviewItem.usedFormat === 'image/jpeg'
              ? 'jpg'
              : activePreviewItem.usedFormat.replace('image/', '')
          }
          onFilenameChange={(next) =>
            setItems((prev) =>
              prev.map((x) => (x.id === activePreviewItem.id ? { ...x, baseName: next } : x))
            )
          }
          onDownload={() => {
            if (!activePreviewItem.outputUrl) return;
            const ext =
              activePreviewItem.usedFormat === 'image/jpeg'
                ? 'jpg'
                : activePreviewItem.usedFormat.replace('image/', '');
            const a = document.createElement('a');
            a.href = activePreviewItem.outputUrl;
            a.download = `${activePreviewItem.baseName.trim() || 'image'}.${ext}`;
            a.click();
          }}
          details={`${activePreviewItem.outputWidth} × ${activePreviewItem.outputHeight} px • ${formatFileBytes(
            activePreviewItem.outputSize
          )}`}
        />
      )}
    </div>
  );
}
