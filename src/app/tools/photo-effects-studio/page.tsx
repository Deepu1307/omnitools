'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Wand2,
  Upload,
  Download,
  Eye,
  Undo2,
  Trash2,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

type RedactStyle = 'blur' | 'pixelate' | 'censor';

interface RedactBox {
  id: string;
  // Normalized 0..1 coordinates inside post-rotate base image
  x: number;
  y: number;
  w: number;
  h: number;
  style: RedactStyle;
  strength: number;
}

const FAQS = [
  {
    q: 'Are blurred or censored regions permanently baked into the downloaded image?',
    a: 'Yes. The downloaded PNG, JPG, or WebP flattens pixelate, blur, or solid censor blocks permanently into raster pixels with no reversible layers.',
  },
  {
    q: 'Does my photo stay private while blurring sensitive IDs or faces?',
    a: '100%. All Canvas rendering and redaction happen locally inside your browser—zero images leave your device.',
  },
];

export default function PhotoEffectsStudioPage() {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [origName, setOrigName] = useState('photo');
  const [boxes, setBoxes] = useState<RedactBox[]>([]);
  const [draftBox, setDraftBox] = useState<RedactBox | null>(null);
  const [redactStyle, setRedactStyle] = useState<RedactStyle>('blur');
  const [redactStrength, setRedactStrength] = useState<number>(18);

  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturation, setSaturation] = useState<number>(100);
  const [sharpen, setSharpen] = useState<number>(0);
  const [roundPct, setRoundPct] = useState<number>(0);
  const [borderPx, setBorderPx] = useState<number>(0);
  const [borderColor, setBorderColor] = useState<string>('#ffffff');
  const [rotateDeg, setRotateDeg] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [outputFormat, setOutputFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [compareOriginal, setCompareOriginal] = useState<boolean>(false);

  const [customFilename, setCustomFilename] = useState('edited-photo');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setImgEl(img);
      const stem = file.name.replace(/\.[^.]+$/, '') || 'photo';
      setOrigName(stem);
      setCustomFilename(`${stem}-edited`);
      setBoxes([]);
      setRotateDeg(0);
      setFlipH(false);
      setFlipV(false);
    };
    img.src = url;
  };

  const renderComposite = useCallback(
    (targetCanvas: HTMLCanvasElement, includeGuideBoxes: boolean, showRaw = false) => {
      if (!imgEl) return;
      const swap = rotateDeg % 180 !== 0;
      const baseW = swap ? imgEl.naturalHeight : imgEl.naturalWidth;
      const baseH = swap ? imgEl.naturalWidth : imgEl.naturalHeight;

      const maxDim = includeGuideBoxes ? 1100 : 2400;
      const scale = Math.min(1, maxDim / Math.max(baseW, baseH));
      const drawW = Math.max(1, Math.round(baseW * scale));
      const drawH = Math.max(1, Math.round(baseH * scale));
      const pad = showRaw ? 0 : Math.round(borderPx * scale);

      targetCanvas.width = drawW + pad * 2;
      targetCanvas.height = drawH + pad * 2;
      const ctx = targetCanvas.getContext('2d')!;
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

      if (showRaw) {
        ctx.save();
        ctx.translate(drawW / 2, drawH / 2);
        ctx.rotate((rotateDeg * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        const rw = swap ? drawH : drawW;
        const rh = swap ? drawW : drawH;
        ctx.drawImage(imgEl, -rw / 2, -rh / 2, rw, rh);
        ctx.restore();
        return;
      }

      // Draw border frame background if requested
      if (pad > 0) {
        ctx.fillStyle = borderColor;
        ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
      } else if (outputFormat === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
      }

      // Render transformed base image onto offscreen canvas
      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = drawW;
      baseCanvas.height = drawH;
      const bctx = baseCanvas.getContext('2d')!;
      bctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
      bctx.save();
      bctx.translate(drawW / 2, drawH / 2);
      bctx.rotate((rotateDeg * Math.PI) / 180);
      bctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      const rw = swap ? drawH : drawW;
      const rh = swap ? drawW : drawH;
      bctx.drawImage(imgEl, -rw / 2, -rh / 2, rw, rh);
      bctx.restore();
      bctx.filter = 'none';

      // Optional crisp unsharp/sharpen filter pass
      if (sharpen > 0) {
        const amt = sharpen / 100;
        const imgData = bctx.getImageData(0, 0, drawW, drawH);
        const src = new Uint8ClampedArray(imgData.data);
        const dst = imgData.data;
        const stride = drawW * 4;
        for (let y = 1; y < drawH - 1; y++) {
          for (let x = 1; x < drawW - 1; x++) {
            const idx = y * stride + x * 4;
            for (let c = 0; c < 3; c++) {
              const center = src[idx + c];
              const neighbors =
                (src[idx - 4 + c] + src[idx + 4 + c] + src[idx - stride + c] + src[idx + stride + c]) * 0.25;
              dst[idx + c] = Math.min(255, Math.max(0, center + (center - neighbors) * amt * 1.8));
            }
          }
        }
        bctx.putImageData(imgData, 0, 0);
      }

      // Apply privacy redaction regions on baseCanvas
      const allBoxes = draftBox && includeGuideBoxes ? [...boxes, draftBox] : boxes;
      for (const box of allBoxes) {
        const bx = Math.max(0, Math.round(box.x * drawW));
        const by = Math.max(0, Math.round(box.y * drawH));
        const bw = Math.max(2, Math.round(box.w * drawW));
        const bh = Math.max(2, Math.round(box.h * drawH));
        if (bw <= 2 || bh <= 2) continue;

        if (box.style === 'censor') {
          bctx.fillStyle = '#0f172a';
          bctx.fillRect(bx, by, bw, bh);
        } else if (box.style === 'blur') {
          const regionCanvas = document.createElement('canvas');
          regionCanvas.width = bw;
          regionCanvas.height = bh;
          const rctx = regionCanvas.getContext('2d')!;
          rctx.filter = `blur(${Math.max(2, box.strength)}px)`;
          rctx.drawImage(baseCanvas, bx, by, bw, bh, 0, 0, bw, bh);
          bctx.drawImage(regionCanvas, bx, by);
        } else {
          // Mosaic Pixelate
          const block = Math.max(4, Math.round(box.strength * 0.8));
          const sw = Math.max(1, Math.round(bw / block));
          const sh = Math.max(1, Math.round(bh / block));
          const tiny = document.createElement('canvas');
          tiny.width = sw;
          tiny.height = sh;
          const tctx = tiny.getContext('2d')!;
          tctx.drawImage(baseCanvas, bx, by, bw, bh, 0, 0, sw, sh);
          bctx.save();
          bctx.imageSmoothingEnabled = false;
          bctx.drawImage(tiny, 0, 0, sw, sh, bx, by, bw, bh);
          bctx.restore();
        }
      }

      // Apply optional rounded corners clip around inner photo
      ctx.save();
      if (roundPct > 0) {
        const r = Math.min(drawW, drawH) * (roundPct / 100) * 0.5;
        ctx.beginPath();
        ctx.roundRect(pad, pad, drawW, drawH, r);
        ctx.clip();
      }
      ctx.drawImage(baseCanvas, pad, pad);
      ctx.restore();

      // Subtle visual dashed frame while dragging a new redaction region
      if (includeGuideBoxes && draftBox) {
        ctx.save();
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(
          pad + draftBox.x * drawW,
          pad + draftBox.y * drawH,
          draftBox.w * drawW,
          draftBox.h * drawH
        );
        ctx.restore();
      }
    },
    [
      imgEl,
      rotateDeg,
      flipH,
      flipV,
      borderPx,
      borderColor,
      outputFormat,
      brightness,
      contrast,
      saturation,
      sharpen,
      boxes,
      draftBox,
      roundPct,
    ]
  );

  useEffect(() => {
    if (canvasRef.current && imgEl) {
      renderComposite(canvasRef.current, true, compareOriginal);
    }
  }, [imgEl, compareOriginal, renderComposite]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    return {
      x: Math.min(1, Math.max(0, rx)),
      y: Math.min(1, Math.max(0, ry)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgEl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormalizedPoint(e);
    dragStartRef.current = pt;
    setDraftBox({
      id: 'draft',
      x: pt.x,
      y: pt.y,
      w: 0,
      h: 0,
      style: redactStyle,
      strength: redactStrength,
    });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current) return;
    const pt = toNormalizedPoint(e);
    const sx = dragStartRef.current.x;
    const sy = dragStartRef.current.y;
    setDraftBox({
      id: 'draft',
      x: Math.min(sx, pt.x),
      y: Math.min(sy, pt.y),
      w: Math.abs(pt.x - sx),
      h: Math.abs(pt.y - sy),
      style: redactStyle,
      strength: redactStrength,
    });
  };

  const onPointerUp = () => {
    if (draftBox && draftBox.w > 0.015 && draftBox.h > 0.015) {
      setBoxes((prev) => [
        ...prev,
        { ...draftBox, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ]);
    }
    dragStartRef.current = null;
    setDraftBox(null);
  };

  const buildFullResBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const exportCanvas = document.createElement('canvas');
      renderComposite(exportCanvas, false, false);
      exportCanvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export photo'));
        },
        outputFormat,
        0.92
      );
    });
  };

  const handleOpenPreview = async () => {
    if (!imgEl) return;
    const blob = await buildFullResBlob();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    setPreviewOpen(true);
  };

  const handleDownload = async () => {
    if (!imgEl) return;
    const blob = await buildFullResBlob();
    const ext = outputFormat === 'image/jpeg' ? 'jpg' : outputFormat === 'image/webp' ? 'webp' : 'png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(customFilename || `${origName}-edited`).trim()}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setSharpen(0);
    setRoundPct(0);
    setBorderPx(0);
    setRotateDeg(0);
    setFlipH(false);
    setFlipV(false);
    setBoxes([]);
  };

  const ext = outputFormat === 'image/jpeg' ? 'jpg' : outputFormat === 'image/webp' ? 'webp' : 'png';

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Photo Blur, Censor & Effects Studio" slug="photo-effects-studio" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Wand2 className="w-3.5 h-3.5" />
          <span>Blur Faces • Pixelate Censor • Round Corners • Border &amp; Sharpen</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Photo Blur, Censor &amp; Effects Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Drag over faces, license plates, or ID digits to blur/pixelate cleanly, sharpen contrast, round corners, or add borders 100% offline.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {!imgEl ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0]);
            }}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-10 text-center transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">Drop a photo here, or tap to upload</p>
            <p className="text-xs text-slate-500 mt-1">
              JPG, PNG, WebP • Draw multiple blur/pixelate/censor boxes directly on canvas
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Interactive Canvas Stage */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['blur', 'pixelate', 'censor'] as RedactStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setRedactStyle(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-all ${
                        redactStyle === st
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {st === 'pixelate' ? 'Pixelate Mosaic' : st === 'blur' ? 'Gaussian Blur' : 'Solid Censor'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBoxes((prev) => prev.slice(0, -1))}
                    disabled={boxes.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo Box</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => setCompareOriginal(true)}
                    onMouseUp={() => setCompareOriginal(false)}
                    onMouseLeave={() => setCompareOriginal(false)}
                    onTouchStart={() => setCompareOriginal(true)}
                    onTouchEnd={() => setCompareOriginal(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold select-none"
                  >
                    Hold: Original
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-indigo-600"
                  >
                    Change Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)] [background-size:20px_20px] p-2 sm:p-4 flex items-center justify-center overflow-hidden">
                <canvas
                  ref={canvasRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  className="max-w-full max-h-[520px] rounded-lg shadow-sm cursor-crosshair touch-none"
                />
              </div>
              <p className="text-[11px] text-slate-500 text-center font-medium">
                Tip: Drag directly over any face, phone number, or license plate to add a {redactStyle} region ({boxes.length} added).
              </p>
            </div>

            {/* Adjustments Sidebar */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Adjustments &amp; Frame
                </span>
                <button
                  type="button"
                  onClick={resetAdjustments}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Blur / Pixelate Intensity</span>
                    <span>{redactStrength}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={40}
                    value={redactStrength}
                    onChange={(e) => setRedactStrength(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Brightness</span>
                    <span>{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={150}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Contrast</span>
                    <span>{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={180}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Color Saturation (0% = B&amp;W)</span>
                    <span>{saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Crisp Sharpen / Unblur</span>
                    <span>{sharpen}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sharpen}
                    onChange={(e) => setSharpen(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>Round Corners (PNG/WebP)</span>
                    <span>{roundPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={roundPct}
                    onChange={(e) => setRoundPct(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 items-end">
                  <div className="col-span-2">
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>Border Padding</span>
                      <span>{borderPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={borderPx}
                      onChange={(e) => setBorderPx(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <input
                    type="color"
                    value={borderColor}
                    onChange={(e) => setBorderColor(e.target.value)}
                    aria-label="Border color"
                    className="w-full h-8 rounded-lg border border-slate-300 cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipH((v) => !v)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl border text-xs font-bold ${
                      flipH ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                    <span>Flip H</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipV((v) => !v)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl border text-xs font-bold ${
                      flipV ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <FlipVertical2 className="w-3.5 h-3.5" />
                    <span>Flip V</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Export Format</label>
                  <select
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                    aria-label="Export image format"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="image/png">PNG (Transparent Rounded Corners)</option>
                    <option value="image/jpeg">JPG (Compact Photo)</option>
                    <option value="image/webp">WebP (Smallest Modern)</option>
                  </select>
                </div>

                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension={ext}
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save Image</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Full-resolution local Canvas processing • Zero server uploads • No watermarks</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Edited Photo Preview"
        mediaType="image"
        previewUrl={previewUrl}
        filename={customFilename}
        extension={ext}
        transparentGrid={roundPct > 0 && outputFormat !== 'image/jpeg'}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
