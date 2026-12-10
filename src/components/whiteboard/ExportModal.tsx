'use client';

import React, { useEffect, useState } from 'react';
import { Download, Copy, Check, FileText, FileCode2, Image as ImageIcon, Presentation, X } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import {
  CanvasBg,
  Point,
  RenderStyle,
  SceneElement,
  drawBoardBackground,
  drawElement,
  exportElementsToSvg,
  getBgStyle,
  getSceneContentBounds,
  normalizeBounds,
} from '@/lib/whiteboardScene';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  elements: SceneElement[];
  selectedIds: string[];
  canvasBg: CanvasBg;
  boardRenderStyle: RenderStyle;
  pan: Point;
  zoom: number;
  viewportWidth: number;
  viewportHeight: number;
}

type ExportScope = 'whole' | 'viewport' | 'selection';

export default function ExportModal({
  isOpen,
  onClose,
  elements,
  selectedIds,
  canvasBg,
  boardRenderStyle,
  pan,
  zoom,
  viewportWidth,
  viewportHeight,
}: ExportModalProps) {
  const [scope, setScope] = useState<ExportScope>('whole');
  const [scale, setScale] = useState<1 | 2 | 3 | 4>(2);
  const [includeBg, setIncludeBg] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [exportDims, setExportDims] = useState<{ w: number; h: number }>({ w: 1200, h: 720 });
  const [copiedPng, setCopiedPng] = useState(false);

  const slidesCount = elements.filter((e) => e.type === 'slide').length;
  const effectiveScope: ExportScope = scope === 'selection' && selectedIds.length === 0 ? 'whole' : scope;

  const computeFrameAndRender = (renderScale: number, bgOn: boolean) => {
    const idSet = new Set(selectedIds);
    const targetEls =
      effectiveScope === 'selection' && selectedIds.length > 0
        ? elements.filter((e) => idSet.has(e.id))
        : elements;

    let width = Math.max(viewportWidth, 960);
    let height = Math.max(viewportHeight, 600);
    let tx = pan.x;
    let ty = pan.y;
    let sc = zoom;

    if (effectiveScope !== 'viewport') {
      const bounds = getSceneContentBounds(targetEls);
      if (bounds) {
        const pad = 48;
        width = Math.max(320, Math.round(bounds.width + pad * 2));
        height = Math.max(240, Math.round(bounds.height + pad * 2));
        tx = -bounds.x + pad;
        ty = -bounds.y + pad;
        sc = 1;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * renderScale);
    canvas.height = Math.round(height * renderScale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(renderScale, renderScale);
    if (bgOn) {
      drawBoardBackground(ctx, width, height, canvasBg, { x: tx, y: ty }, sc);
    }

    const isDark = getBgStyle(canvasBg).isDark;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(sc, sc);
    const ordered = [
      ...targetEls.filter((e) => e.type === 'frame' || e.type === 'slide'),
      ...targetEls.filter((e) => e.type !== 'frame' && e.type !== 'slide'),
    ];
    for (const el of ordered) {
      drawElement(ctx, el, isDark, undefined, boardRenderStyle);
    }
    ctx.restore();

    return { canvas, width, height, tx, ty, sc, targetEls };
  };

  useEffect(() => {
    if (!isOpen) return;
    const res = computeFrameAndRender(1, includeBg);
    if (res) {
      setExportDims({ w: Math.round(res.width * scale), h: Math.round(res.height * scale) });
      setPreviewUrl(res.canvas.toDataURL('image/png'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, effectiveScope, scale, includeBg, canvasBg, boardRenderStyle, elements.length, selectedIds.length]);

  if (!isOpen) return null;

  const handleDownloadPng = () => {
    const res = computeFrameAndRender(scale, includeBg);
    if (!res) return;
    const a = document.createElement('a');
    a.href = res.canvas.toDataURL('image/png');
    a.download = `localkit-board-${scale}x-${Date.now()}.png`;
    a.click();
  };

  const handleCopyPng = async () => {
    const res = computeFrameAndRender(scale, includeBg);
    if (!res) return;
    res.canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedPng(true);
        setTimeout(() => setCopiedPng(false), 1800);
      } catch {
        handleDownloadPng();
      }
    }, 'image/png');
  };

  const handleDownloadSvg = () => {
    const res = computeFrameAndRender(1, includeBg);
    if (!res) return;
    const svg = exportElementsToSvg(res.targetEls, canvasBg, res.width, res.height, { x: res.tx, y: res.ty }, res.sc, includeBg);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-diagram-${Date.now()}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadPdf = async () => {
    const res = computeFrameAndRender(2, includeBg);
    if (!res) return;
    const dataUrl = res.canvas.toDataURL('image/png');
    const pngBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([res.width, res.height]);
    const embedded = await pdfDoc.embedPng(pngBytes);
    page.drawImage(embedded, { x: 0, y: 0, width: res.width, height: res.height });
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-diagram-${Date.now()}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleExportSlidesPdf = async () => {
    const slideFrames = elements.filter((e) => e.type === 'slide');
    if (slideFrames.length === 0) return;
    const pdfDoc = await PDFDocument.create();
    const isDark = getBgStyle(canvasBg).isDark;

    for (const slide of slideFrames) {
      const sb = normalizeBounds(slide);
      const slideW = Math.max(400, sb.width);
      const slideH = Math.max(225, sb.height);
      const canvas = document.createElement('canvas');
      const sc = 2;
      canvas.width = Math.round(slideW * sc);
      canvas.height = Math.round(slideH * sc);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.scale(sc, sc);
      drawBoardBackground(ctx, slideW, slideH, canvasBg, { x: -sb.x, y: -sb.y }, 1);
      ctx.save();
      ctx.translate(-sb.x, -sb.y);
      const ordered = [
        ...elements.filter((e) => e.type === 'frame'),
        ...elements.filter((e) => e.type !== 'frame' && e.type !== 'slide'),
      ];
      for (const el of ordered) {
        drawElement(ctx, el, isDark, undefined, boardRenderStyle);
      }
      ctx.restore();

      const pngBytes = await fetch(canvas.toDataURL('image/png')).then((r) => r.arrayBuffer());
      const page = pdfDoc.addPage([slideW, slideH]);
      const embedded = await pdfDoc.embedPng(pngBytes);
      page.drawImage(embedded, { x: 0, y: 0, width: slideW, height: slideH });
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-slides-deck-${Date.now()}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Export High-DPI Diagram &amp; Deck</h3>
              <p className="text-[11px] text-slate-500">
                100% browser-rendered • Output resolution: <strong className="font-mono">{exportDims.w} × {exportDims.h} px</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Preview Box */}
          <div
            className="rounded-2xl border border-slate-200 overflow-hidden flex items-center justify-center p-4 min-h-[200px] max-h-[280px]"
            style={{
              backgroundImage: includeBg
                ? undefined
                : 'linear-gradient(45deg, #f1f5f9 25%, transparent 25%, transparent 75%, #f1f5f9 75%), linear-gradient(45deg, #f1f5f9 25%, transparent 25%, transparent 75%, #f1f5f9 75%)',
              backgroundSize: includeBg ? undefined : '16px 16px',
              backgroundPosition: includeBg ? undefined : '0 0, 8px 8px',
            }}
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Export preview" className="max-h-[240px] max-w-full rounded-lg shadow-md object-contain" />
            ) : (
              <span className="text-xs text-slate-400">Generating live preview...</span>
            )}
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Framing Scope</span>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'whole', label: 'Whole Board' },
                    { id: 'viewport', label: 'Viewport' },
                    ...(selectedIds.length > 0 ? [{ id: 'selection' as const, label: 'Selection' }] : []),
                  ] satisfies Array<{ id: ExportScope; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScope(s.id)}
                    className={`px-2 py-1 rounded-lg font-bold border cursor-pointer ${
                      effectiveScope === s.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">PNG Scale</span>
              <div className="flex items-center gap-1">
                {([1, 2, 3, 4] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setScale(sc)}
                    className={`flex-1 py-1 rounded-lg font-mono font-bold border cursor-pointer ${
                      scale === sc
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {sc}×
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Canvas Fill</span>
              <label className="flex items-center gap-2 pt-1 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBg}
                  onChange={(e) => setIncludeBg(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
                <span>Include Background</span>
              </label>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopyPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold cursor-pointer"
          >
            {copiedPng ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPng ? 'Copied PNG!' : 'Copy PNG'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {slidesCount > 0 && (
              <button
                type="button"
                onClick={handleExportSlidesPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold cursor-pointer"
              >
                <Presentation className="w-3.5 h-3.5 text-amber-600" />
                <span>Slides PDF ({slidesCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-rose-500" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PNG ({scale}×)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
