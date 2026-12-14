'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import ToolFaqSection from '@/components/ToolFaqSection';
import AdBanner from '@/components/AdBanner';
import {
  compressCanvasToTarget,
  formatFileBytes,
} from '@/lib/imageCompression';
import {
  Upload,
  Download,
  UserCheck,
  ShieldCheck,
  Eye,
  RotateCw,
  RotateCcw,
  FlipHorizontal2,
  Sliders,
  Sparkles,
  Printer,
} from 'lucide-react';

interface PhotoPreset {
  id: string;
  label: string;
  wMm: number;
  hMm: number;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'india', label: 'India Passport / PAN (3.5×4.5 cm)', wMm: 35, hMm: 45 },
  { id: 'us', label: 'US / OCI Visa (2×2 in)', wMm: 50.8, hMm: 50.8 },
  { id: 'stamp', label: 'Stamp / Exam Form (2.5×3.5 cm)', wMm: 25, hMm: 35 },
  { id: 'uk', label: 'UK / Schengen (3.5×4.5 cm)', wMm: 35, hMm: 45 },
  { id: 'custom', label: 'Custom Size (mm / px)', wMm: 35, hMm: 45 },
];

const SHEET_PAPERS: Record<string, { label: string; wMm: number; hMm: number }> = {
  '4x6': { label: '4×6 inch (4R Landscape)', wMm: 152.4, hMm: 101.6 },
  '5x7': { label: '5×7 inch Landscape', wMm: 177.8, hMm: 127 },
  a4: { label: 'A4 (210×297 mm)', wMm: 210, hMm: 297 },
  a5: { label: 'A5 (148×210 mm)', wMm: 148, hMm: 210 },
  letter: { label: 'US Letter (8.5×11 in)', wMm: 215.9, hMm: 279.4 },
};

const FAQS = [
  {
    q: 'What are the standard dimensions for an Indian Passport or PAN card photo?',
    a: 'Indian Passport & PAN cards use 35 × 45 mm (3.5 × 4.5 cm), which equals 413 × 531 px at 300 DPI or 827 × 1063 px at 600 DPI.',
  },
  {
    q: 'Can I customize photo dimensions, DPI, and print sheet paper size?',
    a: 'Yes. Select Custom Size to type any width/height in millimeters or pixels, pick 150 / 300 / 600 DPI, choose 4×6, 5×7, A4, A5, or Letter paper, and auto-fill or customize copy counts.',
  },
  {
    q: 'Can I preview the complete print sheet and rename the file before downloading?',
    a: 'Yes. Click Preview Sheet or Preview Single to inspect framing, borders, and enhancement clarity at high zoom and customize your download filename before saving.',
  },
  {
    q: 'Are personal portraits uploaded anywhere?',
    a: 'Zero uploads. Cropping, brightness/contrast enhancement, and sheet generation run 100% locally inside your browser.',
  },
];

function buildSamplePortraitUrl(): string {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 750;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(0, 0, 600, 750);
  // Subtle studio vignette
  const g = ctx.createRadialGradient(300, 290, 40, 300, 320, 400);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#dbeafe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 600, 750);
  // Subject
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(300, 260, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(300, 285, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(120, 405, 360, 345, 56);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(255, 405);
  ctx.lineTo(345, 405);
  ctx.lineTo(300, 495);
  ctx.closePath();
  ctx.fill();
  return c.toDataURL('image/png');
}

export default function PassportPhotoMakerPage() {
  const [presetId, setPresetId] = useState<string>('india');
  const [dpi, setDpi] = useState<150 | 300 | 600>(300);
  const [customUnit, setCustomUnit] = useState<'mm' | 'px'>('mm');
  const [customW, setCustomW] = useState<number>(35);
  const [customH, setCustomH] = useState<number>(45);

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.05);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [rotate90, setRotate90] = useState<number>(0);
  const [fineTilt, setFineTilt] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);

  // Enhancements
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturate, setSaturate] = useState<number>(100);
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [showHeadGuide, setShowHeadGuide] = useState<boolean>(true);
  const [stampEnabled, setStampEnabled] = useState<boolean>(false);
  const [stampName, setStampName] = useState<string>('');
  const [stampDate, setStampDate] = useState<string>(new Date().toISOString().slice(0, 10));

  // Sheet & Export
  const [sheetPaper, setSheetPaper] = useState<string>('4x6');
  const [copiesCount, setCopiesCount] = useState<number>(8);
  const [gapPx, setGapPx] = useState<number>(28);
  const [showCutBorder, setShowCutBorder] = useState<boolean>(true);
  const [exportExt, setExportExt] = useState<'png' | 'jpg'>('png');
  const [singleTargetKb, setSingleTargetKb] = useState<number>(0);
  const [customSingleKb, setCustomSingleKb] = useState<number>(50);
  const [lastSingleBytes, setLastSingleBytes] = useState<number | null>(null);
  const [filenameBase, setFilenameBase] = useState<string>('passport-photo-sheet');

  // Preview Modal
  const [previewState, setPreviewState] = useState<{
    open: boolean;
    mode: 'sheet' | 'single';
    url: string | null;
    dims: string;
    ext?: 'png' | 'jpg';
  }>({ open: false, mode: 'sheet', url: null, dims: '' });

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const targetDims = useMemo(() => {
    const mmToPx = (mm: number) => Math.max(40, Math.round((mm / 25.4) * dpi));
    if (presetId === 'custom') {
      if (customUnit === 'px') {
        return { wPx: Math.max(50, Math.round(customW)), hPx: Math.max(50, Math.round(customH)), label: `${customW}×${customH} px` };
      }
      const wPx = mmToPx(customW);
      const hPx = mmToPx(customH);
      return { wPx, hPx, label: `${customW}×${customH} mm @ ${dpi} DPI` };
    }
    const p = PHOTO_PRESETS.find((x) => x.id === presetId) || PHOTO_PRESETS[0];
    return { wPx: mmToPx(p.wMm), hPx: mmToPx(p.hMm), label: `${p.wMm}×${p.hMm} mm @ ${dpi} DPI` };
  }, [presetId, dpi, customUnit, customW, customH]);

  const sheetDims = useMemo(() => {
    const paper = SHEET_PAPERS[sheetPaper] || SHEET_PAPERS['4x6'];
    const w = Math.round((paper.wMm / 25.4) * dpi);
    const h = Math.round((paper.hMm / 25.4) * dpi);
    const scaledGap = Math.round((gapPx * dpi) / 300);
    const margin = Math.round((36 * dpi) / 300);
    const cols = Math.max(1, Math.floor((w - margin * 2 + scaledGap) / (targetDims.wPx + scaledGap)));
    const rows = Math.max(1, Math.floor((h - margin * 2 + scaledGap) / (targetDims.hPx + scaledGap)));
    const maxCopies = Math.max(1, cols * rows);
    return { w, h, scaledGap, margin, cols, rows, maxCopies, label: paper.label };
  }, [sheetPaper, dpi, gapPx, targetDims.wPx, targetDims.hPx]);

  useEffect(() => {
    setCopiesCount((prev) => Math.min(Math.max(1, prev), sheetDims.maxCopies));
  }, [sheetDims.maxCopies]);

  const loadSrc = (src: string, cleanTitle = 'passport-photo') => {
    const img = new window.Image();
    img.onload = () => {
      setLoadedImg(img);
      setZoom(1.05);
      setOffsetX(0);
      setOffsetY(0);
      setRotate90(0);
      setFineTilt(0);
      setFlipH(false);
      setFilenameBase(`${cleanTitle}-sheet`);
    };
    img.src = src;
  };

  const handleUpload = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const clean = file.name.replace(/\.[^.]+$/, '') || 'passport-photo';
    const reader = new FileReader();
    reader.onload = () => loadSrc(String(reader.result), clean);
    reader.readAsDataURL(file);
  };

  const renderCropped = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, withGuide = false) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      if (loadedImg) {
        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
        const totalDeg = rotate90 + fineTilt;
        const rad = (totalDeg * Math.PI) / 180;
        const isQuarterTurn = Math.abs(rotate90 % 180) === 90;
        const effW = isQuarterTurn ? loadedImg.height : loadedImg.width;
        const effH = isQuarterTurn ? loadedImg.width : loadedImg.height;
        const baseScale = Math.max(w / effW, h / effH);
        const drawW = loadedImg.width * baseScale * zoom;
        const drawH = loadedImg.height * baseScale * zoom;

        ctx.translate(w / 2 + (offsetX / 100) * (w * 0.6), h / 2 + (offsetY / 100) * (h * 0.6));
        ctx.rotate(rad);
        if (flipH) ctx.scale(-1, 1);
        ctx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }

      if (withGuide && loadedImg) {
        ctx.save();
        ctx.strokeStyle = 'rgba(79, 70, 229, 0.45)';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = Math.max(1.5, w / 220);
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.43, w * 0.28, h * 0.31, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Eye line
        ctx.beginPath();
        ctx.moveTo(w * 0.12, h * 0.43);
        ctx.lineTo(w * 0.88, h * 0.43);
        ctx.stroke();
        ctx.restore();
      }

      if (stampEnabled && (stampName.trim() || stampDate.trim())) {
        const barH = Math.max(24, Math.round(h * 0.145));
        const barY = h - barH;
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, barY, w, barH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1, h / 320);
        ctx.beginPath();
        ctx.moveTo(0, barY);
        ctx.lineTo(w, barY);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const hasBoth = Boolean(stampName.trim() && stampDate.trim());
        const fontSizeMain = Math.max(9, Math.round(barH * (hasBoth ? 0.35 : 0.46)));
        const fontSizeSub = Math.max(8, Math.round(barH * 0.3));
        if (hasBoth) {
          ctx.font = `700 ${fontSizeMain}px sans-serif`;
          ctx.fillText(stampName.trim().toUpperCase().slice(0, 28), w / 2, barY + barH * 0.34, w * 0.92);
          ctx.font = `600 ${fontSizeSub}px sans-serif`;
          ctx.fillText(`DOP: ${stampDate.trim()}`, w / 2, barY + barH * 0.72, w * 0.92);
        } else {
          ctx.font = `700 ${fontSizeMain}px sans-serif`;
          ctx.fillText(
            (stampName.trim() ? stampName.trim().toUpperCase() : `DOP: ${stampDate.trim()}`).slice(0, 28),
            w / 2,
            barY + barH * 0.5,
            w * 0.92
          );
        }
        ctx.restore();
      }
    },
    [
      bgColor,
      loadedImg,
      brightness,
      contrast,
      saturate,
      rotate90,
      fineTilt,
      zoom,
      offsetX,
      offsetY,
      flipH,
      stampEnabled,
      stampName,
      stampDate,
    ]
  );

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.width = targetDims.wPx;
    canvas.height = targetDims.hPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCropped(ctx, targetDims.wPx, targetDims.hPx, showHeadGuide);
  }, [targetDims, showHeadGuide, renderCropped]);

  const buildSingleResult = async (): Promise<{ url: string; ext: 'png' | 'jpg'; bytes: number } | null> => {
    if (!loadedImg) return null;
    const c = document.createElement('canvas');
    c.width = targetDims.wPx;
    c.height = targetDims.hPx;
    renderCropped(c.getContext('2d')!, targetDims.wPx, targetDims.hPx, false);

    const activeTargetKb = singleTargetKb === -1 ? customSingleKb : singleTargetKb;
    const fmt = activeTargetKb > 0 ? 'image/jpeg' : exportExt === 'jpg' ? 'image/jpeg' : 'image/png';
    const res = await compressCanvasToTarget({
      source: c,
      width: c.width,
      height: c.height,
      format: fmt,
      qualityPct: 95,
      targetKb: activeTargetKb > 0 ? activeTargetKb : undefined,
    });
    const outExt: 'png' | 'jpg' = res.usedFormat === 'image/png' ? 'png' : 'jpg';
    const url = URL.createObjectURL(res.blob);
    setLastSingleBytes(res.blob.size);
    return { url, ext: outExt, bytes: res.blob.size };
  };

  const buildSheetUrl = (): string | null => {
    if (!loadedImg) return null;
    const { w, h, scaledGap, margin, cols } = sheetDims;
    const sheet = document.createElement('canvas');
    sheet.width = w;
    sheet.height = h;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const tile = document.createElement('canvas');
    tile.width = targetDims.wPx;
    tile.height = targetDims.hPx;
    renderCropped(tile.getContext('2d')!, targetDims.wPx, targetDims.hPx, false);

    const gridW = cols * targetDims.wPx + (cols - 1) * scaledGap;
    const startX = Math.round((w - gridW) / 2);
    let y = margin;
    let col = 0;

    for (let i = 0; i < copiesCount; i++) {
      const x = startX + col * (targetDims.wPx + scaledGap);
      if (y + targetDims.hPx > h - margin / 2) break;
      ctx.drawImage(tile, x, y);
      if (showCutBorder) {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1, Math.round(dpi / 150));
        ctx.strokeRect(x, y, targetDims.wPx, targetDims.hPx);
      }
      col++;
      if (col >= cols) {
        col = 0;
        y += targetDims.hPx + scaledGap;
      }
    }

    return sheet.toDataURL(exportExt === 'jpg' ? 'image/jpeg' : 'image/png', 0.95);
  };

  const triggerDownload = (url: string | null, suffix = '', overrideExt?: 'png' | 'jpg') => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(filenameBase.trim() || 'passport-photo')}${suffix}.${overrideExt || exportExt}`;
    a.click();
  };

  const openPreview = async (mode: 'sheet' | 'single') => {
    if (mode === 'sheet') {
      const url = buildSheetUrl();
      if (!url) return;
      setPreviewState({
        open: true,
        mode: 'sheet',
        url,
        dims: `${sheetDims.w} × ${sheetDims.h} px (${sheetDims.label} • ${copiesCount} copies @ ${dpi} DPI)`,
        ext: exportExt,
      });
      return;
    }

    const singleRes = await buildSingleResult();
    if (!singleRes) return;
    setPreviewState({
      open: true,
      mode: 'single',
      url: singleRes.url,
      dims: `${targetDims.wPx} × ${targetDims.hPx} px • ${formatFileBytes(singleRes.bytes)} (${singleRes.ext.toUpperCase()})`,
      ext: singleRes.ext,
    });
  };

  const handlePrintSheet = () => {
    const url = buildSheetUrl();
    if (!url) return;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html><head><title>${filenameBase}</title><style>@page{margin:0}body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh}img{max-width:100%;max-height:100vh;object-fit:contain}</style></head><body><img src="${url}" onload="window.print()" /></body></html>`
    );
    win.document.close();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Passport Size Photo Maker & Print Sheet" slug="passport-photo-maker" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <UserCheck className="w-3.5 h-3.5" />
          <span>Custom Size &amp; DPI • Studio Enhance • Live Sheet Preview</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Passport Size Photo Maker &amp; Print Sheet</h1>
        <p className="text-sm text-slate-500 mt-1">
          Create official or custom-sized passport photos at 150–600 DPI, enhance lighting, arrange print sheets (4×6, 5×7, A4, A5, Letter), preview, rename, and download or print.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          {/* Step 1: Size + DPI */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Photo Size &amp; Resolution (DPI)
              </label>
              <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                {([150, 300, 600] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDpi(d)}
                    className={`px-2 py-1 rounded-md transition-colors ${
                      dpi === d ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    {d} DPI
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PHOTO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPresetId(p.id);
                    if (p.id !== 'custom') {
                      setCustomW(p.wMm);
                      setCustomH(p.hMm);
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    presetId === p.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <p className="text-xs font-bold leading-snug">{p.label}</p>
                  <p className={`text-[10px] mt-0.5 ${presetId === p.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                    {p.id === 'custom' ? 'Any mm or px' : `${p.wMm}×${p.hMm} mm`}
                  </p>
                </button>
              ))}
            </div>

            {presetId === 'custom' && (
              <div className="mt-3 p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Width</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    step={customUnit === 'mm' ? 0.5 : 10}
                    value={customW}
                    onChange={(e) => setCustomW(Math.max(10, Number(e.target.value) || 35))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Height</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    step={customUnit === 'mm' ? 0.5 : 10}
                    value={customH}
                    onChange={(e) => setCustomH(Math.max(10, Number(e.target.value) || 45))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Unit</label>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as 'mm' | 'px')}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="mm">Millimeters (mm)</option>
                    <option value="px">Pixels (px)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Upload / Sample */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="flex-1 cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 p-4 text-center transition-colors flex items-center justify-center gap-2.5">
              <Upload className="w-5 h-5 text-indigo-600 shrink-0" />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-800">{loadedImg ? 'Upload Different Portrait' : 'Upload Portrait Photo'}</p>
                <p className="text-[11px] text-slate-400">PNG, JPG, WebP • Zero uploads</p>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
            </label>
            <button
              type="button"
              onClick={() => loadSrc(buildSamplePortraitUrl(), 'sample-passport')}
              className="px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Sample Portrait</span>
            </button>
          </div>

          {/* Framing & Orientation */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">2. Framing &amp; Orientation</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotate90((r) => (r - 90) % 360)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Rotate Left 90°"
                  aria-label="Rotate Left"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotate90((r) => (r + 90) % 360)}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Rotate Right 90°"
                  aria-label="Rotate Right"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    flipH ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeadGuide((g) => !g)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                    showHeadGuide ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Head Guide
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Zoom Framing</span>
                  <span>{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.6}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Straighten Tilt</span>
                  <span>{fineTilt}°</span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={15}
                  step={0.5}
                  value={fineTilt}
                  onChange={(e) => setFineTilt(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Horizontal Pan</span>
                  <span>{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  value={offsetX}
                  onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Vertical Pan</span>
                  <span>{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  value={offsetY}
                  onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          {/* Photo Enhancing Controls */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                <span>3. Studio Photo Enhancements</span>
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setBrightness(108);
                    setContrast(108);
                    setSaturate(106);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold"
                >
                  Auto Studio Enhance
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBrightness(100);
                    setContrast(100);
                    setSaturate(100);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                >
                  Reset Filters
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                  <span>Brightness</span>
                  <span>{brightness}%</span>
                </div>
                <input type="range" min={65} max={140} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                  <span>Contrast</span>
                  <span>{contrast}%</span>
                </div>
                <input type="range" min={70} max={145} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                  <span>Saturation</span>
                  <span>{saturate}%</span>
                </div>
                <input type="range" min={60} max={145} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="text-xs font-semibold text-slate-600">Canvas Backdrop:</span>
              {[
                { val: '#ffffff', title: 'White' },
                { val: '#dbeafe', title: 'Sky Blue' },
                { val: '#e2e8f0', title: 'Light Grey' },
              ].map((bg) => (
                <button
                  key={bg.val}
                  type="button"
                  onClick={() => setBgColor(bg.val)}
                  title={bg.title}
                  className={`w-6 h-6 rounded-full border-2 ${bgColor === bg.val ? 'border-indigo-600 scale-110' : 'border-slate-300'}`}
                  style={{ backgroundColor: bg.val }}
                />
              ))}
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                aria-label="Custom backdrop color"
                className="w-7 h-7 rounded cursor-pointer border border-slate-300"
              />
            </div>

            {/* Name & Date Portal Stamp */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stampEnabled}
                  onChange={(e) => setStampEnabled(e.target.checked)}
                  className="accent-indigo-600 rounded"
                />
                <span>Print Name &amp; Date of Photo Strip (Popular for Exam &amp; ID Forms)</span>
              </label>

              {stampEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Full Name</label>
                    <input
                      type="text"
                      placeholder="e.g. ALEX MORGAN"
                      value={stampName}
                      onChange={(e) => setStampName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Date of Photo (DOP)</label>
                    <div className="flex gap-1.5">
                      <input
                        type="date"
                        value={stampDate}
                        onChange={(e) => setStampDate(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setStampDate(new Date().toISOString().slice(0, 10))}
                        className="px-2 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[10px] font-bold"
                      >
                        Today
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 4: Sheet Paper + Copies + Cut Lines */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Print Sheet Paper</label>
              <select
                value={sheetPaper}
                onChange={(e) => setSheetPaper(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {Object.entries(SHEET_PAPERS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-600">Copies (Max {sheetDims.maxCopies})</label>
                <button
                  type="button"
                  onClick={() => setCopiesCount(sheetDims.maxCopies)}
                  className="text-[10px] font-bold text-indigo-600 hover:underline"
                >
                  Max Fit
                </button>
              </div>
              <input
                type="number"
                min={1}
                max={sheetDims.maxCopies}
                value={copiesCount}
                onChange={(e) => setCopiesCount(Math.min(sheetDims.maxCopies, Math.max(1, Number(e.target.value) || 1)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-600">Cut Gap ({gapPx}px)</label>
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCutBorder}
                    onChange={(e) => setShowCutBorder(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Cut Lines
                </label>
              </div>
              <input
                type="range"
                min={0}
                max={70}
                value={gapPx}
                onChange={(e) => setGapPx(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-1"
              />
            </div>
          </div>
        </div>

        {/* Right Live Output + Rename + Preview + Download */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col items-center space-y-4">
          <div className="text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Live Passport Crop ({targetDims.wPx}×{targetDims.hPx} px)
            </span>
            <span className="text-[11px] text-indigo-600 font-semibold">{targetDims.label}</span>
          </div>

          <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200 flex items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              className="max-h-72 w-auto h-auto rounded-lg shadow-md bg-white"
            />
          </div>

          <div className="w-full space-y-3 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-2 items-end">
              <FilenameInput
                value={filenameBase}
                onChange={setFilenameBase}
                extension={exportExt}
                label="Output Filename"
                className="col-span-2"
              />
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Format
                </label>
                <select
                  value={exportExt}
                  onChange={(e) => setExportExt(e.target.value as 'png' | 'jpg')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="png">PNG</option>
                  <option value="jpg">JPG</option>
                </select>
              </div>
            </div>

            {/* Single Upload Max KB Limit */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-600">
                  Single Photo Size Limit (Online Portals)
                </label>
                {lastSingleBytes && (
                  <span className="text-[10px] font-bold text-emerald-700">
                    Last: {formatFileBytes(lastSingleBytes)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'HQ Unlimited', val: 0 },
                  { label: '< 50 KB', val: 50 },
                  { label: '< 100 KB', val: 100 },
                  { label: '< 200 KB', val: 200 },
                  { label: 'Custom KB', val: -1 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setSingleTargetKb(opt.val)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                      singleTargetKb === opt.val
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {singleTargetKb === -1 && (
                <input
                  type="number"
                  min={10}
                  max={2000}
                  value={customSingleKb}
                  onChange={(e) => setCustomSingleKb(Math.max(10, Number(e.target.value) || 50))}
                  placeholder="Max KB (e.g. 40)"
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!loadedImg}
                onClick={() => openPreview('sheet')}
                className="py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 disabled:opacity-40 text-indigo-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Sheet</span>
              </button>
              <button
                type="button"
                disabled={!loadedImg}
                onClick={() => triggerDownload(buildSheetUrl(), '')}
                className="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Sheet ({copiesCount}×)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!loadedImg}
                onClick={() => openPreview('single')}
                className="py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview Single</span>
              </button>
              <button
                type="button"
                disabled={!loadedImg}
                onClick={async () => {
                  const res = await buildSingleResult();
                  if (res) triggerDownload(res.url, '-single', res.ext);
                }}
                className="py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Single</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!loadedImg}
              onClick={handlePrintSheet}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet Directly</span>
            </button>

            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Processed 100% locally inside your browser.</span>
            </p>
          </div>
        </div>
      </div>

      <OutputPreviewModal
        isOpen={previewState.open}
        onClose={() => setPreviewState((s) => ({ ...s, open: false }))}
        title={previewState.mode === 'sheet' ? 'Print Sheet Preview' : 'Single Passport Photo Preview'}
        mediaType="image"
        previewUrl={previewState.url}
        filename={previewState.mode === 'sheet' ? filenameBase : `${filenameBase}-single`}
        extension={previewState.ext || exportExt}
        onFilenameChange={(next) =>
          setFilenameBase(previewState.mode === 'sheet' ? next : next.replace(/-single$/, ''))
        }
        onDownload={() =>
          triggerDownload(previewState.url, previewState.mode === 'sheet' ? '' : '-single', previewState.ext)
        }
        details={previewState.dims}
      />

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
