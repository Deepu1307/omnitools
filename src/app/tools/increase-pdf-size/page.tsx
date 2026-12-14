'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FilePlus2,
  Upload,
  Download,
  Eye,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { increasePdfToTargetSize } from '@/lib/pdfSizeIncreaser';

const PRESETS = [
  { label: '100 KB', value: 100, unit: 'KB' as const },
  { label: '200 KB', value: 200, unit: 'KB' as const },
  { label: '500 KB', value: 500, unit: 'KB' as const },
  { label: '1 MB', value: 1, unit: 'MB' as const },
  { label: '2 MB', value: 2, unit: 'MB' as const },
  { label: '5 MB', value: 5, unit: 'MB' as const },
];

const FAQS = [
  {
    q: 'Why does a website ask for a minimum PDF size?',
    a: 'Some university admission systems, tender portals, and employer forms reject compact vector PDFs under 100KB or 200KB as a heuristic check. Increasing size lets your document pass cleanly without scanning and re-printing.',
  },
  {
    q: 'Does my confidential PDF upload anywhere?',
    a: 'Never. Everything runs offline in your browser using pdf-lib.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function IncreasePdfSizePage() {
  const [file, setFile] = useState<File | null>(null);
  const [targetValue, setTargetValue] = useState<number>(200);
  const [unit, setUnit] = useState<'KB' | 'MB'>('KB');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [finalBytes, setFinalBytes] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(0);
  const [alreadyExceeded, setAlreadyExceeded] = useState<boolean>(false);
  const [customFilename, setCustomFilename] = useState<string>('enlarged-document');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const handleSelectFile = (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a valid PDF document.');
      return;
    }
    setError('');
    setFile(f);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    const stem = f.name.replace(/\.pdf$/i, '') || 'document';
    setCustomFilename(`${stem}-${targetValue}${unit.toLowerCase()}`);
  };

  const handleIncrease = async () => {
    if (!file) return;
    setError('');
    setIsProcessing(true);
    const targetBytes = Math.max(4096, Math.round(targetValue * (unit === 'MB' ? 1024 * 1024 : 1024)));

    try {
      const res = await increasePdfToTargetSize(file, targetBytes);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(res.blob));
      setFinalBytes(res.finalBytes);
      setPageCount(res.pageCount);
      setAlreadyExceeded(res.alreadyExceeded);
    } catch (err) {
      setError(
        err instanceof Error && err.message.toLowerCase().includes('encrypt')
          ? 'This PDF is password-protected. Please unlock it first using Unlock PDF.'
          : 'Could not process this PDF file. Please verify it is not corrupted.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `${(customFilename || 'enlarged-document').trim()}.pdf`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Increase PDF Size in KB & MB" slug="increase-pdf-size" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-3">
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>Vector Text Preserved • Standards-Compliant • 100% Private</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Increase PDF Size in KB &amp; MB
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Grow any small PDF to 100KB, 200KB, 1MB, or custom size while keeping crisp vector text and clickable links untouched.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleSelectFile(e.dataTransfer.files?.[0]);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleSelectFile(e.target.files?.[0])}
          />
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {file ? `${file.name} (${formatBytes(file.size)})` : 'Drop a PDF document here, or click to select'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Zero server uploads • Runs offline in your browser</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">Quick Minimum Size Targets</label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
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
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Custom Target PDF Size</label>
            <div className="flex rounded-xl border border-slate-300 overflow-hidden bg-white">
              <input
                type="number"
                min={10}
                max={unit === 'MB' ? 50 : 50000}
                step={unit === 'MB' ? 0.5 : 10}
                value={targetValue}
                onChange={(e) => setTargetValue(Math.max(5, Number(e.target.value) || 5))}
                className="flex-1 min-w-0 px-3 py-2 text-sm font-bold text-slate-800 focus:outline-none"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'KB' | 'MB')}
                aria-label="PDF size unit"
                className="px-3 py-2 bg-slate-100 border-l border-slate-200 text-xs font-bold text-slate-700"
              >
                <option value="KB">KB</option>
                <option value="MB">MB</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleIncrease}
            disabled={!file || isProcessing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Increasing PDF Size...</span>
              </>
            ) : (
              <>
                <FilePlus2 className="w-4 h-4" />
                <span>Increase PDF to {targetValue} {unit}</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {outputUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {file ? formatBytes(file.size) : ''} → {formatBytes(finalBytes)} ({pageCount} page{pageCount === 1 ? '' : 's'})
                </span>
              </div>
              {alreadyExceeded && (
                <span className="text-[11px] font-semibold text-amber-700">
                  Original PDF was already larger than target
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension="pdf"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Text layers, fonts, and hyperlinks stay crisp—your PDF never uploads anywhere.</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Enlarged PDF Preview"
        mediaType="pdf"
        previewUrl={outputUrl}
        filename={customFilename}
        extension="pdf"
        details={`${formatBytes(finalBytes)} • ${pageCount} pages`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
