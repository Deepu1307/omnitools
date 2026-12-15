'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { compressCanvasToTarget, formatFileBytes } from '@/lib/imageCompression';
import { PenTool, Type, Download, Eye, RotateCcw, Trash2, ShieldCheck, Copy, Check } from 'lucide-react';

interface Stroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

const FONT_STYLES = [
  { id: 'script', label: 'Classic Script', css: 'italic 700 68px Georgia, "Times New Roman", serif', previewClass: 'italic font-bold font-serif' },
  { id: 'editorial', label: 'Formal Serif', css: '600 60px "Palatino Linotype", Georgia, serif', previewClass: 'font-semibold font-serif' },
  { id: 'cursive', label: 'Brush Italic', css: 'italic 700 72px "Brush Script MT", "Segoe Script", cursive', previewClass: 'italic font-bold' },
  { id: 'calligraphy', label: 'Calligraphy Flow', css: 'italic 600 74px "Caveat", "Dancing Script", cursive', previewClass: 'italic font-semibold' },
  { id: 'royal', label: 'Executive Ink', css: 'italic 700 64px "Times New Roman", Georgia, serif', previewClass: 'italic font-bold font-serif tracking-wide' },
  { id: 'modern', label: 'Minimal Sans', css: 'italic 600 54px system-ui, -apple-system, sans-serif', previewClass: 'italic font-semibold font-sans' },
  { id: 'monogram', label: 'Bold Signature', css: '700 58px Impact, "Arial Black", sans-serif', previewClass: 'font-bold tracking-tight uppercase' },
  { id: 'tech', label: 'Architectural Mono', css: '600 48px "Courier New", monospace', previewClass: 'font-semibold font-mono' },
];

export default function SignatureMakerPage() {
  const [mode, setMode] = useState<'draw' | 'type'>('draw');
  const [inkColor, setInkColor] = useState<string>('#0f172a');
  const [penWidth, setPenWidth] = useState<number>(4);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [copied, setCopied] = useState(false);

  const [typedName, setTypedName] = useState<string>('Alex Morgan');
  const [fontStyleId, setFontStyleId] = useState<string>('cursive');

  const [transparentBg, setTransparentBg] = useState<boolean>(true);
  const [autoTrim, setAutoTrim] = useState<boolean>(true);
  const [maxKb, setMaxKb] = useState<number>(0);
  const [filenameBase, setFilenameBase] = useState<string>('digital-signature');
  const [printedName, setPrintedName] = useState<string>('');
  const [jobTitle, setJobTitle] = useState<string>('');
  const [previewState, setPreviewState] = useState<{ open: boolean; url: string | null; details: string; ext: 'png' | 'jpg' }>({
    open: false,
    url: null,
    details: '',
    ext: 'png',
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentStrokeRef = useRef<Stroke | null>(null);

  const redrawDrawCanvas = useCallback(
    (strokeList: Stroke[]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!transparentBg) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      for (const stroke of strokeList) {
        if (stroke.points.length === 0) continue;
        ctx.save();
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (stroke.points.length === 1) {
          ctx.beginPath();
          ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length - 1; i++) {
            const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
            const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
            ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
          }
          const last = stroke.points[stroke.points.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
    [transparentBg]
  );

  const drawTypedCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const fontCfg = FONT_STYLES.find((f) => f.id === fontStyleId) || FONT_STYLES[0];
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.font = fontCfg.css;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedName || 'Signature', canvas.width / 2, canvas.height / 2, canvas.width * 0.88);
    ctx.restore();
  }, [transparentBg, fontStyleId, inkColor, typedName]);

  useEffect(() => {
    if (mode === 'draw') redrawDrawCanvas(strokes);
    else drawTypedCanvas();
  }, [mode, strokes, redrawDrawCanvas, drawTypedCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return;
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    setIsDrawing(true);
    const pt = getCanvasPoint(e);
    currentStrokeRef.current = { color: inkColor, width: penWidth * 1.4, points: [pt] };
    redrawDrawCanvas([...strokes, currentStrokeRef.current]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || mode !== 'draw' || !currentStrokeRef.current) return;
    currentStrokeRef.current.points.push(getCanvasPoint(e));
    redrawDrawCanvas([...strokes, currentStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!isDrawing || !currentStrokeRef.current) return;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setIsDrawing(false);
    setStrokes((prev) => [...prev, finished]);
  };

  const buildTrimmedCanvas = (): HTMLCanvasElement => {
    const src = canvasRef.current!;
    const out = document.createElement('canvas');

    if (!autoTrim) {
      out.width = src.width;
      out.height = src.height;
      out.getContext('2d')!.drawImage(src, 0, 0);
      return out;
    }

    const sCtx = src.getContext('2d')!;
    const { data, width, height } = sCtx.getImageData(0, 0, src.width, src.height);
    let minX = width, minY = height, maxX = -1, maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const a = data[idx + 3];
        const isInk = transparentBg
          ? a > 12
          : data[idx] < 245 || data[idx + 1] < 245 || data[idx + 2] < 245;
        if (isInk) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      out.width = src.width;
      out.height = src.height;
      out.getContext('2d')!.drawImage(src, 0, 0);
      return out;
    }

    const pad = 28;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(src.width - sx, maxX - minX + pad * 2);
    const sh = Math.min(src.height - sy, maxY - minY + pad * 2);

    const hasBlock = printedName.trim() !== '' || jobTitle.trim() !== '';
    const extraHeight = hasBlock ? (printedName.trim() && jobTitle.trim() ? 64 : 40) : 0;

    out.width = Math.max(sw, hasBlock ? 320 : sw);
    out.height = sh + extraHeight;
    const oCtx = out.getContext('2d')!;
    if (!transparentBg) {
      oCtx.fillStyle = '#ffffff';
      oCtx.fillRect(0, 0, out.width, out.height);
    }
    const sigX = Math.round((out.width - sw) / 2);
    oCtx.drawImage(src, sx, sy, sw, sh, sigX, 0, sw, sh);

    if (hasBlock) {
      oCtx.strokeStyle = '#cbd5e1';
      oCtx.lineWidth = 1.5;
      oCtx.beginPath();
      oCtx.moveTo(24, sh + 4);
      oCtx.lineTo(out.width - 24, sh + 4);
      oCtx.stroke();

      oCtx.fillStyle = '#0f172a';
      oCtx.textAlign = 'center';
      let textY = sh + 26;
      if (printedName.trim()) {
        oCtx.font = 'bold 18px Inter, system-ui, sans-serif';
        oCtx.fillText(printedName.trim(), out.width / 2, textY);
        textY += 22;
      }
      if (jobTitle.trim()) {
        oCtx.fillStyle = '#475569';
        oCtx.font = '500 13px Inter, system-ui, sans-serif';
        oCtx.fillText(jobTitle.trim(), out.width / 2, textY);
      }
    }
    return out;
  };

  const exportSignature = async (openModal: boolean) => {
    const trimmed = buildTrimmedCanvas();
    const useJpeg = maxKb > 0 || !transparentBg;
    const res = await compressCanvasToTarget({
      source: trimmed,
      width: trimmed.width,
      height: trimmed.height,
      format: useJpeg ? 'image/jpeg' : 'image/png',
      qualityPct: 95,
      targetKb: maxKb > 0 ? maxKb : undefined,
    });
    const url = URL.createObjectURL(res.blob);
    const ext: 'png' | 'jpg' = res.usedFormat === 'image/png' ? 'png' : 'jpg';

    if (openModal) {
      setPreviewState({
        open: true,
        url,
        details: `${res.width} × ${res.height} px • ${formatFileBytes(res.blob.size)} (${ext.toUpperCase()})`,
        ext,
      });
      return;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase.trim() || 'digital-signature'}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Online Signature Maker (Draw or Type)" slug="signature-maker" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <PenTool className="w-3.5 h-3.5" />
          <span>Draw or Type • Auto-Trim Whitespace • Transparent PNG</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Online Signature Maker &amp; PNG Pad
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Draw a smooth digital signature with finger/mouse or generate a calligraphy style signature, trim margins, and download under 20KB or transparent PNG.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
        {/* Mode + Pen Options */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('draw')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                mode === 'draw' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Draw Signature</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('type')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                mode === 'type' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Type Signature</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { color: '#0f172a', label: 'Ink Black' },
              { color: '#1d4ed8', label: 'Royal Blue' },
              { color: '#4f46e5', label: 'Indigo' },
            ].map((c) => (
              <button
                key={c.color}
                type="button"
                onClick={() => setInkColor(c.color)}
                title={c.label}
                className={`w-6 h-6 rounded-full border-2 ${
                  inkColor === c.color ? 'border-slate-900 scale-110' : 'border-slate-200'
                }`}
                style={{ backgroundColor: c.color }}
              />
            ))}

            {mode === 'draw' && (
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <span>Stroke:</span>
                <input
                  type="range"
                  min={2}
                  max={8}
                  value={penWidth}
                  onChange={(e) => setPenWidth(Number(e.target.value))}
                  className="w-20 accent-indigo-600"
                />
              </div>
            )}
          </div>
        </div>

        {mode === 'type' && (
          <div className="space-y-3">
            <input
              type="text"
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder="Type your full name (preview 8 styles below)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FONT_STYLES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontStyleId(f.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    fontStyleId === f.id
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {f.label}
                  </span>
                  <span
                    style={{ color: inkColor }}
                    className={`block text-lg truncate ${f.previewClass}`}
                  >
                    {typedName.trim() || 'Alex Morgan'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Signature Pad Canvas */}
        <div
          className="relative rounded-2xl border-2 border-dashed border-slate-300 overflow-hidden"
          style={{
            backgroundImage: transparentBg
              ? 'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)'
              : undefined,
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            backgroundColor: '#ffffff',
          }}
        >
          <canvas
            ref={canvasRef}
            width={900}
            height={320}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`w-full h-56 sm:h-64 touch-none ${mode === 'draw' ? 'cursor-crosshair' : 'cursor-default'}`}
          />
          {mode === 'draw' && strokes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 font-semibold">
              Sign cleanly anywhere inside this pad using mouse, trackpad, or touch
            </div>
          )}
        </div>

        {mode === 'draw' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo Stroke</span>
            </button>
            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Pad</span>
            </button>
          </div>
        )}

        {/* Export Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 items-end">
          <FilenameInput
            value={filenameBase}
            onChange={setFilenameBase}
            extension={maxKb > 0 || !transparentBg ? 'jpg' : 'png'}
            label="Output Filename"
          />

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Portal Size Limit
            </label>
            <select
              value={maxKb}
              onChange={(e) => setMaxKb(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value={0}>HQ Original (No Limit)</option>
              <option value={20}>Under 20 KB (Exam Portals)</option>
              <option value={50}>Under 50 KB</option>
              <option value={100}>Under 100 KB</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3 py-2 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={transparentBg && maxKb === 0}
                disabled={maxKb > 0}
                onChange={(e) => setTransparentBg(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Transparent PNG</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={autoTrim}
                onChange={(e) => setAutoTrim(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Auto-Trim</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Printed Name (optional signature block)
            </label>
            <input
              type="text"
              placeholder="e.g. Alex Rivera"
              value={printedName}
              onChange={(e) => setPrintedName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Title / Company (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Managing Director, Acme Corp"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => exportSignature(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Signature</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const out = buildTrimmedCanvas();
              out.toBlob(async (blob) => {
                if (!blob) return;
                try {
                  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                } catch {
                  // fallback silently if browser blocks clipboard image write
                }
              }, 'image/png');
            }}
            className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Signature'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportSignature(false)}
            className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download Signature</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% browser-rendered signature. Nothing is uploaded or saved remotely.</span>
        </p>
      </div>

      <OutputPreviewModal
        isOpen={previewState.open}
        onClose={() => setPreviewState((s) => ({ ...s, open: false }))}
        title="Signature Export Preview"
        mediaType="image"
        previewUrl={previewState.url}
        filename={filenameBase}
        extension={previewState.ext}
        onFilenameChange={setFilenameBase}
        onDownload={() => {
          if (!previewState.url) return;
          const a = document.createElement('a');
          a.href = previewState.url;
          a.download = `${filenameBase.trim() || 'digital-signature'}.${previewState.ext}`;
          a.click();
        }}
        details={previewState.details}
      />

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
