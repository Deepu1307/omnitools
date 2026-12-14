'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import { ArrowLeft, Upload, Download, FileImage, Loader2, Sparkles, ShieldCheck, CheckCircle2, Eye } from 'lucide-react';
import { ensurePdfJs } from '@/lib/pdfjsLoader';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

const FAQS = [
  {
    q: 'Are my PDF pages uploaded to a server during conversion?',
    a: 'No. LocalKit renders every PDF page onto an HTML5 canvas locally inside your browser. Sensitive documents never leave your device.',
  },
  {
    q: 'What image resolution and formats are supported?',
    a: 'You can export each PDF page in JPG, PNG, or WebP format at 1× (Screen), 2× (Crisp Print), or 3× (Ultra HD) scale.',
  },
];

export default function PdfToJpgPage() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [quality, setQuality] = useState<number>(92);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [customBaseName, setCustomBaseName] = useState('document');
  const [previewPage, setPreviewPage] = useState<RenderedPage | null>(null);
  const [modalFilename, setModalFilename] = useState('document-page-1');
  const inputRef = useRef<HTMLInputElement>(null);

  const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';

  const convertPdf = async (file: File, targetFormat = format, targetScale = scale, targetQ = quality) => {
    setError('');
    setIsProcessing(true);
    setPages([]);
    setProgress('Loading local PDF renderer...');

    try {
      const pdfjs = await ensurePdfJs();
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buffer }).promise;
      const total = pdf.numPages;
      const out: RenderedPage[] = [];

      for (let i = 1; i <= total; i++) {
        setProgress(`Rendering page ${i} of ${total}...`);
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: targetScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const dataUrl = canvas.toDataURL(targetFormat, targetQ / 100);
        const approxBytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
        out.push({
          pageNumber: i,
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
        });
      }
      setPages(out);
    } catch {
      setError('Could not render PDF. If it is password-protected, unlock it first using Unlock PDF.');
    } finally {
      setIsProcessing(false);
      setProgress('');
    }
  };

  const handleFileChange = (file?: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }
    setPdfFile(file);
    setCustomBaseName(file.name.replace(/\.pdf$/i, '') || 'document');
    convertPdf(file);
  };

  const downloadPage = (p: RenderedPage, overrideName?: string) => {
    const base = (customBaseName || 'document').trim();
    const a = document.createElement('a');
    a.href = p.dataUrl;
    a.download = `${overrideName ? overrideName.trim() : `${base}-page-${p.pageNumber}`}.${ext}`;
    a.click();
  };

  const downloadAllPages = () => {
    pages.forEach((p, idx) => {
      setTimeout(() => downloadPage(p), idx * 140);
    });
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="PDF to JPG Converter" slug="pdf-to-jpg" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3">
          <FileImage className="w-3.5 h-3.5" />
          <span>Zero Server Uploads • High-DPI PDF to Image</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">PDF to JPG &amp; PNG Converter</h1>
        <p className="text-sm text-slate-500 mt-1">
          Turn any PDF page into sharp JPG, PNG, or WebP images privately in your browser.
        </p>
      </div>

      {/* Controls & Upload */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold uppercase text-slate-500 mb-1.5">Output Format</label>
            <select
              value={format}
              onChange={(e) => {
                const next = e.target.value as 'image/jpeg' | 'image/png' | 'image/webp';
                setFormat(next);
                if (pdfFile) convertPdf(pdfFile, next, scale, quality);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-800 bg-slate-50"
            >
              <option value="image/jpeg">JPG (Recommended)</option>
              <option value="image/png">PNG (Lossless)</option>
              <option value="image/webp">WebP (Smallest Size)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold uppercase text-slate-500 mb-1.5">Resolution Scale</label>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setScale(s);
                    if (pdfFile) convertPdf(pdfFile, format, s, quality);
                  }}
                  className={`py-2.5 rounded-xl font-bold border cursor-pointer ${
                    scale === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {s}× DPI
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-bold uppercase text-slate-500 mb-1.5">Image Quality: {quality}%</label>
            <input
              type="range"
              min="50"
              max="100"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              onMouseUp={() => { if (pdfFile) convertPdf(pdfFile, format, scale, quality); }}
              onTouchEnd={() => { if (pdfFile) convertPdf(pdfFile, format, scale, quality); }}
              className="w-full accent-indigo-600 mt-2 cursor-pointer"
            />
          </div>
        </div>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFileChange(e.dataTransfer.files?.[0]);
          }}
          className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 rounded-2xl p-8 text-center cursor-pointer transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">
            {pdfFile ? `${pdfFile.name} (${pages.length} page${pages.length === 1 ? '' : 's'})` : 'Click or drag & drop a PDF here'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Converts all pages locally with zero upload delay</p>
        </div>

        {isProcessing && (
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-indigo-600 py-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{progress || 'Converting...'}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {pages.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Rendered {pages.length} high-resolution {ext.toUpperCase()} image{pages.length === 1 ? '' : 's'}</span>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-48">
                  <FilenameInput
                    value={customBaseName}
                    onChange={setCustomBaseName}
                    extension={`-page-N.${ext}`}
                    label="Base Filename"
                  />
                </div>
                <button
                  type="button"
                  onClick={downloadAllPages}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download All ({pages.length})</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pages.map((p) => (
                <div key={p.pageNumber} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.dataUrl} alt={`Page ${p.pageNumber}`} className="w-full h-52 object-contain bg-white border-b border-slate-200" />
                  <div className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">Page {p.pageNumber}</p>
                      <p className="text-[11px] text-slate-500">{p.width}×{p.height} • ~{p.sizeKb} KB</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewPage(p);
                          setModalFilename(`${(customBaseName || 'document').trim()}-page-${p.pageNumber}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold cursor-pointer"
                        title="Preview full resolution"
                      >
                        <Eye className="w-3.5 h-3.5 text-indigo-600" />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadPage(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      <OutputPreviewModal
        isOpen={Boolean(previewPage)}
        onClose={() => setPreviewPage(null)}
        title={previewPage ? `Page ${previewPage.pageNumber} Preview` : 'Page Preview'}
        mediaType="image"
        previewUrl={previewPage?.dataUrl || null}
        filename={modalFilename}
        extension={ext}
        onFilenameChange={setModalFilename}
        onDownload={() => {
          if (previewPage) {
            downloadPage(previewPage, modalFilename);
            setPreviewPage(null);
          }
        }}
        details={previewPage ? `${previewPage.width}×${previewPage.height}px • ~${previewPage.sizeKb} KB` : undefined}
        transparentGrid={false}
      />

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser-rendered • Your PDF files are never sent to any external server.</span>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
