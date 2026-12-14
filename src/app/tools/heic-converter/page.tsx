'use client';

import React, { useState, useRef } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { formatFileBytes } from '@/lib/imageCompression';
import { buildZipBlob } from '@/lib/zipBuilder';
import { Upload, Download, Image as ImageIcon, Eye, Archive, Trash2, ShieldCheck, Loader2, Sparkles } from 'lucide-react';

interface HeicConvertedItem {
  id: string;
  originalName: string;
  baseName: string;
  originalSize: number;
  outputUrl: string;
  outputBlob: Blob;
  outputSize: number;
  ext: 'jpg' | 'png' | 'webp';
}

export default function HeicConverterPage() {
  const [targetFormat, setTargetFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [qualityPct, setQualityPct] = useState<number>(90);
  const [items, setItems] = useState<HeicConvertedItem[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewItem, setPreviewItem] = useState<HeicConvertedItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const convertSingleFile = async (
    file: File,
    fmt: 'image/jpeg' | 'image/png' | 'image/webp',
    qPct: number
  ): Promise<HeicConvertedItem> => {
    const cleanBase = file.name.replace(/\.(heic|heif|jpg|jpeg|png|webp)$/i, '') || 'iphone-photo';
    const isHeic = /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type);
    const outExt: 'jpg' | 'png' | 'webp' = fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';

    let outBlob: Blob;

    if (isHeic) {
      const mod = await import('heic2any');
      const heic2any = mod.default;
      const toType = fmt === 'image/png' ? 'image/png' : 'image/jpeg';
      const result = await heic2any({
        blob: file,
        toType,
        quality: qPct / 100,
      });
      const firstBlob = Array.isArray(result) ? result[0] : result;

      if (fmt === 'image/webp') {
        const bitmap = await createImageBitmap(firstBlob);
        const c = document.createElement('canvas');
        c.width = bitmap.width;
        c.height = bitmap.height;
        c.getContext('2d')!.drawImage(bitmap, 0, 0);
        outBlob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/webp', qPct / 100));
      } else {
        outBlob = firstBlob;
      }
    } else {
      const bitmap = await createImageBitmap(file);
      const c = document.createElement('canvas');
      c.width = bitmap.width;
      c.height = bitmap.height;
      const ctx = c.getContext('2d')!;
      if (fmt === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
      }
      ctx.drawImage(bitmap, 0, 0);
      outBlob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), fmt, qPct / 100));
    }

    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      originalName: file.name,
      baseName: cleanBase,
      originalSize: file.size,
      outputUrl: URL.createObjectURL(outBlob),
      outputBlob: outBlob,
      outputSize: outBlob.size,
      ext: outExt,
    };
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    if (arr.length === 0) return;
    setErrorMsg('');
    setIsConverting(true);
    const results: HeicConvertedItem[] = [];

    for (const f of arr) {
      try {
        results.push(await convertSingleFile(f, targetFormat, qualityPct));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to decode HEIC image';
        setErrorMsg(`Could not convert ${f.name}: ${msg}`);
      }
    }

    setItems((prev) => [...prev, ...results]);
    setIsConverting(false);
  };

  const handleDownloadSampleFallback = async () => {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 900;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 1200, 900);
    g.addColorStop(0, '#4f46e5');
    g.addColorStop(1, '#06b6d4');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1200, 900);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('SAMPLE IPHONE PHOTO CONVERSION', 110, 460);
    const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
    const sample = new File([blob], 'IMG_1042_sample.png', { type: 'image/png' });
    await handleFiles([sample]);
  };

  const handleDownloadAllZip = async () => {
    if (items.length === 0) return;
    const entries = await Promise.all(
      items.map(async (it) => ({
        filename: `${it.baseName.trim() || 'converted'}.${it.ext}`,
        data: new Uint8Array(await it.outputBlob.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-heic-converted-${Date.now()}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="HEIC to JPG / PNG Batch Converter" slug="heic-converter" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 mb-3">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>iPhone .HEIC / .HEIF Decoder • Batch ZIP • Zero Server Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          HEIC to JPG, PNG &amp; WebP Converter
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Convert Apple iPhone/iPad HEIC &amp; HEIF photos into universal JPG, PNG, or compressed WebP files cleanly inside your browser.
        </p>
      </div>

      {/* Format & Quality Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
            Output Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { fmt: 'image/jpeg', label: 'JPG' },
              { fmt: 'image/png', label: 'PNG' },
              { fmt: 'image/webp', label: 'WebP' },
            ] as const).map((opt) => (
              <button
                key={opt.fmt}
                type="button"
                onClick={() => setTargetFormat(opt.fmt)}
                className={`py-2 rounded-xl text-xs font-bold ${
                  targetFormat === opt.fmt
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
            <span>Output Quality ({targetFormat === 'image/png' ? 'Lossless PNG' : `${qualityPct}%`})</span>
          </div>
          <input
            type="range"
            min={60}
            max={100}
            value={qualityPct}
            disabled={targetFormat === 'image/png'}
            onChange={(e) => setQualityPct(Number(e.target.value))}
            className="w-full accent-indigo-600 disabled:opacity-40"
          />
        </div>
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
        }}
        className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-3xl p-8 sm:p-10 text-center cursor-pointer bg-white transition-all shadow-sm"
      >
        <input
          type="file"
          multiple
          ref={inputRef}
          accept=".heic,.heif,image/heic,image/heif,image/*"
          onChange={(e) => e.target.files?.length && handleFiles(e.target.files)}
          className="hidden"
        />
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}
        {isConverting ? (
          <Loader2 className="w-9 h-9 text-indigo-600 mx-auto mb-3 animate-spin" />
        ) : (
          <Upload className="w-9 h-9 text-indigo-600 mx-auto mb-3" />
        )}
        <h3 className="text-base sm:text-lg font-bold text-slate-900">
          {isConverting ? 'Decoding HEIC Photos Locally...' : 'Select or Drop .HEIC / .HEIF Files'}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Supports batch conversion from iPhone/iPad HEIC photos into standard JPG, PNG, or WebP.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow"
          >
            Browse HEIC / Image Files
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadSampleFallback();
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Try Sample Conversion</span>
          </button>
        </div>
      </div>

      <AdBanner slot="in-tool" />

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <span className="text-xs font-bold text-slate-700">
              {items.length} converted • Zero files uploaded
            </span>
            {items.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAllZip}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Download All (.ZIP)</span>
              </button>
            )}
          </div>

          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-center">
              <img src={item.outputUrl} alt={item.baseName} className="w-24 h-24 rounded-xl object-cover border border-slate-200 shrink-0" />
              <div className="flex-1 min-w-0 w-full space-y-2">
                <div className="flex justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800 truncate">{item.originalName}</p>
                    <p className="text-[11px] text-slate-500">
                      {formatFileBytes(item.originalSize)} → <strong className="text-indigo-700">{formatFileBytes(item.outputSize)} ({item.ext.toUpperCase()})</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(item.outputUrl);
                      setItems((prev) => prev.filter((x) => x.id !== item.id));
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  <FilenameInput
                    value={item.baseName}
                    onChange={(next) =>
                      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, baseName: next } : x)))
                    }
                    extension={item.ext}
                    label="Output Filename"
                    className="flex-1 min-w-[160px]"
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <a
                    href={item.outputUrl}
                    download={`${item.baseName.trim() || 'converted'}.${item.ext}`}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download {item.ext.toUpperCase()}</span>
                  </a>
                </div>
              </div>
            </div>
          ))}

          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>100% browser-side HEIC decoding. Nothing is uploaded.</span>
          </p>
        </div>
      )}

      {previewItem && (
        <OutputPreviewModal
          isOpen={Boolean(previewItem)}
          onClose={() => setPreviewItem(null)}
          title="Converted Photo Preview"
          mediaType="image"
          previewUrl={previewItem.outputUrl}
          filename={previewItem.baseName}
          extension={previewItem.ext}
          onFilenameChange={(next) =>
            setItems((prev) => prev.map((x) => (x.id === previewItem.id ? { ...x, baseName: next } : x)))
          }
          onDownload={() => {
            const a = document.createElement('a');
            a.href = previewItem.outputUrl;
            a.download = `${previewItem.baseName.trim() || 'converted'}.${previewItem.ext}`;
            a.click();
          }}
          details={`${previewItem.ext.toUpperCase()} • ${formatFileBytes(previewItem.outputSize)}`}
        />
      )}
    </div>
  );
}
