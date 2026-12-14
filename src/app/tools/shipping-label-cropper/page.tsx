'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Tag,
  Upload,
  Download,
  Eye,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Printer,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { ensurePdfJs } from '@/lib/pdfjsLoader';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

type PlatformId = 'flipkart' | 'meesho' | 'amazon' | 'shopify_custom';
type OutputPaperMode = 'thermal_4x6' | 'tight_crop' | 'a4_grid_4up';

interface CropBoxPct {
  left: number;
  top: number;
  width: number;
  height: number;
}

const PLATFORM_PRESETS: Record<
  PlatformId,
  { name: string; subtitle: string; crop: CropBoxPct; badge: string }
> = {
  flipkart: {
    name: 'Flipkart Seller',
    subtitle: 'Top 4×6 shipping sticker (excludes bottom tax invoice)',
    crop: { left: 26, top: 3, width: 48, height: 47 },
    badge: 'Standard A4 Flipkart PDF',
  },
  meesho: {
    name: 'Meesho Supplier',
    subtitle: 'Upper label block (cuts bottom fold invoice cleanly)',
    crop: { left: 4, top: 3, width: 92, height: 45 },
    badge: 'Meesho Label PDF',
  },
  amazon: {
    name: 'Amazon / Easy Ship',
    subtitle: 'Single-label 4×6 top-half cutout from A4 print',
    crop: { left: 5, top: 3, width: 90, height: 48 },
    badge: 'Amazon Seller Central',
  },
  shopify_custom: {
    name: 'Shopify / Custom Crop',
    subtitle: 'Full manual Left / Top / Width / Height % crop',
    crop: { left: 4, top: 4, width: 92, height: 50 },
    badge: 'Any Courier / PDF',
  },
};

const FAQS = [
  {
    q: 'Are barcodes and QR codes still crisp for scanners after cropping?',
    a: 'Yes. Cropping uses vector PDF coordinates and embedded PDF XObjects via pdf-lib—your barcodes and AWB text stay sharp at full original resolution.',
  },
  {
    q: 'What if my courier layout shifts slightly from the preset?',
    a: 'Every preset lets you fine-tune Left, Top, Width, and Height sliders while watching the indigo crop box update live over your actual page 1 preview.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function ShippingLabelCropperPage() {
  const [file, setFile] = useState<File | null>(null);
  const [platform, setPlatform] = useState<PlatformId>('flipkart');
  const [crop, setCrop] = useState<CropBoxPct>(PLATFORM_PRESETS.flipkart.crop);
  const [paperMode, setPaperMode] = useState<OutputPaperMode>('thermal_4x6');
  const [skipBlankPages, setSkipBlankPages] = useState<boolean>(false);
  const [sampleThumb, setSampleThumb] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [isLoadingThumb, setIsLoadingThumb] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [outputPages, setOutputPages] = useState<number>(0);
  const [customFilename, setCustomFilename] = useState<string>('flipkart-cropped-labels');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const handlePlatformSelect = (id: PlatformId) => {
    setPlatform(id);
    setCrop({ ...PLATFORM_PRESETS[id].crop });
    const stem = file ? file.name.replace(/\.pdf$/i, '') : 'labels';
    setCustomFilename(`${id}-${stem}-cropped`);
  };

  const handleFile = async (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a valid seller shipping label PDF.');
      return;
    }
    setError('');
    setFile(f);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    const stem = f.name.replace(/\.pdf$/i, '') || 'labels';
    setCustomFilename(`${platform}-${stem}-cropped`);
    setIsLoadingThumb(true);

    try {
      const pdfjs = await ensurePdfJs();
      const buf = await f.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: buf }).promise;
      setPageCount(doc.numPages);
      const p1 = await doc.getPage(1);
      const vp = p1.getViewport({ scale: 1.2 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await p1.render({ canvasContext: ctx, viewport: vp }).promise;
      setSampleThumb(canvas.toDataURL('image/jpeg', 0.88));
    } catch (_) {
      setError('Unable to preview PDF. Please verify it is not password-encrypted.');
    } finally {
      setIsLoadingThumb(false);
    }
  };

  const handleCropAll = async () => {
    if (!file) return;
    setError('');
    setIsProcessing(true);

    try {
      const buf = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(buf);
      const totalPages = srcDoc.getPageCount();
      const outDoc = await PDFDocument.create();

      const srcIndices: number[] = [];
      for (let i = 0; i < totalPages; i++) {
        // Optional odd-page filter if courier alternates label + separate invoice page
        if (skipBlankPages && i % 2 === 1 && totalPages > 1) continue;
        srcIndices.push(i);
      }

      if (paperMode === 'tight_crop') {
        const copied = await outDoc.copyPages(srcDoc, srcIndices);
        copied.forEach((pg) => {
          const { x, y, width, height } = pg.getCropBox();
          const cropX = x + (width * crop.left) / 100;
          const cropW = Math.max(36, (width * crop.width) / 100);
          const topPt = (height * crop.top) / 100;
          const cropH = Math.max(36, (height * crop.height) / 100);
          // PDF origin is bottom-left
          const cropY = y + height - topPt - cropH;
          pg.setCropBox(cropX, cropY, cropW, cropH);
          pg.setMediaBox(cropX, cropY, cropW, cropH);
          outDoc.addPage(pg);
        });
      } else if (paperMode === 'thermal_4x6') {
        // 4 x 6 inches = 288 x 432 points
        const W4 = 288;
        const H6 = 432;
        const margin = 8;
        for (const idx of srcIndices) {
          const srcPg = srcDoc.getPage(idx);
          const { x, y, width, height } = srcPg.getCropBox();
          const leftPt = x + (width * crop.left) / 100;
          const boxW = Math.max(36, (width * crop.width) / 100);
          const topPt = (height * crop.top) / 100;
          const boxH = Math.max(36, (height * crop.height) / 100);
          const bottomPt = y + height - topPt - boxH;

          const embedded = await outDoc.embedPage(srcPg, {
            left: leftPt,
            bottom: bottomPt,
            right: leftPt + boxW,
            top: bottomPt + boxH,
          });
          const outPg = outDoc.addPage([W4, H6]);
          const scale = Math.min((W4 - margin * 2) / boxW, (H6 - margin * 2) / boxH);
          const drawW = boxW * scale;
          const drawH = boxH * scale;
          outPg.drawPage(embedded, {
            x: (W4 - drawW) / 2,
            y: (H6 - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      } else {
        // 4 labels per A4 page (2x2 grid: 595 x 842 pt)
        const A4W = 595;
        const A4H = 842;
        const pad = 18;
        const gap = 14;
        const cellW = (A4W - pad * 2 - gap) / 2;
        const cellH = (A4H - pad * 2 - gap) / 2;

        let curSheet: ReturnType<typeof outDoc.addPage> | null = null;
        for (let k = 0; k < srcIndices.length; k++) {
          const slot = k % 4;
          if (slot === 0) {
            curSheet = outDoc.addPage([A4W, A4H]);
          }
          const srcPg = srcDoc.getPage(srcIndices[k]);
          const { x, y, width, height } = srcPg.getCropBox();
          const leftPt = x + (width * crop.left) / 100;
          const boxW = Math.max(36, (width * crop.width) / 100);
          const topPt = (height * crop.top) / 100;
          const boxH = Math.max(36, (height * crop.height) / 100);
          const bottomPt = y + height - topPt - boxH;

          const embedded = await outDoc.embedPage(srcPg, {
            left: leftPt,
            bottom: bottomPt,
            right: leftPt + boxW,
            top: bottomPt + boxH,
          });
          const col = slot % 2;
          const row = Math.floor(slot / 2); // 0 top, 1 bottom
          const cellX = pad + col * (cellW + gap);
          const cellY = A4H - pad - (row + 1) * cellH - row * gap;

          const scale = Math.min(cellW / boxW, cellH / boxH);
          const drawW = boxW * scale;
          const drawH = boxH * scale;
          curSheet!.drawPage(embedded, {
            x: cellX + (cellW - drawW) / 2,
            y: cellY + (cellH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }

      const bytes = await outDoc.save();
      const outBuf = new ArrayBuffer(bytes.length);
      new Uint8Array(outBuf).set(bytes);
      const blob = new Blob([outBuf], { type: 'application/pdf' });
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(blob));
      setOutputBytes(blob.size);
      setOutputPages(outDoc.getPageCount());
    } catch (_) {
      setError('Failed to crop PDF labels. Please verify your crop box bounds.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `${(customFilename || 'cropped-labels').trim()}.pdf`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Shipping Label Cropper (Flipkart / Meesho / Amazon)" slug="shipping-label-cropper" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-3">
          <Tag className="w-3.5 h-3.5" />
          <span>Flipkart • Meesho • Amazon • 4×6 Thermal &amp; 4-in-1 A4 Sheet</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          E-Commerce Shipping Label Cropper
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Crop bulk seller PDFs cleanly into 4×6 thermal stickers or 4-labels-per-A4 pages inside your browser—zero barcode blur and zero uploads.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* Upload Zone */}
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
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-2.5">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {file
              ? `${file.name} (${pageCount} page${pageCount === 1 ? '' : 's'} • ${formatBytes(file.size)})`
              : 'Drop bulk shipping label PDF here, or tap to browse'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Supports 1 to 200+ labels locally • Keeps QR &amp; AWB barcodes crisp
          </p>
        </div>

        {/* Platform Presets */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">1. Select Seller Platform Preset</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(Object.entries(PLATFORM_PRESETS) as [PlatformId, (typeof PLATFORM_PRESETS)[PlatformId]][]).map(
              ([id, cfg]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handlePlatformSelect(id)}
                  className={`text-left p-3 rounded-2xl border transition-all ${
                    platform === id
                      ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-200'
                      : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">{cfg.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">{cfg.subtitle}</p>
                </button>
              )
            )}
          </div>
        </div>

        {/* Preview + Fine Tune Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Visual Page 1 Crop Guide */}
          <div className="bg-slate-100 rounded-2xl border border-slate-200 p-4 flex flex-col items-center justify-center min-h-[300px]">
            {isLoadingThumb ? (
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rendering Page 1 preview...</span>
              </div>
            ) : sampleThumb ? (
              <div className="relative inline-block max-w-full shadow-md rounded-lg overflow-hidden bg-white">
                <img src={sampleThumb} alt="Label page 1" className="max-h-[420px] w-auto block" />
                <div
                  className="absolute border-2 border-indigo-600 bg-indigo-500/20 pointer-events-none"
                  style={{
                    left: `${crop.left}%`,
                    top: `${crop.top}%`,
                    width: `${crop.width}%`,
                    height: `${crop.height}%`,
                  }}
                >
                  <span className="inline-block bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-br">
                    Label Crop Area
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center max-w-xs space-y-1.5">
                <Printer className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-600">Upload a seller label PDF to preview crop lines</p>
                <p className="text-[11px] text-slate-500">
                  Preset crop box updates live over your actual page 1 before exporting.
                </p>
              </div>
            )}
          </div>

          {/* Crop Sliders & Printer Output */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              2. Fine-Tune Crop Box &amp; Output Size
            </h2>

            <div className="grid grid-cols-2 gap-3">
              {(['left', 'top', 'width', 'height'] as const).map((field) => (
                <div key={field}>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span className="capitalize">{field}</span>
                    <span>{crop[field]}%</span>
                  </div>
                  <input
                    type="range"
                    min={field === 'width' || field === 'height' ? 10 : 0}
                    max={field === 'width' || field === 'height' ? 100 : 80}
                    value={crop[field]}
                    onChange={(e) =>
                      setCrop((prev) => ({
                        ...prev,
                        [field]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Printer Output Format
              </label>
              <div className="space-y-2">
                {[
                  {
                    id: 'thermal_4x6',
                    label: '4×6 Inch Thermal Sticker PDF (1 Label / Page)',
                    hint: 'Fits Zebra, TSC, Rollo, Dymo & TVS thermal label printers',
                  },
                  {
                    id: 'a4_grid_4up',
                    label: '4 Labels per A4 Page (2×2 Sticker Grid)',
                    hint: 'Cuts A4 paper waste by 75% on regular laser/inkjet printers',
                  },
                  {
                    id: 'tight_crop',
                    label: 'Exact Tight Crop (Native Vector Size)',
                    hint: 'Keeps exact cropped label dimensions without scaling',
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer ${
                      paperMode === opt.id
                        ? 'bg-white border-indigo-500 ring-1 ring-indigo-200'
                        : 'bg-white/70 border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paperMode"
                      checked={paperMode === opt.id}
                      onChange={() => setPaperMode(opt.id as OutputPaperMode)}
                      className="mt-0.5 text-indigo-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-800">{opt.label}</p>
                      <p className="text-[11px] text-slate-500">{opt.hint}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={skipBlankPages}
                onChange={(e) => setSkipBlankPages(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span>Keep odd pages only (if even pages are standalone tax invoices)</span>
            </label>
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
            <span>Customer addresses &amp; order manifests never leave your PC</span>
          </div>
          <button
            type="button"
            onClick={handleCropAll}
            disabled={!file || isProcessing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Cropping Labels...</span>
              </>
            ) : (
              <>
                <Tag className="w-4 h-4" />
                <span>Crop All {pageCount > 0 ? `${pageCount} ` : ''}Labels</span>
              </>
            )}
          </button>
        </div>

        {outputUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Cropped Print PDF Ready ({outputPages} print page{outputPages === 1 ? '' : 's'} • {formatBytes(outputBytes)})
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
                  <span>Preview PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Labels PDF</span>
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
        title="Cropped Shipping Labels Preview"
        mediaType="pdf"
        previewUrl={outputUrl}
        filename={customFilename}
        extension="pdf"
        details={`${outputPages} print pages • ${formatBytes(outputBytes)}`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
