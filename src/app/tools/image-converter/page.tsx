'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import { ArrowLeft, Upload, Download, ImageIcon, Trash2, ShieldCheck, Eye } from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal from '@/components/OutputPreviewModal';

interface ConvertedItem {
  id: string;
  originalName: string;
  originalSizeKb: number;
  convertedUrl: string;
  convertedSizeKb: number;
  width: number;
  height: number;
}

const FAQS = [
  {
    q: 'Which formats can I convert between?',
    a: 'Convert any JPG, PNG, WebP, GIF frame, SVG, or BMP image into clean JPG, PNG, or compressed WebP files directly in your browser.',
  },
  {
    q: 'Does converting PNG to JPG preserve transparency?',
    a: 'JPG does not support alpha transparency, so LocalKit fills transparent areas with clean white when exporting to JPG, while preserving full transparency for PNG and WebP.',
  },
];

export default function ImageConverterPage() {
  const [targetFormat, setTargetFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState<number>(92);
  const [items, setItems] = useState<ConvertedItem[]>([]);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [previewItem, setPreviewItem] = useState<{ item: ConvertedItem; name: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ext = targetFormat === 'image/png' ? 'png' : targetFormat === 'image/webp' ? 'webp' : 'jpg';

  const processFiles = async (files: File[], fmt = targetFormat, q = quality) => {
    const out: ConvertedItem[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.readAsDataURL(file);
      });
      const converted = await new Promise<ConvertedItem>((res) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d')!;
          if (fmt === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          const outUrl = canvas.toDataURL(fmt, q / 100);
          const bytes = Math.round(((outUrl.split(',')[1] || '').length * 3) / 4);
          res({
            id: `${file.name}_${Math.random().toString(36).slice(2, 7)}`,
            originalName: file.name,
            originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
            convertedUrl: outUrl,
            convertedSizeKb: Math.max(1, Math.round(bytes / 1024)),
            width: img.width,
            height: img.height,
          });
        };
        img.src = dataUrl;
      });
      out.push(converted);
    }
    setItems(out);
  };

  const handleUpload = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const next = [...sourceFiles, ...valid];
    setSourceFiles(next);
    processFiles(next);
  };

  const downloadItem = (it: ConvertedItem, customBase?: string) => {
    const base = (customBase || it.originalName.replace(/\.[^.]+$/, '')).trim() || 'converted';
    const a = document.createElement('a');
    a.href = it.convertedUrl;
    a.download = `${base}.${ext}`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="Image Format Converter" slug="image-converter" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 mb-3">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Batch WebP ↔ PNG ↔ JPG • 100% Client-Side</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Image Format Converter</h1>
        <p className="text-sm text-slate-500 mt-1">
          Convert WebP, PNG, JPG, and SVG images cleanly in batches without uploading files anywhere.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold uppercase text-slate-500 mb-1.5">Convert All Images To</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'image/png', label: 'PNG' },
                  { id: 'image/jpeg', label: 'JPG' },
                  { id: 'image/webp', label: 'WebP' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setTargetFormat(f.id);
                    if (sourceFiles.length > 0) processFiles(sourceFiles, f.id, quality);
                  }}
                  className={`py-2.5 rounded-xl font-bold border cursor-pointer ${
                    targetFormat === f.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold uppercase text-slate-500 mb-1.5">
              Output Quality: {quality}% {targetFormat === 'image/png' ? '(Lossless)' : ''}
            </label>
            <input
              type="range"
              min="40"
              max="100"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              onMouseUp={() => { if (sourceFiles.length > 0) processFiles(sourceFiles, targetFormat, quality); }}
              onTouchEnd={() => { if (sourceFiles.length > 0) processFiles(sourceFiles, targetFormat, quality); }}
              className="w-full accent-indigo-600 mt-2 cursor-pointer"
            />
          </div>
        </div>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleUpload(e.dataTransfer.files);
          }}
          className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 rounded-2xl p-8 text-center cursor-pointer transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">Drop WebP, PNG, JPG, or SVG images here</p>
          <p className="text-xs text-slate-500 mt-1">Multiple files supported • Instant client-side conversion</p>
        </div>

        {items.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">{items.length} converted image{items.length === 1 ? '' : 's'}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSourceFiles([]);
                    setItems([]);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => items.forEach((it, i) => setTimeout(() => downloadItem(it), i * 120))}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download All</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((it) => (
                <div key={it.id} className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.convertedUrl} alt={it.originalName} className="w-full h-44 object-contain bg-white border-b border-slate-200 p-2" />
                  <div className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{it.originalName}</p>
                      <p className="text-[11px] text-slate-500">
                        {it.originalSizeKb} KB → <strong className="text-emerald-700">{it.convertedSizeKb} KB</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewItem({
                            item: it,
                            name: it.originalName.replace(/\.[^.]+$/, '') || 'converted',
                          })
                        }
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 cursor-pointer"
                        title="Preview & rename before download"
                        aria-label="Preview and rename"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadItem(it)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                      >
                        .{ext.toUpperCase()}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Photos are converted using native Canvas APIs locally — never uploaded.</span>
        </div>
      </div>

      <OutputPreviewModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title="Converted Image Preview"
        mediaType="image"
        previewUrl={previewItem?.item.convertedUrl || null}
        filename={previewItem?.name || 'converted'}
        extension={ext}
        onFilenameChange={(next) =>
          setPreviewItem((prev) => (prev ? { ...prev, name: next } : null))
        }
        onDownload={() => {
          if (previewItem) downloadItem(previewItem.item, previewItem.name);
        }}
        details={
          previewItem
            ? `${previewItem.item.width} × ${previewItem.item.height} px • ${previewItem.item.convertedSizeKb} KB`
            : undefined
        }
        transparentGrid={ext !== 'jpg'}
      />

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
