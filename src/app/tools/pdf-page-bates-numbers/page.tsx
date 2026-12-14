'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Hash,
  Upload,
  Download,
  Eye,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ensurePdfJs } from '@/lib/pdfjsLoader';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

type NumberMode = 'page_numbers' | 'bates';
type StampFormat = 'page_x_of_y' | 'x_slash_y' | 'dash_x_dash' | 'plain_x' | 'roman';
type CornerPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';
type FontChoice = 'helvetica' | 'times' | 'courier';

const COLOR_OPTIONS = [
  { id: 'black', label: 'Black', hex: '#0f172a', rgb: [0.06, 0.09, 0.16] as const },
  { id: 'slate', label: 'Slate', hex: '#475569', rgb: [0.28, 0.33, 0.41] as const },
  { id: 'navy', label: 'Navy', hex: '#1e3a8a', rgb: [0.12, 0.23, 0.54] as const },
  { id: 'crimson', label: 'Crimson', hex: '#b91c1c', rgb: [0.73, 0.11, 0.11] as const },
];

const FAQS = [
  {
    q: 'Are stamped numbers crisp vector text rather than blurry images?',
    a: 'Yes. Every page number and Bates stamp is drawn using native embedded PDF Standard Fonts (Helvetica, Times Roman, or Courier) so numbers stay crisp at any zoom or print DPI.',
  },
  {
    q: 'Does my legal or confidential PDF upload to any server?',
    a: 'Never. Everything runs offline inside your browser memory.',
  },
];

function toRoman(num: number): string {
  const vals: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [v, sym] of vals) {
    while (n >= v) {
      out += sym;
      n -= v;
    }
  }
  return out;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function PdfPageBatesNumbersPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [sampleThumb, setSampleThumb] = useState<string | null>(null);
  const [isLoadingThumb, setIsLoadingThumb] = useState<boolean>(false);

  const [mode, setMode] = useState<NumberMode>('page_numbers');
  const [stampFormat, setStampFormat] = useState<StampFormat>('page_x_of_y');
  const [batesPrefix, setBatesPrefix] = useState<string>('EXH-');
  const [batesSuffix, setBatesSuffix] = useState<string>('');
  const [batesDigits, setBatesDigits] = useState<number>(6);
  const [startNumber, setStartNumber] = useState<number>(1);
  const [skipCoverPage, setSkipCoverPage] = useState<boolean>(false);
  const [position, setPosition] = useState<CornerPosition>('bottom-right');
  const [fontChoice, setFontChoice] = useState<FontChoice>('helvetica');
  const [fontSize, setFontSize] = useState<number>(11);
  const [marginPt, setMarginPt] = useState<number>(28);
  const [colorId, setColorId] = useState<string>('slate');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [customFilename, setCustomFilename] = useState<string>('numbered-document');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const activeColor = COLOR_OPTIONS.find((c) => c.id === colorId) || COLOR_OPTIONS[1];

  const formatLabelForStep = useMemo(() => {
    return (seqIndex: number, totalStamped: number): string => {
      const n = startNumber + seqIndex;
      if (mode === 'bates') {
        const padded = String(n).padStart(batesDigits, '0');
        return `${batesPrefix}${padded}${batesSuffix}`;
      }
      const totalDisplay = startNumber + totalStamped - 1;
      if (stampFormat === 'page_x_of_y') return `Page ${n} of ${totalDisplay}`;
      if (stampFormat === 'x_slash_y') return `${n} / ${totalDisplay}`;
      if (stampFormat === 'dash_x_dash') return `- ${n} -`;
      if (stampFormat === 'roman') return toRoman(n);
      return `${n}`;
    };
  }, [mode, startNumber, batesDigits, batesPrefix, batesSuffix, stampFormat]);

  const previewSampleText = formatLabelForStep(0, Math.max(1, pageCount || 5));

  const handleFile = async (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid PDF document.');
      return;
    }
    setError('');
    setFile(f);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    const stem = f.name.replace(/\.pdf$/i, '') || 'document';
    setCustomFilename(`${stem}-numbered`);
    setIsLoadingThumb(true);

    try {
      const pdfjs = await ensurePdfJs();
      const buf = await f.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: buf }).promise;
      setPageCount(doc.numPages);
      const pg = await doc.getPage(1);
      const vp = pg.getViewport({ scale: 1.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pg.render({ canvasContext: ctx, viewport: vp }).promise;
      setSampleThumb(canvas.toDataURL('image/jpeg', 0.85));
    } catch (_) {
      setError('Could not load PDF preview. If encrypted, unlock it first.');
    } finally {
      setIsLoadingThumb(false);
    }
  };

  const handleApplyNumbers = async () => {
    if (!file) return;
    setError('');
    setIsProcessing(true);

    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const fontEnum =
        fontChoice === 'times'
          ? StandardFonts.TimesRoman
          : fontChoice === 'courier'
          ? StandardFonts.CourierBold
          : StandardFonts.Helvetica;
      const font = await doc.embedFont(fontEnum);
      const pages = doc.getPages();
      const startIdx = skipCoverPage && pages.length > 1 ? 1 : 0;
      const totalStamped = Math.max(1, pages.length - startIdx);

      for (let i = startIdx; i < pages.length; i++) {
        const pg = pages[i];
        const seq = i - startIdx;
        const label = formatLabelForStep(seq, totalStamped);
        const textWidth = font.widthOfTextAtSize(label, fontSize);
        const { x, y, width, height } = pg.getCropBox();

        let drawX = x + marginPt;
        if (position.endsWith('center')) {
          drawX = x + (width - textWidth) / 2;
        } else if (position.endsWith('right')) {
          drawX = x + width - marginPt - textWidth;
        }

        const drawY = position.startsWith('top')
          ? y + height - marginPt - fontSize
          : y + marginPt;

        pg.drawText(label, {
          x: drawX,
          y: drawY,
          size: fontSize,
          font,
          color: rgb(activeColor.rgb[0], activeColor.rgb[1], activeColor.rgb[2]),
        });
      }

      const bytes = await doc.save();
      const outBuf = new ArrayBuffer(bytes.length);
      new Uint8Array(outBuf).set(bytes);
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(blob));
      setOutputBytes(blob.size);
    } catch (_) {
      setError('Failed to stamp page numbers on this PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `${(customFilename || 'numbered-document').trim()}.pdf`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="PDF Page & Legal Bates Numbering" slug="pdf-page-bates-numbers" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Hash className="w-3.5 h-3.5" />
          <span>Vector Page Numbers • Legal Bates Stamps (EXH-000001) • Offline</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          PDF Page &amp; Legal Bates Numbering
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Add crisp vector page numbers or sequential legal Bates stamps to reports, theses, and discovery exhibits directly inside your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-5 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {file ? `${file.name} (${pageCount} page${pageCount === 1 ? '' : 's'})` : 'Drop a PDF file here, or click to select'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Never uploaded anywhere • Unlimited pages</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-4">
            {/* Mode Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('page_numbers')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
                  mode === 'page_numbers'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Standard Page Numbers
              </button>
              <button
                type="button"
                onClick={() => setMode('bates')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
                  mode === 'bates'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Legal Bates Numbering
              </button>
            </div>

            {mode === 'page_numbers' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Format Style</label>
                  <select
                    value={stampFormat}
                    onChange={(e) => setStampFormat(e.target.value as StampFormat)}
                    aria-label="Page number format style"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="page_x_of_y">Page 1 of N</option>
                    <option value="x_slash_y">1 / N</option>
                    <option value="dash_x_dash">- 1 -</option>
                    <option value="plain_x">1, 2, 3</option>
                    <option value="roman">Roman (I, II, III...)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Counting At</label>
                  <input
                    type="number"
                    min={1}
                    value={startNumber}
                    onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Prefix</label>
                  <input
                    type="text"
                    value={batesPrefix}
                    onChange={(e) => setBatesPrefix(e.target.value)}
                    placeholder="EXH-"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Start #</label>
                  <input
                    type="number"
                    min={1}
                    value={startNumber}
                    onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Zero Digits</label>
                  <select
                    value={batesDigits}
                    onChange={(e) => setBatesDigits(Number(e.target.value))}
                    aria-label="Zero padding digits"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    {[4, 5, 6, 7, 8].map((d) => (
                      <option key={d} value={d}>
                        {d} digits
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Suffix</label>
                  <input
                    type="text"
                    value={batesSuffix}
                    onChange={(e) => setBatesSuffix(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                  />
                </div>
              </div>
            )}

            {/* 6-Corner Picker */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Stamp Position</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['top-left', 'Top Left'],
                    ['top-center', 'Top Center'],
                    ['top-right', 'Top Right'],
                    ['bottom-left', 'Bottom Left'],
                    ['bottom-center', 'Bottom Center'],
                    ['bottom-right', 'Bottom Right'],
                  ] as [CornerPosition, string][]
                ).map(([pos, label]) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosition(pos)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border ${
                      position === pos
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font, Size, Margin, Color */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Font</label>
                <select
                  value={fontChoice}
                  onChange={(e) => setFontChoice(e.target.value as FontChoice)}
                  aria-label="PDF stamp font"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="helvetica">Helvetica (Sans)</option>
                  <option value="times">Times Roman</option>
                  <option value="courier">Courier (Monospace)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Size ({fontSize}pt)</label>
                <input
                  type="range"
                  min={8}
                  max={22}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-indigo-600 mt-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Edge ({marginPt}pt)</label>
                <input
                  type="range"
                  min={12}
                  max={60}
                  value={marginPt}
                  onChange={(e) => setMarginPt(Number(e.target.value))}
                  className="w-full accent-indigo-600 mt-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Text Color</label>
                <div className="flex items-center gap-1.5 pt-1">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorId(c.id)}
                      style={{ backgroundColor: c.hex }}
                      aria-label={c.label}
                      className={`w-6 h-6 rounded-full border ${
                        colorId === c.id ? 'ring-2 ring-indigo-500 ring-offset-1' : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={skipCoverPage}
                onChange={(e) => setSkipCoverPage(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span>Skip Page 1 (leave cover sheet unnumbered)</span>
            </label>
          </div>

          {/* Live Placement Preview */}
          <div className="lg:col-span-5 bg-slate-100 rounded-2xl border border-slate-200 p-4 flex flex-col items-center justify-center min-h-[280px]">
            {isLoadingThumb ? (
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            ) : (
              <div className="relative w-full max-w-[260px] aspect-[3/4] bg-white rounded-xl border border-slate-300 shadow-md overflow-hidden flex items-center justify-center">
                {sampleThumb ? (
                  <img src={sampleThumb} alt="PDF Page 1" className="w-full h-full object-contain" />
                ) : (
                  <div className="p-6 text-center space-y-2 opacity-40">
                    <div className="h-2.5 bg-slate-300 rounded w-3/4 mx-auto" />
                    <div className="h-2 bg-slate-200 rounded w-full" />
                    <div className="h-2 bg-slate-200 rounded w-5/6" />
                    <div className="h-2 bg-slate-200 rounded w-full" />
                  </div>
                )}
                <span
                  style={{ color: activeColor.hex }}
                  className={`absolute px-2 py-0.5 rounded bg-white/85 border border-indigo-200 font-bold text-[11px] shadow-xs pointer-events-none ${
                    position.startsWith('top') ? 'top-2.5' : 'bottom-2.5'
                  } ${
                    position.endsWith('left')
                      ? 'left-2.5'
                      : position.endsWith('center')
                      ? 'left-1/2 -translate-x-1/2'
                      : 'right-2.5'
                  }`}
                >
                  {skipCoverPage ? '(Skipped on Pg 1) ' : ''}
                  {previewSampleText}
                </span>
              </div>
            )}
            <p className="text-[11px] text-slate-500 mt-2 font-medium">
              Preview stamp: <strong className="text-slate-800">{previewSampleText}</strong>
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Vector PDF stamps • Original pages &amp; text untouched</span>
          </div>
          <button
            type="button"
            onClick={handleApplyNumbers}
            disabled={!file || isProcessing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Stamping Pages...</span>
              </>
            ) : (
              <>
                <Hash className="w-4 h-4" />
                <span>Stamp {pageCount > 0 ? `${pageCount} ` : ''}Pages</span>
              </>
            )}
          </button>
        </div>

        {outputUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Numbered PDF Ready ({pageCount} pages • {formatBytes(outputBytes)})
              </span>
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
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Numbered PDF Preview"
        mediaType="pdf"
        previewUrl={outputUrl}
        filename={customFilename}
        extension="pdf"
        details={`${pageCount} pages • ${formatBytes(outputBytes)}`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
