'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Maximize2,
  Upload,
  Download,
  Eye,
  Trash2,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Archive,
  Sparkles,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import {
  increaseImageToTargetSize,
  type TargetOutputFormat,
} from '@/lib/imageSizeIncreaser';
import { buildZipBlob } from '@/lib/zipBuilder';

interface QueuedImage {
  id: string;
  file: File;
  originalUrl: string;
  outputUrl: string | null;
  outputBlob: Blob | null;
  outputBytes: number;
  width: number;
  height: number;
  extension: string;
  customName: string;
  alreadyExceeded: boolean;
}

const TARGET_PRESETS = [
  { label: '20 KB', value: 20, unit: 'KB' as const },
  { label: '50 KB', value: 50, unit: 'KB' as const },
  { label: '100 KB', value: 100, unit: 'KB' as const },
  { label: '200 KB', value: 200, unit: 'KB' as const },
  { label: '500 KB', value: 500, unit: 'KB' as const },
  { label: '1 MB', value: 1, unit: 'MB' as const },
  { label: '2 MB', value: 2, unit: 'MB' as const },
];

const FAQS = [
  {
    q: 'Will government portals, visa forms, and Photoshop accept the resized file?',
    a: 'Yes. JPEG files use standard COM (0xFFFE) segments before scan data and PNG files use CRC-validated tEXt chunks before IEND, both following official image container specifications.',
  },
  {
    q: 'Should I turn on Resolution Boost?',
    a: 'Leave Resolution Boost OFF if a portal requires exact pixel or centimeter dimensions (like 200x230 px). Turn it ON if you also want small thumbnails upscaled cleanly alongside growing KB size.',
  },
  {
    q: 'Are my photos ever uploaded to a server?',
    a: 'Never. Every encoding pass and size adjustment runs 100% locally in your browser with zero uploads and no watermarks.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function IncreaseImageSizePage() {
  const [items, setItems] = useState<QueuedImage[]>([]);
  const [targetValue, setTargetValue] = useState<number>(100);
  const [unit, setUnit] = useState<'KB' | 'MB'>('KB');
  const [format, setFormat] = useState<TargetOutputFormat>('jpeg');
  const [allowUpscale, setAllowUpscale] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [previewItem, setPreviewItem] = useState<QueuedImage | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      items.forEach((it) => {
        URL.revokeObjectURL(it.originalUrl);
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const nextItems: QueuedImage[] = valid.map((f) => {
      const baseName = f.name.replace(/\.[^.]+$/, '') || 'image';
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file: f,
        originalUrl: URL.createObjectURL(f),
        outputUrl: null,
        outputBlob: null,
        outputBytes: 0,
        width: 0,
        height: 0,
        extension: format === 'jpeg' ? 'jpg' : format,
        customName: `${baseName}-${targetValue}${unit.toLowerCase()}`,
        alreadyExceeded: false,
      };
    });
    setItems((prev) => [...prev, ...nextItems]);
  };

  const handleIncreaseAll = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);
    const targetBytes = Math.max(2048, Math.round(targetValue * (unit === 'MB' ? 1024 * 1024 : 1024)));

    try {
      const updated = await Promise.all(
        items.map(async (it) => {
          const res = await increaseImageToTargetSize(it.file, {
            targetBytes,
            format,
            allowUpscale,
          });
          if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
          return {
            ...it,
            outputUrl: URL.createObjectURL(res.blob),
            outputBlob: res.blob,
            outputBytes: res.blob.size,
            width: res.width,
            height: res.height,
            extension: res.extension,
            alreadyExceeded: res.alreadyExceeded,
          };
        })
      );
      setItems(updated);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadOne = (item: QueuedImage) => {
    if (!item.outputUrl) return;
    const a = document.createElement('a');
    a.href = item.outputUrl;
    const cleanName = (item.customName || 'image').trim();
    a.download = `${cleanName}.${item.extension}`;
    a.click();
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.outputBlob);
    if (ready.length === 0) return;
    const entries = await Promise.all(
      ready.map(async (it, idx) => ({
        filename: `${(it.customName || `image-${idx + 1}`).trim()}.${it.extension}`,
        data: new Uint8Array(await it.outputBlob!.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-increased-${targetValue}${unit.toLowerCase()}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalUrl);
        if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
      }
      return prev.filter((x) => x.id !== id);
    });
  };

  const readyCount = items.filter((it) => it.outputUrl).length;

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Increase Image Size in KB & MB" slug="increase-image-size" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Minimum KB Upload Solver • Batch + ZIP • Zero Uploads</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Increase Image Size in KB &amp; MB
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Safely grow JPG, PNG, or WebP photos to meet 20KB, 50KB, 100KB, 1MB, or custom portal requirements without ruining image sharpness.
        </p>
      </div>

      {/* Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* Upload Dropzone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            Drop one or multiple photos here, or tap to browse
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Supports JPG, JPEG, PNG, WebP • Unlimited files, 100% browser processing
          </p>
        </div>

        {/* Target KB Presets */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Quick Target Size Presets
          </label>
          <div className="flex flex-wrap gap-2">
            {TARGET_PRESETS.map((p) => {
              const active = targetValue === p.value && unit === p.unit;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setTargetValue(p.value);
                    setUnit(p.unit);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Size + Format + Upscale Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Target Minimum Size
            </label>
            <div className="flex rounded-xl border border-slate-300 overflow-hidden bg-white">
              <input
                type="number"
                min={2}
                max={unit === 'MB' ? 50 : 25000}
                step={unit === 'MB' ? 0.5 : 5}
                value={targetValue}
                onChange={(e) => setTargetValue(Math.max(1, Number(e.target.value) || 1))}
                className="flex-1 min-w-0 px-3 py-2 text-sm font-bold text-slate-800 focus:outline-none"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'KB' | 'MB')}
                aria-label="Size unit"
                className="px-3 py-2 bg-slate-100 border-l border-slate-200 text-xs font-bold text-slate-700"
              >
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Output Image Format
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as TargetOutputFormat)}
              aria-label="Output image format"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800"
            >
              <option value="jpeg">JPG / JPEG (Most Portals)</option>
              <option value="png">PNG (Lossless)</option>
              <option value="webp">WebP (Modern Web)</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={allowUpscale}
                onChange={(e) => setAllowUpscale(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300"
              />
              <span className="text-xs font-semibold text-slate-700 leading-tight">
                Boost resolution cleanly too (if small)
              </span>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Exact size padding keeps aspect ratio &amp; sharp pixels</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {readyCount > 1 && (
              <button
                type="button"
                onClick={handleDownloadZip}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Archive className="w-4 h-4" />
                <span>Download All ZIP ({readyCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleIncreaseAll}
              disabled={items.length === 0 || isProcessing}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Increasing Size...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Increase to {targetValue} {unit}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Results Queue */}
      {items.length > 0 && (
        <div className="mt-6 space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={item.outputUrl || item.originalUrl}
                  alt={item.file.name}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{item.file.name}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                    <span>Original: {formatBytes(item.file.size)}</span>
                    {item.outputUrl && (
                      <>
                        <span>→</span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          New: {formatBytes(item.outputBytes)} ({item.width}×{item.height})
                        </span>
                      </>
                    )}
                  </div>
                  {item.alreadyExceeded && item.outputUrl && (
                    <p className="text-[11px] text-amber-600 mt-0.5 font-medium">
                      Already exceeded {targetValue} {unit}; encoded cleanly at max quality.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {item.outputUrl && (
                  <>
                    <div className="w-full sm:w-48">
                      <FilenameInput
                        label="Filename"
                        value={item.customName}
                        extension={item.extension}
                        onChange={(next) =>
                          setItems((prev) =>
                            prev.map((x) => (x.id === item.id ? { ...x, customName: next } : x))
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 mt-auto"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadOne(item)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold mt-auto"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label="Remove file"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors mt-auto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={Boolean(previewItem && previewItem.outputUrl)}
        onClose={() => setPreviewItem(null)}
        title="Increased Image Preview"
        mediaType="image"
        previewUrl={previewItem?.outputUrl || null}
        filename={previewItem?.customName || 'image'}
        extension={previewItem?.extension || 'jpg'}
        details={
          previewItem
            ? `${formatBytes(previewItem.outputBytes)} • ${previewItem.width}×${previewItem.height}px`
            : undefined
        }
        onFilenameChange={(next) => {
          if (!previewItem) return;
          setPreviewItem({ ...previewItem, customName: next });
          setItems((prev) =>
            prev.map((x) => (x.id === previewItem.id ? { ...x, customName: next } : x))
          );
        }}
        onDownload={() => previewItem && handleDownloadOne(previewItem)}
      />
    </div>
  );
}
