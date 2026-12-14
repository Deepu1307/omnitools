'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Scissors,
  Upload,
  Download,
  Eye,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Trash2,
  RotateCcw,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Crop,
  AlertCircle,
} from 'lucide-react';
import { PDFDocument, degrees } from 'pdf-lib';
import { ensurePdfJs } from '@/lib/pdfjsLoader';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

interface CropInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface PageItem {
  id: string;
  origIndex: number; // 0-based
  thumbUrl: string;
  rotationDelta: number; // 0, 90, 180, 270
  deleted: boolean;
  crop: CropInsets; // percentage 0..45
}

const DEFAULT_CROP: CropInsets = { top: 0, right: 0, bottom: 0, left: 0 };

const FAQS = [
  {
    q: 'How is Crop PDF different from taking screenshots?',
    a: 'Vector CropBox adjusts the visible boundary directly inside the PDF file—keeping selectable text, hyperlinks, and print quality completely untouched.',
  },
  {
    q: 'Are large documents safe to edit here?',
    a: 'Yes. Rendering thumbnails and saving the final PDF stay inside your browser memory without uploading documents to external servers.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function OrganizeCropPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoadingThumbnails, setIsLoadingThumbnails] = useState(false);
  const [isBuilding, setIsBuilding] = useState(false);
  const [error, setError] = useState('');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState(0);
  const [customFilename, setCustomFilename] = useState('organized-document');
  const [previewOpen, setPreviewOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const loadPdfPages = async (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid PDF document.');
      return;
    }
    setError('');
    setFile(f);
    setPages([]);
    setSelectedId(null);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    setCustomFilename(`organized-${f.name.replace(/\.pdf$/i, '') || 'document'}`);
    setIsLoadingThumbnails(true);

    try {
      const pdfjs = await ensurePdfJs();
      const buf = await f.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      const total = pdf.numPages;
      const loaded: PageItem[] = [];

      for (let i = 1; i <= total; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 0.7 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        loaded.push({
          id: `pg-${i}-${Date.now()}`,
          origIndex: i - 1,
          thumbUrl: canvas.toDataURL('image/jpeg', 0.82),
          rotationDelta: 0,
          deleted: false,
          crop: { ...DEFAULT_CROP },
        });
      }

      setPages(loaded);
      if (loaded.length > 0) setSelectedId(loaded[0].id);
    } catch (_) {
      setError('Unable to load this PDF. If it is password-locked, unlock it first with Unlock PDF.');
    } finally {
      setIsLoadingThumbnails(false);
    }
  };

  const selectedPage = pages.find((p) => p.id === selectedId) || null;

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const rotatePage = (id: string) => {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, rotationDelta: (p.rotationDelta + 90) % 360 } : p
      )
    );
  };

  const toggleDelete = (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, deleted: !p.deleted } : p))
    );
  };

  const updateSelectedCrop = (field: keyof CropInsets, val: number) => {
    if (!selectedPage) return;
    const clamped = Math.max(0, Math.min(45, val));
    setPages((prev) =>
      prev.map((p) =>
        p.id === selectedPage.id ? { ...p, crop: { ...p.crop, [field]: clamped } } : p
      )
    );
  };

  const applyCropToAll = () => {
    if (!selectedPage) return;
    const snapshot = { ...selectedPage.crop };
    setPages((prev) => prev.map((p) => ({ ...p, crop: { ...snapshot } })));
  };

  const activePages = pages.filter((p) => !p.deleted);

  const handleExportPdf = async () => {
    if (!file || activePages.length === 0) return;
    setError('');
    setIsBuilding(true);

    try {
      const buf = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(buf);
      const outDoc = await PDFDocument.create();

      const copiedPages = await outDoc.copyPages(
        srcDoc,
        activePages.map((p) => p.origIndex)
      );

      copiedPages.forEach((pdfPage, idx) => {
        const meta = activePages[idx];
        if (meta.rotationDelta !== 0) {
          const curAngle = pdfPage.getRotation().angle;
          pdfPage.setRotation(degrees((curAngle + meta.rotationDelta) % 360));
        }

        const { top, right, bottom, left } = meta.crop;
        if (top > 0 || right > 0 || bottom > 0 || left > 0) {
          const { x, y, width, height } = pdfPage.getCropBox();
          const leftPt = (width * left) / 100;
          const rightPt = (width * right) / 100;
          const topPt = (height * top) / 100;
          const bottomPt = (height * bottom) / 100;
          const newW = Math.max(24, width - leftPt - rightPt);
          const newH = Math.max(24, height - topPt - bottomPt);
          const newX = x + leftPt;
          const newY = y + bottomPt;
          pdfPage.setCropBox(newX, newY, newW, newH);
          pdfPage.setMediaBox(newX, newY, newW, newH);
        }

        outDoc.addPage(pdfPage);
      });

      const outBytes = await outDoc.save();
      const outBuf = new ArrayBuffer(outBytes.length);
      new Uint8Array(outBuf).set(outBytes);
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(blob));
      setOutputBytes(blob.size);
    } catch (_) {
      setError('Failed to build updated PDF. Please check your selected pages.');
    } finally {
      setIsBuilding(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `${(customFilename || 'organized-document').trim()}.pdf`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Organize, Delete & Crop PDF Pages" slug="organize-crop-pdf" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-3">
          <Scissors className="w-3.5 h-3.5" />
          <span>Visual Reorder • Delete • Rotate • Vector Crop Margins</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Organize, Delete &amp; Crop PDF Pages
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Rearrange page order, remove blank pages, rotate scans, and trim borders cleanly inside your browser without rasterizing text.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            loadPdfPages(e.dataTransfer.files?.[0]);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-5 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => loadPdfPages(e.target.files?.[0])}
          />
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2.5">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {file
              ? `${file.name} (${pages.length} page${pages.length === 1 ? '' : 's'})`
              : 'Drop a PDF file here, or click to upload'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Thumbnails stay local in your browser • Zero file uploads
          </p>
        </div>

        {isLoadingThumbnails && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs font-bold text-indigo-600">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Rendering PDF page thumbnails...</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {pages.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Page Grid (2 cols on lg) */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  Pages ({activePages.length} kept of {pages.length}) — click any page to crop
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPages((prev) => prev.map((p) => ({ ...p, deleted: false, rotationDelta: 0, crop: { ...DEFAULT_CROP } })))
                  }
                  className="text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  Reset All Edits
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto p-1">
                {pages.map((pg, idx) => {
                  const isSelected = pg.id === selectedId;
                  const hasCrop =
                    pg.crop.top > 0 || pg.crop.right > 0 || pg.crop.bottom > 0 || pg.crop.left > 0;
                  return (
                    <div
                      key={pg.id}
                      onClick={() => setSelectedId(pg.id)}
                      className={`rounded-2xl border p-2.5 cursor-pointer transition-all flex flex-col gap-2 ${
                        pg.deleted
                          ? 'bg-rose-50/40 border-rose-200 opacity-60'
                          : isSelected
                          ? 'bg-indigo-50/50 border-indigo-500 ring-2 ring-indigo-200'
                          : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="relative aspect-[3/4] bg-white rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center">
                        <img
                          src={pg.thumbUrl}
                          alt={`Page ${pg.origIndex + 1}`}
                          style={{ transform: `rotate(${pg.rotationDelta}deg)` }}
                          className="max-w-full max-h-full object-contain transition-transform"
                        />
                        {hasCrop && !pg.deleted && (
                          <div
                            className="absolute border-2 border-indigo-600 bg-indigo-500/10 pointer-events-none"
                            style={{
                              top: `${pg.crop.top}%`,
                              right: `${pg.crop.right}%`,
                              bottom: `${pg.crop.bottom}%`,
                              left: `${pg.crop.left}%`,
                            }}
                          />
                        )}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold">
                          #{idx + 1} (orig {pg.origIndex + 1})
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              movePage(idx, -1);
                            }}
                            disabled={idx === 0}
                            aria-label="Move page left"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-100"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              movePage(idx, 1);
                            }}
                            disabled={idx === pages.length - 1}
                            aria-label="Move page right"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-40 hover:bg-slate-100"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              rotatePage(pg.id);
                            }}
                            aria-label="Rotate page 90 degrees"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleDelete(pg.id);
                          }}
                          aria-label={pg.deleted ? 'Restore page' : 'Delete page'}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            pg.deleted
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-200 text-rose-600 hover:bg-rose-50'
                          }`}
                        >
                          {pg.deleted ? <RotateCcw className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Vector Margin Cropper Sidebar */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4 h-fit">
              <div className="flex items-center gap-2">
                <Crop className="w-4 h-4 text-indigo-600" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Margin Cropper {selectedPage ? `(Orig Pg ${selectedPage.origIndex + 1})` : ''}
                </h2>
              </div>

              {selectedPage ? (
                <>
                  <div className="relative aspect-[3/4] max-h-56 mx-auto bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
                    <img
                      src={selectedPage.thumbUrl}
                      alt="Selected page preview"
                      style={{ transform: `rotate(${selectedPage.rotationDelta}deg)` }}
                      className="max-w-full max-h-full object-contain"
                    />
                    <div
                      className="absolute border-2 border-indigo-600 bg-indigo-500/15 pointer-events-none"
                      style={{
                        top: `${selectedPage.crop.top}%`,
                        right: `${selectedPage.crop.right}%`,
                        bottom: `${selectedPage.crop.bottom}%`,
                        left: `${selectedPage.crop.left}%`,
                      }}
                    />
                  </div>

                  <div className="space-y-2.5">
                    {(['top', 'right', 'bottom', 'left'] as const).map((edge) => (
                      <div key={edge}>
                        <div className="flex justify-between text-[11px] font-bold text-slate-600">
                          <span className="capitalize">{edge} Trim</span>
                          <span>{selectedPage.crop[edge]}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={45}
                          value={selectedPage.crop[edge]}
                          onChange={(e) => updateSelectedCrop(edge, Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={applyCropToAll}
                    className="w-full py-2 px-3 rounded-xl border border-indigo-300 bg-white hover:bg-indigo-50 text-xs font-bold text-indigo-700 transition-colors"
                  >
                    Apply Crop Margins to All Pages
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-500">Select a page thumbnail to adjust trim margins.</p>
              )}
            </div>
          </div>
        )}

        {/* Export Footer */}
        {pages.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Exporting {activePages.length} active page{activePages.length === 1 ? '' : 's'}</span>
            </div>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={activePages.length === 0 || isBuilding}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
            >
              {isBuilding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Building PDF...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Updated PDF</span>
                </>
              )}
            </button>
          </div>
        )}

        {outputUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                PDF Ready ({activePages.length} pages • {formatBytes(outputBytes)})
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
        title="Organized & Cropped PDF Preview"
        mediaType="pdf"
        previewUrl={outputUrl}
        filename={customFilename}
        extension="pdf"
        details={`${activePages.length} pages • ${formatBytes(outputBytes)}`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
