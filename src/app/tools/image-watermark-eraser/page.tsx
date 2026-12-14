'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Eraser,
  Upload,
  Download,
  Undo2,
  RotateCcw,
  Sparkles,
  Square,
  Paintbrush,
  Eye,
  Trash2,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';
import AdBanner from '@/components/AdBanner';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { applyMagicErase, buildSampleTestImage, EraserMode } from '@/lib/imageInpaint';

const ERASER_FAQS = [
  {
    q: 'Can this remove Gemini-style corner sparkle icons, timestamps, or unwanted objects?',
    a: 'Yes. Pick a quick Corner Preset (e.g., Bottom-Right Corner) or paint over any visible badge, date stamp, or object with the Brush/Box tool, then click Erase Selected Area.',
  },
  {
    q: 'How do I remove a pen signature or stamp from a scanned paper or form?',
    a: 'Select Document / Signature mode, brush over the handwritten signature or stamp, and click Erase Selected Area. It samples surrounding paper tones so ink comes off cleanly without grey patches.',
  },
  {
    q: 'Does this remove invisible AI provenance tags like SynthID?',
    a: 'No. This tool edits visible pixels on images you own or have permission to modify. Invisible cryptographic provenance watermarks such as SynthID are not removed.',
  },
  {
    q: 'Are photos or private documents uploaded anywhere?',
    a: 'Zero uploads. Pixel masking and content-aware inpainting execute strictly inside your local browser canvas.',
  },
];

type SelectionTool = 'brush' | 'box';
type CornerKey = 'br' | 'bl' | 'tr' | 'tl';

export default function ImageWatermarkEraserPage() {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imgDims, setImgDims] = useState({ w: 0, h: 0 });
  const [mode, setMode] = useState<EraserMode>('photo');
  const [selTool, setSelTool] = useState<SelectionTool>('brush');
  const [brushSize, setBrushSize] = useState<number>(28);
  const [cornerScale, setCornerScale] = useState<number>(0.16);
  const [hasMask, setHasMask] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [historyLen, setHistoryLen] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('cleaned-image');
  const [loadVersion, setLoadVersion] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [modalPreviewUrl, setModalPreviewUrl] = useState<string | null>(null);

  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalDataRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const maskBitsRef = useRef<Uint8Array>(new Uint8Array(0));

  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const boxStartRef = useRef<{ x: number; y: number } | null>(null);

  const renderWorkToDisplay = useCallback((imgData: ImageData) => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    canvas.width = imgData.width;
    canvas.height = imgData.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(imgData, 0, 0);
  }, []);

  const clearMaskCanvas = useCallback((w: number, h: number) => {
    maskBitsRef.current = new Uint8Array(w * h);
    setHasMask(false);
    const mCanvas = maskCanvasRef.current;
    if (!mCanvas) return;
    mCanvas.width = w;
    mCanvas.height = h;
    const mCtx = mCanvas.getContext('2d');
    mCtx?.clearRect(0, 0, w, h);
  }, []);

  const loadImageSrc = useCallback(
    (src: string, cleanName = 'cleaned-image') => {
      const img = new Image();
      img.onload = () => {
        // Clamp max working resolution cleanly to keep browser inpainting crisp & responsive
        const maxSide = 1400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        const initialData = ctx.getImageData(0, 0, w, h);

        const origCopy = new ImageData(w, h);
        origCopy.data.set(initialData.data);
        originalDataRef.current = origCopy;
        historyRef.current = [initialData];
        setHistoryLen(1);
        setImgDims({ w, h });
        setFileName(cleanName);
        setImageLoaded(true);
        setShowOriginal(false);
        setLoadVersion((v) => v + 1);
      };
      img.src = src;
    },
    []
  );

  useEffect(() => {
    if (!imageLoaded || imgDims.w === 0) return;
    clearMaskCanvas(imgDims.w, imgDims.h);
  }, [imageLoaded, loadVersion, imgDims.w, imgDims.h, clearMaskCanvas]);

  useEffect(() => {
    if (!imageLoaded) return;
    if (showOriginal && originalDataRef.current) {
      renderWorkToDisplay(originalDataRef.current);
    } else if (!showOriginal && historyRef.current.length > 0) {
      renderWorkToDisplay(historyRef.current[historyRef.current.length - 1]);
    }
  }, [showOriginal, imageLoaded, loadVersion, renderWorkToDisplay]);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    const base = file.name.replace(/\.[^.]+$/, '') || 'cleaned-image';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') loadImageSrc(reader.result, `${base}-clean`);
    };
    reader.readAsDataURL(file);
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const mCanvas = maskCanvasRef.current;
    if (!mCanvas) return { x: 0, y: 0 };
    const rect = mCanvas.getBoundingClientRect();
    const scaleX = mCanvas.width / rect.width;
    const scaleY = mCanvas.height / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const stampBrushCircle = (cx: number, cy: number, radius: number) => {
    const { w, h } = imgDims;
    const bits = maskBitsRef.current;
    const rSq = radius * radius;
    const yMin = Math.max(0, cy - radius);
    const yMax = Math.min(h - 1, cy + radius);
    const xMin = Math.max(0, cx - radius);
    const xMax = Math.min(w - 1, cx + radius);

    for (let y = yMin; y <= yMax; y++) {
      for (let x = xMin; x <= xMax; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rSq) {
          bits[y * w + x] = 1;
        }
      }
    }
  };

  const paintBrushSegment = (x0: number, y0: number, x1: number, y1: number) => {
    const mCanvas = maskCanvasRef.current;
    const mCtx = mCanvas?.getContext('2d');
    if (!mCtx) return;

    const scaledBrush = Math.max(4, Math.round(brushSize * (imgDims.w / 900)));
    const radius = Math.max(2, Math.round(scaledBrush / 2));

    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(2, radius * 0.4)));
    mCtx.fillStyle = 'rgba(244, 63, 94, 0.55)';
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      stampBrushCircle(cx, cy, radius);
      mCtx.beginPath();
      mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      mCtx.fill();
    }
    setHasMask(true);
  };

  const repaintMaskOverlayFromBits = () => {
    const mCanvas = maskCanvasRef.current;
    if (!mCanvas) return;
    const mCtx = mCanvas.getContext('2d');
    if (!mCtx) return;
    const { w, h } = imgDims;
    const bits = maskBitsRef.current;
    const overlay = mCtx.createImageData(w, h);
    let any = false;
    for (let i = 0; i < w * h; i++) {
      if (bits[i] > 0) {
        any = true;
        const p = i * 4;
        overlay.data[p] = 244;
        overlay.data[p + 1] = 63;
        overlay.data[p + 2] = 94;
        overlay.data[p + 3] = 145;
      }
    }
    mCtx.putImageData(overlay, 0, 0);
    setHasMask(any);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imageLoaded || showOriginal) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e);
    isDrawingRef.current = true;
    lastPtRef.current = pt;

    if (selTool === 'brush') {
      paintBrushSegment(pt.x, pt.y, pt.x, pt.y);
    } else {
      boxStartRef.current = pt;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || showOriginal) return;
    const pt = getCanvasCoords(e);

    if (selTool === 'brush') {
      const prev = lastPtRef.current || pt;
      paintBrushSegment(prev.x, prev.y, pt.x, pt.y);
      lastPtRef.current = pt;
    } else if (selTool === 'box' && boxStartRef.current) {
      repaintMaskOverlayFromBits();
      const mCtx = maskCanvasRef.current?.getContext('2d');
      if (!mCtx) return;
      const x = Math.min(boxStartRef.current.x, pt.x);
      const y = Math.min(boxStartRef.current.y, pt.y);
      const rw = Math.abs(pt.x - boxStartRef.current.x);
      const rh = Math.abs(pt.y - boxStartRef.current.y);
      mCtx.fillStyle = 'rgba(244, 63, 94, 0.45)';
      mCtx.fillRect(x, y, rw, rh);
      mCtx.strokeStyle = '#e11d48';
      mCtx.lineWidth = 2;
      mCtx.strokeRect(x, y, rw, rh);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (selTool === 'box' && boxStartRef.current) {
      const end = getCanvasCoords(e);
      const x0 = Math.max(0, Math.min(boxStartRef.current.x, end.x));
      const y0 = Math.max(0, Math.min(boxStartRef.current.y, end.y));
      const x1 = Math.min(imgDims.w - 1, Math.max(boxStartRef.current.x, end.x));
      const y1 = Math.min(imgDims.h - 1, Math.max(boxStartRef.current.y, end.y));
      const bits = maskBitsRef.current;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          bits[y * imgDims.w + x] = 1;
        }
      }
      boxStartRef.current = null;
      repaintMaskOverlayFromBits();
    }
    lastPtRef.current = null;
  };

  const selectCornerPreset = (corner: CornerKey) => {
    if (!imageLoaded) return;
    const { w, h } = imgDims;
    const boxW = Math.max(36, Math.round(w * cornerScale));
    const boxH = Math.max(24, Math.round(h * (cornerScale * 0.72)));

    const xStart = corner === 'br' || corner === 'tr' ? w - boxW : 0;
    const yStart = corner === 'br' || corner === 'bl' ? h - boxH : 0;
    const xEnd = Math.min(w - 1, xStart + boxW);
    const yEnd = Math.min(h - 1, yStart + boxH);

    const bits = maskBitsRef.current;
    for (let y = yStart; y <= yEnd; y++) {
      for (let x = xStart; x <= xEnd; x++) {
        bits[y * w + x] = 1;
      }
    }
    repaintMaskOverlayFromBits();
  };

  const handleErase = () => {
    if (!imageLoaded || !hasMask || historyRef.current.length === 0) return;
    setIsProcessing(true);
    setShowOriginal(false);

    setTimeout(() => {
      const current = historyRef.current[historyRef.current.length - 1];
      const result = applyMagicErase(current, maskBitsRef.current, mode);
      historyRef.current = [...historyRef.current, result];
      setHistoryLen(historyRef.current.length);
      renderWorkToDisplay(result);
      clearMaskCanvas(imgDims.w, imgDims.h);
      setIsProcessing(false);
    }, 16);
  };

  const handleUndo = () => {
    if (historyRef.current.length <= 1) return;
    const next = historyRef.current.slice(0, -1);
    historyRef.current = next;
    setHistoryLen(next.length);
    setShowOriginal(false);
    renderWorkToDisplay(next[next.length - 1]);
  };

  const handleReset = () => {
    if (!originalDataRef.current) return;
    const fresh = new ImageData(
      originalDataRef.current.width,
      originalDataRef.current.height
    );
    fresh.data.set(originalDataRef.current.data);
    historyRef.current = [fresh];
    setHistoryLen(1);
    setShowOriginal(false);
    renderWorkToDisplay(fresh);
    clearMaskCanvas(imgDims.w, imgDims.h);
  };

  const exportExt = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';

  const handleOpenPreview = () => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    setModalPreviewUrl(canvas.toDataURL(exportFormat, 0.95));
    setPreviewOpen(true);
  };

  const handleDownload = () => {
    const canvas = workCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(exportFormat, 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fileName || 'cleaned-image').trim()}.${exportExt}`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Magic Eraser — Object, Corner Mark & Signature Remover" slug="image-watermark-eraser" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3">
          <Eraser className="w-3.5 h-3.5" />
          <span>100% Client-Side Canvas Inpainting • Photo & Signature Mode</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Magic Eraser & Corner Mark / Signature Remover
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
          Clean visible corner AI icons, timestamps, rubber stamps, unwanted objects, or handwritten signatures from your own photos and scanned pages locally with zero uploads.
        </p>
      </div>

      {!imageLoaded ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-all bg-white shadow-sm ${
            dragActive ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-300 hover:border-indigo-400'
          }`}
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Upload className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">Drop a photo or scanned document here</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Supports PNG, JPG, WebP. Processed strictly inside your browser for complete privacy.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors">
              <Upload className="w-4 h-4" />
              <span>Choose Image</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>
            <button
              type="button"
              onClick={() => loadImageSrc(buildSampleTestImage(), 'sample-cleaned')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Sample Image</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Algorithm Mode */}
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMode('photo')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mode === 'photo' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Photo / Corner Inpaint</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('document')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    mode === 'document' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Document / Signature Clean</span>
                </button>
              </div>

              {/* Paint Mode + Brush Size */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSelTool('brush')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      selTool === 'brush' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>Brush</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelTool('box')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      selTool === 'box' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Box Select</span>
                  </button>
                </div>

                {selTool === 'brush' && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
                    <span>Size:</span>
                    <input
                      type="range"
                      min={8}
                      max={80}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-20 accent-rose-500 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] w-7">{brushSize}px</span>
                  </div>
                )}
              </div>
            </div>

            {/* 1-Click Corner Badge Presets + Main Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Corner Mark Preset:
                </span>
                {(
                  [
                    { key: 'br' as CornerKey, label: 'Bottom-Right' },
                    { key: 'bl' as CornerKey, label: 'Bottom-Left' },
                    { key: 'tr' as CornerKey, label: 'Top-Right' },
                    { key: 'tl' as CornerKey, label: 'Top-Left' },
                  ]
                ).map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => selectCornerPreset(c.key)}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-xs font-semibold text-slate-700 hover:text-rose-700 transition-colors"
                  >
                    {c.label}
                  </button>
                ))}
                <select
                  value={cornerScale}
                  onChange={(e) => setCornerScale(parseFloat(e.target.value))}
                  aria-label="Corner preset size"
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                >
                  <option value={0.11}>Small Corner</option>
                  <option value={0.16}>Medium Corner</option>
                  <option value={0.23}>Large Corner</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!hasMask || isProcessing}
                  onClick={handleErase}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold shadow-sm transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isProcessing ? 'Erasing...' : 'Erase Selected Area'}</span>
                </button>

                <button
                  type="button"
                  disabled={!hasMask}
                  onClick={() => clearMaskCanvas(imgDims.w, imgDims.h)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs font-bold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Mask</span>
                </button>

                <button
                  type="button"
                  disabled={historyLen <= 1}
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-xs font-bold transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>

                <button
                  type="button"
                  disabled={historyLen <= 1}
                  onMouseDown={() => setShowOriginal(true)}
                  onMouseUp={() => setShowOriginal(false)}
                  onMouseLeave={() => setShowOriginal(false)}
                  onTouchStart={() => setShowOriginal(true)}
                  onTouchEnd={() => setShowOriginal(false)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-indigo-700 text-xs font-bold transition-colors select-none"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Hold Original</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Canvas Stage */}
          <div className="bg-slate-900 rounded-3xl p-3 sm:p-5 border border-slate-800 shadow-lg flex flex-col items-center">
            <div className="relative inline-block max-w-full overflow-hidden rounded-xl bg-slate-950">
              <canvas
                ref={workCanvasRef}
                className="block max-w-full max-h-[65vh] w-auto h-auto select-none"
              />
              <canvas
                ref={maskCanvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`absolute inset-0 w-full h-full touch-none ${
                  showOriginal ? 'opacity-0 pointer-events-none' : 'cursor-crosshair'
                }`}
              />
              {showOriginal && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-[11px] font-bold">
                  ORIGINAL
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-3 text-center">
              Paint over the corner logo, date stamp, or signature in red, then tap <strong>Erase Selected Area</strong>. Repeat or click <strong>Undo</strong> to refine.
            </p>
          </div>

          {/* Export & New Image Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Another</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </label>
              <button
                type="button"
                onClick={handleReset}
                disabled={historyLen <= 1 && !hasMask}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Image</span>
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2.5 w-full lg:w-auto">
              <div className="w-44">
                <FilenameInput
                  value={fileName}
                  onChange={setFileName}
                  extension={exportExt}
                  label="Filename"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Format
                </label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                  aria-label="Export image format"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="image/png">PNG (Lossless)</option>
                  <option value="image/jpeg">JPG (Smallest)</option>
                  <option value="image/webp">WebP (Modern)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleOpenPreview}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors"
              >
                <Eye className="w-4 h-4 text-indigo-600" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Clean Image</span>
              </button>
            </div>
          </div>

          <OutputPreviewModal
            isOpen={previewOpen}
            onClose={() => setPreviewOpen(false)}
            title="Cleaned Image Preview"
            mediaType="image"
            previewUrl={modalPreviewUrl}
            filename={fileName}
            extension={exportExt}
            onFilenameChange={setFileName}
            onDownload={() => {
              handleDownload();
              setPreviewOpen(false);
            }}
            details={`${imgDims.w}×${imgDims.h}px • ${exportExt.toUpperCase()}`}
          />

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-start gap-3 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Responsible &amp; Private Use:</strong> Edit your own photos, scanned documents, and authorized assets cleanly in-browser. Invisible cryptographic provenance markers (such as Google SynthID) are not modified.
            </p>
          </div>
        </div>
      )}

      <ToolFaqSection faqs={ERASER_FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
