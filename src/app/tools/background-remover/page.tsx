'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import ToolFaqSection from '@/components/ToolFaqSection';
import AdBanner from '@/components/AdBanner';
import {
  BgSample,
  CropRect,
  computeCutoutMask,
  detectPhotoCardRect,
  renderCutoutImageData,
  samplePatchColor,
} from '@/lib/bgRemoval';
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
  Plus,
  X,
  Scan,
} from 'lucide-react';

type RemovalAlgo = 'flood' | 'global';
type CanvasTool = 'pick' | 'crop' | 'erase' | 'restore';

const BG_FAQS = [
  {
    q: 'How does Auto-Crop Card + Edge-Barrier Cutout handle photos clicked on a desk?',
    a: 'If your passport or ID print sits on a dark mat or table, LocalKit detects the photo card automatically for 1-click cropping, trims outer print frames, and uses Redmean perceptual edge-stop flood fill so hair and shirts stay untouched.',
  },
  {
    q: 'Why did light shirts or white T-shirts stay protected here?',
    a: 'Unlike simple color-key tools, our Edge Barrier stops flood fill across sharp shirt collars or white fabric seams, avoids seeding the bottom torso edge, heals tiny enclosed shirt highlights, and removes halo fringes.',
  },
  {
    q: 'How can I erase two different background colors (e.g., studio backdrop AND a black border)?',
    a: 'Enable Add BG Point (or hold Shift while clicking Original) to stack multiple background sample points. Every sampled region stays erased together, or toggle Trim Print Border.',
  },
  {
    q: 'Are photos uploaded to any cloud server?',
    a: 'Never. Card detection, cropping, perceptual flood-fill, halo de-fringing, and PNG/JPG export execute 100% locally in your browser.',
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
  // White printed frame + Blue studio backdrop
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(178, 48, 364, 444);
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
  const [bgSamples, setBgSamples] = useState<BgSample[]>([
    { id: 's-init', x: 8, y: 8, r: 255, g: 255, b: 255 },
  ]);
  const [multiSampleMode, setMultiSampleMode] = useState(false);
  const [tolerance, setTolerance] = useState<number>(20);
  const [edgeProtect, setEdgeProtect] = useState<number>(65);
  const [feather, setFeather] = useState<number>(2);
  const [trimOuterBorder, setTrimOuterBorder] = useState<boolean>(true);
  const [protectInteriorHoles, setProtectInteriorHoles] = useState<boolean>(true);
  const [defringe, setDefringe] = useState<boolean>(true);
  const [brushSize, setBrushSize] = useState<number>(24);
  const [backdropColor, setBackdropColor] = useState<string>('transparent');
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/webp' | 'image/jpeg'>('image/png');
  const [cropAspect, setCropAspect] = useState<'free' | 'portrait' | 'square'>('free');
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [detectedCardRect, setDetectedCardRect] = useState<CropRect | null>(null);
  const [workingDims, setWorkingDims] = useState({ w: 0, h: 0 });
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [canUndoAlpha, setCanUndoAlpha] = useState(false);
  const [isCropped, setIsCropped] = useState(false);
  const [darkChecker, setDarkChecker] = useState(false);

  // Pixel buffers
  const fullImageRef = useRef<ImageData | null>(null);
  const workingSourceRef = useRef<ImageData | null>(null);
  const alphaMaskRef = useRef<Uint8Array>(new Uint8Array(0));
  const alphaHistoryRef = useRef<Uint8Array[]>([]);

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastBrushRef = useRef<{ x: number; y: number } | null>(null);

  const renderSourceCanvas = useCallback(
    (box: CropRect | null = cropRect, samplesList: BgSample[] = bgSamples) => {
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

      if (activeTool === 'pick') {
        const radius = Math.max(6, Math.round(src.width / 85));
        const lw = Math.max(2, Math.round(src.width / 260));
        samplesList.forEach((smp, i) => {
          ctx.strokeStyle = i === 0 ? '#f43f5e' : '#0ea5e9';
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(smp.x, smp.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    },
    [cropRect, bgSamples, activeTool]
  );

  const renderResultFromAlpha = useCallback(
    (bgHex = backdropColor, samplesList = bgSamples, useDefringe = defringe) => {
      const src = workingSourceRef.current;
      const canvas = resultCanvasRef.current;
      const alpha = alphaMaskRef.current;
      if (!src || !canvas || alpha.length !== src.width * src.height) return;

      canvas.width = src.width;
      canvas.height = src.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const parseHex = (hex: string): [number, number, number] | null => {
        if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
        return [
          parseInt(hex.slice(1, 3), 16),
          parseInt(hex.slice(3, 5), 16),
          parseInt(hex.slice(5, 7), 16),
        ];
      };
      const solidBg = bgHex === 'transparent' ? null : parseHex(bgHex);
      const out = renderCutoutImageData(src, alpha, solidBg, samplesList, useDefringe);
      ctx.putImageData(out, 0, 0);
      setOutputUrl(canvas.toDataURL(exportFormat, 0.94));
    },
    [backdropColor, bgSamples, defringe, exportFormat]
  );

  const computeMaskFromEngine = useCallback(
    (
      samplesList: BgSample[],
      tol: number,
      edgeProt: number,
      f: number,
      mode: RemovalAlgo,
      trimBorder: boolean,
      protectHoles: boolean,
      useDefringe: boolean
    ) => {
      const src = workingSourceRef.current;
      if (!src) return;
      const nextAlpha = computeCutoutMask(src, {
        samples: samplesList,
        tolerance: tol,
        edgeProtect: edgeProt,
        feather: f,
        mode,
        trimOuterBorder: trimBorder,
        protectInteriorHoles: protectHoles,
        defringe: useDefringe,
      });

      if (alphaMaskRef.current.length === src.width * src.height) {
        alphaHistoryRef.current = [
          ...alphaHistoryRef.current.slice(-12),
          new Uint8Array(alphaMaskRef.current),
        ];
        setCanUndoAlpha(true);
      }
      alphaMaskRef.current = nextAlpha;
      renderResultFromAlpha(backdropColor, samplesList, useDefringe);
    },
    [backdropColor, renderResultFromAlpha]
  );

  const loadIntoWorkspace = useCallback(
    (imgData: ImageData, cleanBaseName?: string, checkCard = true) => {
      const copy = new ImageData(imgData.width, imgData.height);
      copy.data.set(imgData.data);
      workingSourceRef.current = copy;
      setWorkingDims({ w: imgData.width, h: imgData.height });
      setCropRect(null);

      // Check whether this photo contains a distinct printed passport/ID card on a desk
      const foundCard = checkCard ? detectPhotoCardRect(imgData) : null;
      setDetectedCardRect(foundCard);

      // Smart initial sample: sample top-left inset (avoids dark 2px scan edge)
      const sx = Math.min(imgData.width - 1, Math.max(2, Math.round(imgData.width * 0.08)));
      const sy = Math.min(imgData.height - 1, Math.max(2, Math.round(imgData.height * 0.08)));
      const sampled = samplePatchColor(imgData, sx, sy);
      const initialSamples: BgSample[] = [
        { id: `s-${Date.now()}`, x: sx, y: sy, ...sampled },
      ];
      setBgSamples(initialSamples);
      const sampledLum = 0.299 * sampled.r + 0.587 * sampled.g + 0.114 * sampled.b;
      setDarkChecker(sampledLum < 110);

      alphaHistoryRef.current = [];
      setCanUndoAlpha(false);
      alphaMaskRef.current = new Uint8Array(imgData.width * imgData.height).fill(255);
      if (cleanBaseName) setBaseName(cleanBaseName);
      setHasImage(true);

      requestAnimationFrame(() => {
        renderSourceCanvas(null, initialSamples);
        computeMaskFromEngine(
          initialSamples,
          tolerance,
          edgeProtect,
          feather,
          algo,
          trimOuterBorder,
          protectInteriorHoles,
          defringe
        );
      });
    },
    [
      algo,
      computeMaskFromEngine,
      defringe,
      edgeProtect,
      feather,
      protectInteriorHoles,
      renderSourceCanvas,
      tolerance,
      trimOuterBorder,
    ]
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
      loadIntoWorkspace(imgData, `${fileTitle}-cutout`, true);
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
    if (hasImage) renderSourceCanvas(cropRect, bgSamples);
  }, [hasImage, cropRect, bgSamples, activeTool, renderSourceCanvas]);

  useEffect(() => {
    if (hasImage) renderResultFromAlpha(backdropColor, bgSamples, defringe);
  }, [backdropColor, exportFormat, hasImage, bgSamples, defringe, renderResultFromAlpha]);

  const getCoords = (canvas: HTMLCanvasElement | null, e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(canvas.width - 1, Math.round(((e.clientX - rect.left) / rect.width) * canvas.width))),
      y: Math.max(0, Math.min(canvas.height - 1, Math.round(((e.clientY - rect.top) / rect.height) * canvas.height))),
    };
  };

  const applySpecificCrop = (rect: CropRect) => {
    const src = workingSourceRef.current;
    if (!src || rect.w < 12 || rect.h < 12) return;
    const temp = document.createElement('canvas');
    temp.width = src.width;
    temp.height = src.height;
    const tCtx = temp.getContext('2d')!;
    tCtx.putImageData(src, 0, 0);
    const croppedData = tCtx.getImageData(rect.x, rect.y, rect.w, rect.h);
    setIsCropped(true);
    setActiveTool('pick');
    loadIntoWorkspace(croppedData, undefined, false);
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

    const picked = samplePatchColor(workingSourceRef.current, pt.x, pt.y);
    const newSample: BgSample = { id: `s-${Date.now()}`, x: pt.x, y: pt.y, ...picked };
    const nextSamples = multiSampleMode || e.shiftKey ? [...bgSamples, newSample] : [newSample];
    setBgSamples(nextSamples);
    computeMaskFromEngine(
      nextSamples,
      tolerance,
      edgeProtect,
      feather,
      algo,
      trimOuterBorder,
      protectInteriorHoles,
      defringe
    );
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

  const resetFullImage = () => {
    if (!fullImageRef.current) return;
    setIsCropped(false);
    setActiveTool('pick');
    loadIntoWorkspace(fullImageRef.current, undefined, true);
  };

  const removeBgSample = (id: string) => {
    if (bgSamples.length <= 1) return;
    const next = bgSamples.filter((s) => s.id !== id);
    setBgSamples(next);
    computeMaskFromEngine(
      next,
      tolerance,
      edgeProtect,
      feather,
      algo,
      trimOuterBorder,
      protectInteriorHoles,
      defringe
    );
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
  const primarySample = bgSamples[0] || { r: 255, g: 255, b: 255 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Instant Background Remover & Crop Studio" slug="background-remover" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3">
          <Scissors className="w-3.5 h-3.5" />
          <span>Auto-Crop Card • Edge-Barrier Flood Fill • Halo De-Fringe</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Background Remover, Crop &amp; Cutout Studio
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Auto-clip photo prints off desks, erase backgrounds accurately with Edge-Barrier Perceptual Flood-Fill, stack multiple BG samples, preview, and rename before download.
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
            Supports JPG, PNG, and WebP. Even photos clicked on a desk can be auto-cropped and cut out cleanly inside your browser.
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
        <div className="space-y-5">
          {/* Smart Desk Card Auto-Crop Suggestion */}
          {detectedCardRect && !isCropped && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-sky-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 text-xs">
                <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
                  <Scan className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-extrabold text-slate-900">
                    Photo Card Detected on Desk ({detectedCardRect.w}×{detectedCardRect.h}px)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Click Auto-Crop Card to isolate the portrait and strip the outer paper frame automatically.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => applySpecificCrop(detectedCardRect)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Auto-Crop Card &amp; Remove BG</span>
              </button>
            </div>
          )}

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
                    computeMaskFromEngine(
                      bgSamples,
                      tolerance,
                      edgeProtect,
                      feather,
                      'flood',
                      trimOuterBorder,
                      protectInteriorHoles,
                      defringe
                    );
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    algo === 'flood' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Edge-Barrier Flood (Smart)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAlgo('global');
                    computeMaskFromEngine(
                      bgSamples,
                      tolerance,
                      edgeProtect,
                      feather,
                      'global',
                      trimOuterBorder,
                      protectInteriorHoles,
                      defringe
                    );
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    algo === 'global' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Global Color Key
                </button>
              </div>
            </div>

            {/* Multi-Sample & Refinement Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMultiSampleMode(!multiSampleMode)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                    multiSampleMode
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{multiSampleMode ? 'Adding Multiple BG Points' : 'Add Multiple BG Colors'}</span>
                </button>

                <div className="flex flex-wrap items-center gap-1">
                  {bgSamples.map((s, idx) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-700"
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-slate-300"
                        style={{ backgroundColor: `rgb(${s.r},${s.g},${s.b})` }}
                      />
                      <span>#{idx + 1}</span>
                      {bgSamples.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBgSample(s.id)}
                          aria-label={`Remove sample ${idx + 1}`}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trimOuterBorder}
                    onChange={(e) => {
                      const v = e.target.checked;
                      setTrimOuterBorder(v);
                      computeMaskFromEngine(bgSamples, tolerance, edgeProtect, feather, algo, v, protectInteriorHoles, defringe);
                    }}
                    className="rounded accent-indigo-600"
                  />
                  <span>Trim Print Border</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={protectInteriorHoles}
                    onChange={(e) => {
                      const v = e.target.checked;
                      setProtectInteriorHoles(v);
                      computeMaskFromEngine(bgSamples, tolerance, edgeProtect, feather, algo, trimOuterBorder, v, defringe);
                    }}
                    className="rounded accent-indigo-600"
                  />
                  <span>Protect Shirt / Subject</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={defringe}
                    onChange={(e) => {
                      const v = e.target.checked;
                      setDefringe(v);
                      renderResultFromAlpha(backdropColor, bgSamples, v);
                    }}
                    className="rounded accent-indigo-600"
                  />
                  <span>De-Fringe Edges</span>
                </label>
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
                    onClick={() => cropRect && applySpecificCrop(cropRect)}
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
                  <span>Color Tolerance ({algo === 'flood' ? 'Perceptual' : 'Global'})</span>
                  <span className="font-mono">{tolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={85}
                  value={tolerance}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setTolerance(v);
                    computeMaskFromEngine(bgSamples, v, edgeProtect, feather, algo, trimOuterBorder, protectInteriorHoles, defringe);
                  }}
                  className="w-full accent-rose-600 cursor-pointer"
                />

                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Edge Barrier (Protect Shirt / Hair)</span>
                  <span className="font-mono">{edgeProtect}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={85}
                  value={edgeProtect}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEdgeProtect(v);
                    computeMaskFromEngine(bgSamples, tolerance, v, feather, algo, trimOuterBorder, protectInteriorHoles, defringe);
                  }}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>Edge Feather / Brush Size</span>
                  <span className="font-mono">{feather}px • {brushSize}px</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min={0}
                    max={8}
                    value={feather}
                    aria-label="Feather smoothness"
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setFeather(v);
                      computeMaskFromEngine(bgSamples, tolerance, edgeProtect, v, algo, trimOuterBorder, protectInteriorHoles, defringe);
                    }}
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                  <input
                    type="range"
                    min={8}
                    max={72}
                    value={brushSize}
                    aria-label="Touch-up brush size"
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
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
                  {activeTool === 'crop' ? 'Drag box to Clip' : 'Click BG (Shift+Click adds)'}
                </span>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border border-slate-300"
                    style={{ backgroundColor: `rgb(${primarySample.r},${primarySample.g},${primarySample.b})` }}
                    title={`RGB(${primarySample.r}, ${primarySample.g}, ${primarySample.b})`}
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
                    onClick={() => setDarkChecker((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
                    title="Switch transparency grid between Light and Dark to inspect white/light logos"
                  >
                    <span>{darkChecker ? 'Light Grid' : 'Dark Grid'}</span>
                  </button>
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
                    onClick={() =>
                      computeMaskFromEngine(
                        bgSamples,
                        tolerance,
                        edgeProtect,
                        feather,
                        algo,
                        trimOuterBorder,
                        protectInteriorHoles,
                        defringe
                      )
                    }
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
                  backgroundImage: darkChecker
                    ? 'conic-gradient(#1e293b 90deg, #0f172a 90deg 180deg, #1e293b 180deg 270deg, #0f172a 270deg)'
                    : 'conic-gradient(#e2e8f0 90deg, #ffffff 90deg 180deg, #e2e8f0 180deg 270deg, #ffffff 270deg)',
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
        details={`${workingDims.w} × ${workingDims.h} px • ${algo === 'flood' ? 'Edge-Barrier Flood' : 'Global Key'}`}
        transparentGrid={backdropColor === 'transparent'}
      />

      <ToolFaqSection faqs={BG_FAQS} />
      <div className="mt-10">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
