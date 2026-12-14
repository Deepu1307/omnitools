'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  PenTool,
  Download,
  Eye,
  FileText,
  Archive,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { buildZipBlob } from '@/lib/zipBuilder';

type PaperStyle = 'ruled' | 'grid' | 'ivory' | 'plain';
type InkPreset = 'royal_blue' | 'ballpoint_navy' | 'black' | 'red' | 'green';

const FONT_STYLES = [
  { id: 'caveat', label: 'Neat Student Print', family: '"Caveat", "Comic Sans MS", "Chalkboard SE", cursive' },
  { id: 'dancing', label: 'Flowing Cursive', family: '"Dancing Script", "Bradley Hand", "Segoe Script", cursive' },
  { id: 'sacramento', label: 'Fine Fountain Pen', family: '"Sacramento", "Snell Roundhand", "Brush Script MT", cursive' },
  { id: 'vibes', label: 'Elegant Calligraphic', family: '"Great Vibes", "Apple Chancery", cursive' },
];

const INK_MAP: Record<InkPreset, { label: string; hex: string }> = {
  royal_blue: { label: 'Royal Blue', hex: '#1d4ed8' },
  ballpoint_navy: { label: 'Navy Ballpoint', hex: '#1e3a8a' },
  black: { label: 'Black Ink', hex: '#1e293b' },
  red: { label: 'Red Pen', hex: '#b91c1c' },
  green: { label: 'Forest Green', hex: '#15803d' },
};

const SAMPLE_TEXT = `Physics Lab Notes — Harmonic Motion & Pendulum Period

1. Objective:
To measure the acceleration due to gravity (g) using a simple pendulum and verify that the time period T depends solely on string length L rather than bob mass.

2. Key Formula:
The oscillation period for small angular amplitudes (< 10 degrees) is:
T = 2 * pi * sqrt(L / g)

3. Observations & Conclusion:
Squaring both sides yields T^2 proportional to L, producing a clean straight-line graph through the origin. Measured g = 9.81 m/s^2 within 1.2% experimental tolerance.`;

const FAQS = [
  {
    q: 'Are custom margins, ruled lines, and date headers included?',
    a: 'Yes. Toggle classic red notebook margins, grid squares, ivory exam pad tone, optional page number, and header date on or off.',
  },
  {
    q: 'What formats can I download?',
    a: 'Export the active page as a high-res PNG, download every paginated sheet in a ZIP archive, or combine all pages into a ready-to-print A4 PDF.',
  },
];

// Deterministic pseudo-random jitter so live renders never flicker
function hashJitter(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

const SHEET_W = 1240;
const SHEET_H = 1754; // A4 @ 150 DPI

export default function TextToHandwritingPage() {
  const [text, setText] = useState<string>(SAMPLE_TEXT);
  const [headerDate, setHeaderDate] = useState<string>('Dec 14, 2026');
  const [fontId, setFontId] = useState<string>('caveat');
  const [ink, setInk] = useState<InkPreset>('ballpoint_navy');
  const [paper, setPaper] = useState<PaperStyle>('ruled');
  const [fontSize, setFontSize] = useState<number>(38);
  const [lineSpacing, setLineSpacing] = useState<number>(58);
  const [humanJitter, setHumanJitter] = useState<boolean>(true);
  const [scanEffect, setScanEffect] = useState<boolean>(false);
  const [showPageNum, setShowPageNum] = useState<boolean>(true);

  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [customFilename, setCustomFilename] = useState<string>('handwritten-notes');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<'image' | 'pdf'>('image');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    };
  }, [previewUrl, pdfBlobUrl]);

  const computePaginatedLines = useCallback(
    (ctx: CanvasRenderingContext2D): string[][] => {
      const marginLeft = paper === 'ruled' ? 165 : 95;
      const marginRight = 90;
      const maxWidth = SHEET_W - marginLeft - marginRight;
      const topY = 160;
      const bottomY = SHEET_H - 110;
      const linesPerPage = Math.max(4, Math.floor((bottomY - topY) / lineSpacing));

      const fontObj = FONT_STYLES.find((f) => f.id === fontId) || FONT_STYLES[0];
      ctx.font = `600 ${fontSize}px ${fontObj.family}`;

      const wrapped: string[] = [];
      const paragraphs = text.split('\n');
      for (const para of paragraphs) {
        if (!para.trim()) {
          wrapped.push('');
          continue;
        }
        const words = para.split(/\s+/);
        let cur = '';
        for (const word of words) {
          const candidate = cur ? `${cur} ${word}` : word;
          if (ctx.measureText(candidate).width <= maxWidth) {
            cur = candidate;
          } else {
            if (cur) wrapped.push(cur);
            // Break overlong single tokens safely
            if (ctx.measureText(word).width > maxWidth) {
              let chunk = '';
              for (const ch of word) {
                if (ctx.measureText(chunk + ch).width <= maxWidth) chunk += ch;
                else {
                  if (chunk) wrapped.push(chunk);
                  chunk = ch;
                }
              }
              cur = chunk;
            } else {
              cur = word;
            }
          }
        }
        if (cur) wrapped.push(cur);
      }

      const pages: string[][] = [];
      for (let i = 0; i < wrapped.length; i += linesPerPage) {
        pages.push(wrapped.slice(i, i + linesPerPage));
      }
      return pages.length > 0 ? pages : [['']];
    },
    [text, paper, lineSpacing, fontId, fontSize]
  );

  const drawSinglePage = useCallback(
    (canvas: HTMLCanvasElement, pageLines: string[], pageIdx: number) => {
      canvas.width = SHEET_W;
      canvas.height = SHEET_H;
      const ctx = canvas.getContext('2d')!;

      // Paper base color
      ctx.fillStyle = paper === 'ivory' ? '#fdf8ec' : '#ffffff';
      ctx.fillRect(0, 0, SHEET_W, SHEET_H);

      // Optional ruled/grid background
      if (paper === 'ruled') {
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
        ctx.lineWidth = 2;
        for (let y = 160; y < SHEET_H - 70; y += lineSpacing) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(SHEET_W, y);
          ctx.stroke();
        }
        // Classic vertical double red margin line
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(132, 0);
        ctx.lineTo(132, SHEET_H);
        ctx.stroke();
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(140, 0);
        ctx.lineTo(140, SHEET_H);
        ctx.stroke();
      } else if (paper === 'grid') {
        const gridStep = 44;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x <= SHEET_W; x += gridStep) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, SHEET_H);
          ctx.stroke();
        }
        for (let y = 0; y <= SHEET_H; y += gridStep) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(SHEET_W, y);
          ctx.stroke();
        }
      }

      const fontObj = FONT_STYLES.find((f) => f.id === fontId) || FONT_STYLES[0];
      const inkHex = INK_MAP[ink].hex;
      ctx.fillStyle = inkHex;
      ctx.font = `600 ${fontSize}px ${fontObj.family}`;
      ctx.textBaseline = 'alphabetic';

      // Optional header date top-right & page number
      if (headerDate.trim() && pageIdx === 0) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.font = `600 ${Math.max(24, fontSize - 8)}px ${fontObj.family}`;
        ctx.textAlign = 'right';
        ctx.fillText(`Date: ${headerDate.trim()}`, SHEET_W - 85, 110);
        ctx.restore();
      }
      if (showPageNum) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.font = `600 ${Math.max(22, fontSize - 10)}px ${fontObj.family}`;
        ctx.textAlign = 'right';
        ctx.fillText(`Pg. ${pageIdx + 1}`, SHEET_W - 85, SHEET_H - 46);
        ctx.restore();
      }

      // Draw handwritten text lines cleanly
      ctx.font = `600 ${fontSize}px ${fontObj.family}`;
      ctx.textAlign = 'left';
      const startX = paper === 'ruled' ? 165 : 95;
      const baseBaselineOffset = 8;

      pageLines.forEach((line, lIdx) => {
        if (!line) return;
        const y = 160 + lIdx * lineSpacing - baseBaselineOffset;
        const jX = humanJitter ? hashJitter(pageIdx * 300 + lIdx * 17) * 5 : 0;
        const jY = humanJitter ? hashJitter(pageIdx * 500 + lIdx * 31) * 3 : 0;
        const rot = humanJitter ? hashJitter(pageIdx * 700 + lIdx * 43) * 0.008 : 0;

        ctx.save();
        ctx.translate(startX + jX, y + jY);
        ctx.rotate(rot);
        ctx.globalAlpha = humanJitter ? 0.88 + hashJitter(lIdx * 9) * 0.1 : 0.94;
        ctx.fillText(line, 0, 0);
        ctx.restore();
      });

      // Subtle camera scan gradient shadow if enabled
      if (scanEffect) {
        const grad = ctx.createLinearGradient(0, 0, SHEET_W, SHEET_H);
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.05)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.0)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.09)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, SHEET_W, SHEET_H);
      }
    },
    [paper, lineSpacing, fontId, fontSize, ink, headerDate, showPageNum, humanJitter, scanEffect]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const pages = computePaginatedLines(ctx);
    setTotalPages(pages.length);
    const safePage = Math.min(currentPage, pages.length - 1);
    if (safePage !== currentPage) setCurrentPage(safePage);
    drawSinglePage(canvas, pages[safePage], safePage);
  }, [computePaginatedLines, drawSinglePage, currentPage]);

  const buildAllPagePngs = async (): Promise<Blob[]> => {
    const measureCanvas = document.createElement('canvas');
    const pages = computePaginatedLines(measureCanvas.getContext('2d')!);
    const blobs: Blob[] = [];
    for (let i = 0; i < pages.length; i++) {
      const c = document.createElement('canvas');
      drawSinglePage(c, pages[i], i);
      const b = await new Promise<Blob>((res, rej) =>
        c.toBlob((blob) => (blob ? res(blob) : rej(new Error('PNG export failed'))), 'image/png')
      );
      blobs.push(b);
    }
    return blobs;
  };

  const handleDownloadPdf = async () => {
    const pngBlobs = await buildAllPagePngs();
    const doc = await PDFDocument.create();
    // Standard A4 in points: 595.28 x 841.89
    for (const blob of pngBlobs) {
      const embedded = await doc.embedPng(await blob.arrayBuffer());
      const pg = doc.addPage([595.28, 841.89]);
      pg.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const bytes = await doc.save();
    const outBuf = new ArrayBuffer(bytes.length);
    new Uint8Array(outBuf).set(bytes);
    const pdfBlob = new Blob([outBuf], { type: 'application/pdf' });
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(customFilename || 'handwritten-notes').trim()}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePreviewPdf = async () => {
    const pngBlobs = await buildAllPagePngs();
    const doc = await PDFDocument.create();
    for (const blob of pngBlobs) {
      const embedded = await doc.embedPng(await blob.arrayBuffer());
      const pg = doc.addPage([595.28, 841.89]);
      pg.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const bytes = await doc.save();
    const outBuf = new ArrayBuffer(bytes.length);
    new Uint8Array(outBuf).set(bytes);
    const pdfBlob = new Blob([outBuf], { type: 'application/pdf' });
    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    const u = URL.createObjectURL(pdfBlob);
    setPdfBlobUrl(u);
    setPreviewUrl(u);
    setPreviewType('pdf');
    setPreviewOpen(true);
  };

  const handleDownloadPngOrZip = async () => {
    const pngBlobs = await buildAllPagePngs();
    const base = (customFilename || 'handwritten-page').trim();
    if (pngBlobs.length === 1) {
      const u = URL.createObjectURL(pngBlobs[0]);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${base}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return;
    }
    const entries = await Promise.all(
      pngBlobs.map(async (b, idx) => ({
        filename: `${base}-page-${String(idx + 1).padStart(2, '0')}.png`,
        data: new Uint8Array(await b.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const u = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${base}-pages.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Text to Handwriting & Notebook PDF" slug="text-to-handwriting" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <PenTool className="w-3.5 h-3.5" />
          <span>Ruled Notebook • Multi-Page A4 PDF • Natural Pen Jitter</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Text to Handwriting &amp; Notebook PDF
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Turn typed assignments, essays, and study notes into realistic handwritten A4 pages in blue or black ink and export PDF or PNGs privately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4 h-fit">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">Your Typed Notes / Text</label>
              <button
                type="button"
                onClick={() => setText('')}
                className="text-[11px] font-bold text-slate-400 hover:text-rose-600"
              >
                Clear Text
              </button>
            </div>
            <textarea
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type your notes, letter, or assignment here..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Handwriting Style</label>
              <select
                value={fontId}
                onChange={(e) => setFontId(e.target.value)}
                aria-label="Handwriting font style"
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {FONT_STYLES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Paper Template</label>
              <select
                value={paper}
                onChange={(e) => setPaper(e.target.value as PaperStyle)}
                aria-label="Paper style"
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value="ruled">Ruled Notebook (Red Margin)</option>
                <option value="grid">Graph / Grid Paper</option>
                <option value="ivory">Ivory Exam Pad</option>
                <option value="plain">Plain White A4</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Pen Ink Color</label>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(INK_MAP) as [InkPreset, { label: string; hex: string }][]).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setInk(k)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                    ink === k
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: v.hex }} />
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-600">
                <span>Font Size</span>
                <span>{fontSize}px</span>
              </div>
              <input
                type="range"
                min={24}
                max={58}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-bold text-slate-600">
                <span>Line Gap</span>
                <span>{lineSpacing}px</span>
              </div>
              <input
                type="range"
                min={38}
                max={82}
                value={lineSpacing}
                onChange={(e) => setLineSpacing(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Top-Right Date</label>
              <input
                type="text"
                value={headerDate}
                onChange={(e) => setHeaderDate(e.target.value)}
                placeholder="Optional date"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
              />
            </div>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanJitter}
                  onChange={(e) => setHumanJitter(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 rounded"
                />
                <span>Natural Human Variation</span>
              </label>
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scanEffect}
                  onChange={(e) => setScanEffect(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 rounded"
                />
                <span>Subtle Scanned Shadow</span>
              </label>
              <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPageNum}
                  onChange={(e) => setShowPageNum(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 rounded"
                />
                <span>Handwritten Page Numbers</span>
              </label>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <FilenameInput
              value={customFilename}
              onChange={setCustomFilename}
              extension="pdf"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handlePreviewPdf}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview PDF</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Download A4 PDF ({totalPages}p)</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadPngOrZip}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              {totalPages > 1 ? <Archive className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{totalPages > 1 ? `Download All ${totalPages} PNGs (ZIP)` : 'Download Sheet as PNG'}</span>
            </button>
          </div>
        </div>

        {/* Right Live Sheet Stage */}
        <div className="lg:col-span-7 bg-slate-100 rounded-2xl border border-slate-200 p-4 flex flex-col items-center space-y-3">
          <div className="w-full flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Live A4 Notebook Preview</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                aria-label="Previous handwritten page"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-700 px-2">
                Page {currentPage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages - 1}
                onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                aria-label="Next handwritten page"
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            className="w-full max-w-[540px] rounded-xl shadow-lg border border-slate-200 bg-white"
          />

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Rendered locally in your browser • Zero uploads • No watermarks</span>
          </div>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Handwritten Notebook PDF Preview"
        mediaType={previewType}
        previewUrl={previewUrl}
        filename={customFilename}
        extension="pdf"
        details={`${totalPages} A4 handwritten page${totalPages === 1 ? '' : 's'}`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownloadPdf}
      />
    </div>
  );
}
