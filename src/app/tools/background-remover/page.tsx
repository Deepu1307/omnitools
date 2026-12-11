'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import ToolFaqSection from '@/components/ToolFaqSection';
import AdBanner from '@/components/AdBanner';
import {
  Upload,
  Download,
  Scissors,
  Sparkles,
  Pipette,
  RotateCcw,
  Crop,
  Paintbrush,
  Eye,
  Undo2,
  Wand2,
  Check,
} from 'lucide-react';

type RemovalAlgo = 'flood' | 'global';
type CanvasTool = 'pick' | 'crop' | 'erase' | 'restore';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BG_FAQS = [
  {
    q: 'Why does Edge Flood-Fill work better than plain color removal for portraits?',
    a: 'Global color removal deletes matching shades inside hair, eyes, or clothes. Smart Edge Flood-Fill starts from the clicked background point or outer corners and removes only connected background pixels.',
  },
  {
    q: 'How should I edit a photo clicked on a desk or patterned table?',
    a: 'First select Clip / Crop, drag a tight box around your portrait or object, click Apply Crop, then use Edge Flood-Fill + the Erase/Restore brush to refine edges before checking Preview.',
  },
  {
    q: 'Are photos uploaded to any cloud server?',
    a: 'Never. Cropping, flood-fill masking, brush touch-ups, and PNG/JPG export run 100% inside your local browser.',
  },
];

function buildSamplePortrait(): string {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 540;
  const ctx = c.getContext('2d')!;
  // Desk wood backdrop
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 720, 540);
  // Blue studio card
  ctx.fillStyle = '#bfdbfe';
  ctx.fillRect(190, 60, 340, 420);
  // Dark hair + face + suit
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(360, 200, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(360, 215, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(245, 295, 230, 185, 36);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(330, 295);
  ctx.lineTo(390, 295);
  ctx.lineTo(360, 355);
  ctx.closePath();
  ctx.fill();
  return c.toDataURL('image/png');
}

export default function BackgroundRemoverPage() {
  const [hasImage, setHasImage] = useState(false);
  const [baseName, setBaseName] = useState('cutout-image');
  const [algo, setAlgo] = useState<RemovalAlgo>('flood');
  const [activeTool, setActiveTool] = useState<CanvasTool>('pick');
  const [targetColor, setTargetColor] = useState<{ r: number; g: number; b: number }>({ r: 255, g: 255, b: 255 });
  const [tolerance, setTolerance] = useState<number>(32);
  const [feather, setFeather] = useState<number>(2);
  const [brushSize, setBrushSize] = useState<number>(26);
  const [backdropColor, setBackdropColor] = useState<string>('transparent');
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/webp' | 'image/jpeg'>('image/png');
  const [cropAspect, setCropAspect] = useState<'free' | 'portrait' | 'square'>('free');
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [workingDims, setWorkingDims] = useState({ w: 0, h: 0 });
  const [seedPoint, setSeedPoint] = useState<{ x: number; y: number } | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [canUndoAlpha, setCanUndoAlpha] = useState(false);
  const [isCropped, setIsCropped] = useState(false);

  // Pixel buffers
  const fullImageRef = useRef<ImageData | null>(null);
  const workingSourceRef = useRef<ImageData | null>(null);
  const alphaMaskRef = useRef<Uint8Array>(new Uint8Array(0)); // 0..255 final alpha per pixel
  const alphaHistoryRef = useRef<Uint8Array[]>([]);

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastBrushRef = useRef<{ x: number; y: number } | null>(null);

  const renderSourceCanvas = useCallback(
    (box: CropRect | null = cropRect) => {
      const src = workingSourceRef.current;
      const canvas = sourceCanvasRef.current;
      if (!src || !canvas) return;
      canvas.width = src.width;
      canvas.height = src.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(src, 0, 0);

      if (box && box.w > 4 && box.h > 4) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.fillRect(0, 0, src.width, box.y);
        ctx.fillRect(0, box.y + box.h, src.width, src.height - (box.y + box.h));
        ctx.fillRect(0, box.y, box.x, box.h);
        ctx.fillRect(box.x + box.w, box.y, src.width - (box.x + box.w), box.h);

        ctx.strokeStyle = '#4f46e5';
        ctx.lineWidth = Math.max(2, Math.round(src.width / 320));
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }

      if (seedPoint && activeTool === 'pick') {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = Math.max(2, Math.round(src.width / 260));
        ctx.beginPath();
        ctx.arc(seedPoint.x, seedPoint.y, Math.max(6, Math.round(src.width / 90)), 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    [cropRect, seedPoint, activeTool]
  );

  const renderResultFromAlpha = useCallback(
    (bgHex = backdropColor) => {
      const src = workingSourceRef.current;
      const canvas = resultCanvasRef.current;
      const alpha = alphaMaskRef.current;
      if (!src || !canvas || alpha.length !== src.width * src.height) return;

      const { width: w, height: h, data } = src;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const out = new ImageData(w, h);
      const parseHex = (hex: string): [number, number, number] | null => {
        if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
        return [
          parseInt(hex.slice(1, 3), 16),
          parseInt(hex.slice(3, 5), 16),
          parseInt(hex.slice(5, 7), 16),
        ];
      };
      const solidBg = bgHex === 'transparent' ? null : parseHex(bgHex);

      for (let i = 0; i < w * h; i++) {
        const p = i * 4;
        const a = alpha[i];
        if (!solidBg) {
          out.data[p] = data[p];
          out.data[p + 1] = data[p + 1];
          out.data[p + 2] = data[p + 2];
          out.data[p + 3] = a;
        } else {
          const t = a / 255;
          out.data[p] = Math.round(data[p] * t + solidBg[0] * (1 - t));
          out.data[p + 1] = Math.round(data[p + 1] * t + solidBg[1] * (1 - t));
          out.data[p + 2] = Math.round(data[p + 2] * t + solidBg[2] * (1 - t));
          out.data[p + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
      setOutputUrl(canvas.toDataURL(exportFormat, 0.94));
    },
    [backdropColor, exportFormat]
  );

  const computeMaskFromAlgo = useCallback(
    (
      color: { r: number; g: number; b: number },
      tol: number,
      f: number,
      mode: RemovalAlgo,
      seed: { x: number; y: number } | null
    ) => {
      const src = workingSourceRef.current;
      if (!src) return;
      const { width: w, height: h, data } = src;
      const total = w * h;
      const nextAlpha = new Uint8Array(total);
      nextAlpha.fill(255);

      const tolDist = tol * 2.55;
      const featherSpan = Math.max(1, f * 12);

      const colorDist = (idx: number) => {
        const p = idx * 4;
        const dr = data[p] - color.r;
        const dg = data[p + 1] - color.g;
        const db = data[p + 2] - color.b;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      if (mode === 'global') {
        for (let i = 0; i < total; i++) {
          const d = colorDist(i);
          if (d < tolDist) {
            nextAlpha[i] = 0;
          } else if (d < tolDist + featherSpan) {
            nextAlpha[i] = Math.round(((d - tolDist) / featherSpan) * 255);
          }
        }
      } else {
        // Smart BFS Edge Flood-Fill from clicked point + outer edges matching target color
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const enqueueIfMatch = (idx: number) => {
          if (idx < 0 || idx >= total || visited[idx]) return;
          if (colorDist(idx) <= tolDist + featherSpan) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        if (seed) {
          const sIdx = Math.min(total - 1, Math.max(0, seed.y * w + seed.x));
          enqueueIfMatch(sIdx);
        }
        // Also seed outer perimeter corners if close to sampled color
        const corners = [
          0,
          w - 1,
          (h - 1) * w,
          h * w - 1,
          Math.floor(w / 2),
          (h - 1) * w + Math.floor(w / 2),
        ];
        for (const cIdx of corners) enqueueIfMatch(cIdx);

        while (head < tail) {
          const idx = queue[head++];
          const d = colorDist(idx);
          if (d < tolDist) {
            nextAlpha[idx] = 0;
          } else {
            nextAlpha[idx] = Math.round(((d - tolDist) / featherSpan) * 255);
          }

          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueueIfMatch(idx - 1);
          if (x < w - 1) enqueueIfMatch(idx + 1);
          if (y > 0) enqueueIfMatch(idx - w);
          if (y < h - 1) enqueueIfMatch(idx + w);
        }
      }

      if (alphaMaskRef.current.length === total) {
        alphaHistoryRef.current = [...alphaHistoryRef.current.slice(-12), new Uint8Array(alphaMaskRef.current)];
        setCanUndoAlpha(true);
      }
      alphaMaskRef.current = nextAlpha;
      renderResultFromAlpha();
    },
    [renderResultFromAlpha]
  );

  const loadIntoWorkspace = useCallback(
    (imgData: ImageData, cleanBaseName?: string) => {
      const copy = new ImageData(imgData.width, imgData.height);
      copy.data.set(imgData.data);
      workingSourceRef.current = copy;
      setWorkingDims({ w: imgData.width, h: imgData.height });
      setCropRect(null);

      // Sample top-left pixel
      const sampled = { r: imgData.data[0], g: imgData.data[1], b: imgData.data[2] };
      setTargetColor(sampled);
      setSeedPoint({ x: 2, y: 2 });
      alphaHistoryRef.current = [];
      setCanUndoAlpha(false);
      alphaMaskRef.current = new Uint8Array(imgData.width * imgData.height).fill(255);
      if (cleanBaseName) setBaseName(cleanBaseName);
      setHasImage(true);

      requestAnimationFrame(() => {
        renderSourceCanvas(null);
        computeMaskFromAlgo(sampled, tolerance, feather, algo, { x: 2, y: 2 });
      });
    },
    [algo, computeMaskFromAlgo, feather, renderSourceCanvas, tolerance]
  );

  const handleUploadSource = (src: string, fileTitle: string) => {
    const img = new Image();
    img.onload = () => {
      const maxSide = 1400;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const fullCopy = new ImageData(w, h);
      fullCopy.data.set(imgData.data);
      fullImageRef.current = fullCopy;
      setIsCropped(false);
      loadIntoWorkspace(imgData, `${fileTitle}-cutout`);
    };
    img.src = src;
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const clean = file.name.replace(/\.[^.]+$/, '') || 'image';
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') handleUploadSource(reader.result, clean);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (hasImage) renderSourceCanvas(cropRect);
  }, [hasImage, cropRect, seedPoint, activeTool, renderSourceCanvas]);

  useEffect(() => {
    if (hasImage) renderResultFromAlpha(backdropColor);
  }, [backdropColor, exportFormat, hasImage, renderResultFromAlpha]);

  const getCoords = (canvas: HTMLCanvasElement | null, e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(canvas.width - 1, Math.round(((e.clientX - rect.left) / rect.width) * canvas.width))),
      y: Math.max(0, Math.min(canvas.height - 1, Math.round(((e.clientY - rect.top) / rect.height) * canvas.height))),
    };
  };

  // Source canvas pointer handlers (Color Picker + Crop Box)
  const onSourceDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!workingSourceRef.current) return;
    const pt = getCoords(sourceCanvasRef.current, e);

    if (activeTool === 'crop') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDraggingRef.current = true;
      dragStartRef.current = pt;
      setCropRect({ x: pt.x, y: pt.y, w: 1, h: 1 });
      return;
    }

    // Color picker click (works in pick/erase/restore too if clicking Original!)
    const { width: w, data } = workingSourceRef.current;
    const p = (pt.y * w + pt.x) * 4;
    const picked = { r: data[p], g: data[p + 1], b: data[p + 2] };
    setTargetColor(picked);
    setSeedPoint(pt);
    computeMaskFromAlgo(picked, tolerance, feather, algo, pt);
  };

  const onSourceMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || activeTool !== 'crop' || !dragStartRef.current || !workingSourceRef.current) return;
    const pt = getCoords(sourceCanvasRef.current, e);
    const start = dragStartRef.current;
    let dx = pt.x - start.x;
    let dy = pt.y - start.y;

    if (cropAspect === 'square') {
      const side = Math.max(Math.abs(dx), Math.abs(dy));
      dx = dx >= 0 ? side : -side;
      dy = dy >= 0 ? side : -side;
    } else if (cropAspect === 'portrait') {
      const targetH = Math.round(Math.abs(dx) * (4.5 / 3.5));
      dy = dy >= 0 ? targetH : -targetH;
    }

    const x = Math.max(0, Math.min(start.x, start.x + dx));
    const y = Math.max(0, Math.min(start.y, start.y + dy));
    const maxW = workingSourceRef.current.width - x;
    const maxH = workingSourceRef.current.height - y;
    setCropRect({
      x,
      y,
      w: Math.min(maxW, Math.abs(dx)),
      h: Math.min(maxH, Math.abs(dy)),
    });
  };

  const onSourceUp = () => {
    isDraggingRef.current = false;
  };

  const applyCropSelection = () => {
    const src = workingSourceRef.current;
    if (!src || !cropRect || cropRect.w < 12 || cropRect.h < 12) return;
    const { x, y, w, h } = cropRect;
    const temp = document.createElement('canvas');
    temp.width = src.width;
    temp.height = src.height;
    const tCtx = temp.getContext('2d')!;
    tCtx.putImageData(src, 0, 0);
    const croppedData = tCtx.getImageData(x, y, w, h);
    setIsCropped(true);
    setActiveTool('pick');
    loadIntoWorkspace(croppedData);
  };

  const resetFullImage = () => {
    if (!fullImageRef.current) return;
    setIsCropped(false);
    setActiveTool('pick');
    loadIntoWorkspace(fullImageRef.current);
  };

  // Manual Erase / Restore Brush on Result Canvas
  const stampAlphaBrush = (cx: number, cy: number, erase: boolean) => {
    const src = workingSourceRef.current;
    if (!src) return;
    const { width: w, height: h } = src;
    const radius = Math.max(3, Math.round((brushSize * (w / 700)) / 2));
    const rSq = radius * radius;
    const y0 = Math.max(0, cy - radius);
    const y1 = Math.min(h - 1, cy + radius);
    const x0 = Math.max(0, cx - radius);
    const x1 = Math.min(w - 1, cx + radius);
    const alpha = alphaMaskRef.current;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rSq) {
          alpha[y * w + x] = erase ? 0 : 255;
        }
      }
    }
  };

  const paintBrushStroke = (x0: number, y0: number, x1: number, y1: number, erase: boolean) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      stampAlphaBrush(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), erase);
    }
    renderResultFromAlpha();
  };

  const onResultDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'erase' && activeTool !== 'restore') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    alphaHistoryRef.current = [...alphaHistoryRef.current.slice(-12), new Uint8Array(alphaMaskRef.current)];
    setCanUndoAlpha(true);
    isDraggingRef.current = true;
    const pt = getCoords(resultCanvasRef.current, e);
    lastBrushRef.current = pt;
    paintBrushStroke(pt.x, pt.y, pt.x, pt.y, activeTool === 'erase');
  };

  const onResultMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current || (activeTool !== 'erase' && activeTool !== 'restore')) return;
    const pt = getCoords(resultCanvasRef.current, e);
    const prev = lastBrushRef.current || pt;
    paintBrushStroke(prev.x, prev.y, pt.x, pt.y, activeTool === 'erase');
    lastBrushRef.current = pt;
  };

  const onResultUp = () => {
    isDraggingRef.current = false;
    lastBrushRef.current = null;
  };

  const handleUndo = () => {
    if (alphaHistoryRef.current.length === 0) return;
    const prev = alphaHistoryRef.current[alphaHistoryRef.current.length - 1];
    alphaHistoryRef.current = alphaHistoryRef.current.slice(0, -1);
    setCanUndoAlpha(alphaHistoryRef.current.length > 0);
    alphaMaskRef.current = prev;
    renderResultFromAlpha();
  };

  const handleDownload = () => {
    const canvas = resultCanvasRef.current;
    if (!canvas) return;
    const ext = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';
    const url = canvas.toDataURL(exportFormat, 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName.trim() || 'cutout-image'}.${ext}`;
    a.click();
  };

  const currentExt = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Instant Background Remover & Crop Studio" slug="background-remover" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3">
          <Scissors className="w-3.5 h-3.5" />
          <span>Crop, Edge Flood-Fill & Manual Touch-Up Brush • Zero Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Background Remover, Crop & Cutout Studio
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Crop out distracting desks, erase connected backgrounds accurately with Smart Edge Flood-Fill, refine hair/edges with Erase &amp; Restore brushes, preview, and rename before downloading.
        </p>
      </div>

      {!hasImage ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
          }}
          className="bg-white rounded-3xl border-2 border-dashed border-slate-300 hover:border-rose-400 transition-colors p-10 sm:p-14 text-center"
        >
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Upload className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">Upload a Photo, Portrait, Signature, or Product</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto mb-6">
            Supports JPG, PNG, and WebP. Clip your subject first, then remove the background accurately inside your browser.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm rounded-xl shadow-sm transition-colors">
              <Upload className="w-4 h-4" />
              <span>Select Photo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleFile(e.target.files[0]);
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => handleUploadSource(buildSamplePortrait(), 'sample-portrait')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Sample Desk Portrait</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Mode & Tool Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Primary Action Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTool('crop')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    activeTool === 'crop'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>1. Crop / Clip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('pick')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    activeTool === 'pick'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  <Pipette className="w-3.5 h-3.5" />
                  <span>2. Pick BG Color</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('erase')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    activeTool === 'erase'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>3. Erase Brush</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTool('restore')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    activeTool === 'restore'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Restore Subject</span>
                </button>
              </div>

              {/* Removal Algorithm Switch */}
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAlgo('flood');
                    computeMaskFromAlgo(targetColor, tolerance, feather, 'flood', seedPoint);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    algo === 'flood' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Edge Flood-Fill (Smart)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAlgo('global');
                    computeMaskFromAlgo(targetColor, tolerance, feather, 'global', seedPoint);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    algo === 'global' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Global Color Key
                </button>
              </div>
            </div>

            {/* Contextual Crop Bar when Crop is active */}
            {activeTool === 'crop' && (
              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-indigo-900 mr-1">Drag on Original to select region:</span>
                  {(['free', 'portrait', 'square'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setCropAspect(r)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        cropAspect === r
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {r === 'free' ? 'Free Box' : r === 'portrait' ? '3.5×4.5 Portrait' : '1:1 Square'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!cropRect || cropRect.w < 12}
                    onClick={applyCropSelection}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Apply Clip</span>
                  </button>
                  {isCropped && (
                    <button
                      type="button"
                      onClick={resetFullImage}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700"
                    >
                      Restore Full Photo
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Sliders + Backdrop + Export Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Color Tolerance ({algo === 'flood' ? 'Edge Match' : 'Global'})</span>
                  <span className="font-mono">{tolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={tolerance}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTolerance(v);
                    computeMaskFromAlgo(targetColor, v, feather, algo, seedPoint);
                  }}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Edge Feather Smoothness</span>
                  <span className="font-mono">{feather}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={feather}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setFeather(v);
                    computeMaskFromAlgo(targetColor, tolerance, v, algo, seedPoint);
                  }}
                  className="w-full accent-rose-600 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Touch-Up Brush Size</span>
                  <span className="font-mono">{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={72}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="pt-1">
                  <span className="text-xs font-semibold text-slate-700 block mb-1.5">Replace Backdrop:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { val: 'transparent', label: 'Transparent' },
                      { val: '#ffffff', label: 'White' },
                      { val: '#dbeafe', label: 'Sky Blue' },
                      { val: '#f1f5f9', label: 'Light Grey' },
                    ].map((bg) => (
                      <button
                        key={bg.val}
                        type="button"
                        onClick={() => setBackdropColor(bg.val)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                          backdropColor === bg.val
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={backdropColor === 'transparent' ? '#ffffff' : backdropColor}
                      onChange={(e) => setBackdropColor(e.target.value)}
                      aria-label="Custom backdrop color"
                      className="w-7 h-7 rounded cursor-pointer border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <FilenameInput
                  value={baseName}
                  onChange={setBaseName}
                  extension={currentExt}
                  label="Rename Cutout File"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as 'image/png' | 'image/webp' | 'image/jpeg')}
                    aria-label="Export image format"
                    className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                  >
                    <option value="image/png">PNG (Transparent)</option>
                    <option value="image/webp">WebP</option>
                    <option value="image/jpeg">JPG (Solid BG)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setIsPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Dual Canvas Workbench */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Original ({workingDims.w}×{workingDims.h}) •{' '}
                  {activeTool === 'crop' ? 'Drag box to Clip' : 'Click background color'}
                </span>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border border-slate-300"
                    style={{ backgroundColor: `rgb(${targetColor.r},${targetColor.g},${targetColor.b})` }}
                    title={`RGB(${targetColor.r}, ${targetColor.g}, ${targetColor.b})`}
                  />
                  <label className="cursor-pointer text-[11px] font-bold text-indigo-600 hover:underline">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) handleFile(e.target.files[0]);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex-1 bg-slate-100 rounded-xl p-2 flex items-center justify-center overflow-hidden">
                <canvas
                  ref={sourceCanvasRef}
                  onPointerDown={onSourceDown}
                  onPointerMove={onSourceMove}
                  onPointerUp={onSourceUp}
                  onPointerCancel={onSourceUp}
                  className={`max-h-[460px] max-w-full w-auto h-auto rounded-lg touch-none ${
                    activeTool === 'crop' ? 'cursor-crosshair' : 'cursor-pointer'
                  }`}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Result • {activeTool === 'erase' ? 'Paint to Erase' : activeTool === 'restore' ? 'Paint to Restore' : 'Live Cutout'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canUndoAlpha}
                    onClick={handleUndo}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-[11px] font-bold text-slate-700"
                  >
                    <Undo2 className="w-3 h-3" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => computeMaskFromAlgo(targetColor, tolerance, feather, algo, seedPoint)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Re-Run</span>
                  </button>
                </div>
              </div>
              <div
                className="flex-1 rounded-xl p-2 flex items-center justify-center overflow-hidden"
                style={{
                  backgroundImage:
                    'conic-gradient(#e2e8f0 90deg, #ffffff 90deg 180deg, #e2e8f0 180deg 270deg, #ffffff 270deg)',
                  backgroundSize: '20px 20px',
                }}
              >
                <canvas
                  ref={resultCanvasRef}
                  onPointerDown={onResultDown}
                  onPointerMove={onResultMove}
                  onPointerUp={onResultUp}
                  onPointerCancel={onResultUp}
                  className={`max-h-[460px] max-w-full w-auto h-auto rounded-lg touch-none ${
                    activeTool === 'erase' || activeTool === 'restore' ? 'cursor-crosshair' : 'cursor-default'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <OutputPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Cutout Output Preview"
        mediaType="image"
        previewUrl={outputUrl}
        filename={baseName}
        extension={currentExt}
        onFilenameChange={setBaseName}
        onDownload={handleDownload}
        details={`${workingDims.w} × ${workingDims.h} px • ${algo === 'flood' ? 'Edge Flood-Fill' : 'Global Key'}`}
        transparentGrid={backdropColor === 'transparent'}
      />

      <ToolFaqSection faqs={BG_FAQS} />
      <div className="mt-10">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
