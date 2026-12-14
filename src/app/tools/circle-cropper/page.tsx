'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { formatFileBytes } from '@/lib/imageCompression';
import { Circle, Upload, Download, Eye, Sparkles, ShieldCheck } from 'lucide-react';

function makeSampleAvatarUrl(): string {
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 800;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 800, 800);
  grad.addColorStop(0, '#4f46e5');
  grad.addColorStop(1, '#06b6d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 800, 800);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(400, 310, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(190, 480, 420, 320, 90);
  ctx.fill();
  return c.toDataURL('image/png');
}

export default function CircleCropperPage() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.05);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [outputPx, setOutputPx] = useState<number>(800);
  const [borderWidth, setBorderWidth] = useState<number>(12);
  const [borderColor, setBorderColor] = useState<string>('#4f46e5');
  const [filenameBase, setFilenameBase] = useState<string>('circle-avatar');
  const [previewState, setPreviewState] = useState<{ open: boolean; url: string | null; details: string }>({
    open: false,
    url: null,
    details: '',
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadSrc = (src: string, title = 'circle-avatar') => {
    const image = new window.Image();
    image.onload = () => {
      setImg(image);
      setZoom(1.05);
      setPanX(0);
      setPanY(0);
      setFilenameBase(title);
    };
    image.src = src;
  };

  const handleUpload = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const clean = file.name.replace(/\.[^.]+$/, '') || 'avatar';
    const reader = new FileReader();
    reader.onload = () => loadSrc(String(reader.result), `${clean}-circle`);
    reader.readAsDataURL(file);
  };

  const drawCircleCrop = useCallback(
    (canvas: HTMLCanvasElement, size: number) => {
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, size, size);

      const radius = size / 2;
      const innerRadius = Math.max(10, radius - borderWidth * (size / 800));

      ctx.save();
      ctx.beginPath();
      ctx.arc(radius, radius, innerRadius, 0, Math.PI * 2);
      ctx.clip();

      if (img) {
        const baseScale = Math.max(size / img.width, size / img.height);
        const drawW = img.width * baseScale * zoom;
        const drawH = img.height * baseScale * zoom;
        const x = radius + (panX / 100) * radius - drawW / 2;
        const y = radius + (panY / 100) * radius - drawH / 2;
        ctx.drawImage(img, x, y, drawW, drawH);
      }
      ctx.restore();

      if (borderWidth > 0) {
        const ring = borderWidth * (size / 800);
        ctx.save();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = ring;
        ctx.beginPath();
        ctx.arc(radius, radius, radius - ring / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    },
    [img, zoom, panX, panY, borderWidth, borderColor]
  );

  useEffect(() => {
    if (canvasRef.current && img) {
      drawCircleCrop(canvasRef.current, 600);
    }
  }, [img, drawCircleCrop]);

  const exportOutput = (openModal: boolean) => {
    if (!img) return;
    const out = document.createElement('canvas');
    drawCircleCrop(out, outputPx);
    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const details = `${outputPx} × ${outputPx} px Transparent PNG • ${formatFileBytes(blob.size)}`;
      if (openModal) {
        setPreviewState({ open: true, url, details });
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filenameBase.trim() || 'circle-avatar'}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Circle Image Cropper & Avatar Maker" slug="circle-cropper" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 mb-3">
          <Circle className="w-3.5 h-3.5" />
          <span>Transparent PNG Corners • Optional Ring Border • Zoom &amp; Pan</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Circle Image Cropper &amp; Profile Avatar Maker
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Crop portraits or logos into clean round transparent PNG avatars for LinkedIn, GitHub, YouTube, Discord, and resumes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="flex-1 cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 p-4 text-center flex items-center justify-center gap-2">
              <Upload className="w-5 h-5 text-indigo-600" />
              <span className="text-xs font-bold text-slate-800">{img ? 'Change Photo' : 'Upload Photo / Logo'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
            </label>
            <button
              type="button"
              onClick={() => loadSrc(makeSampleAvatarUrl(), 'sample-circle-avatar')}
              className="px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Sample Avatar</span>
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Zoom</span>
                <span>{Math.round(zoom * 100)}%</span>
              </div>
              <input type="range" min={0.6} max={2.8} step={0.02} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Horizontal Pan</span>
                  <span>{panX}%</span>
                </div>
                <input type="range" min={-60} max={60} value={panX} onChange={(e) => setPanX(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Vertical Pan</span>
                  <span>{panY}%</span>
                </div>
                <input type="range" min={-60} max={60} value={panY} onChange={(e) => setPanY(Number(e.target.value))} className="w-full accent-indigo-600" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Ring Border</span>
                <span>{borderWidth}px</span>
              </div>
              <input type="range" min={0} max={40} step={2} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Ring Color</label>
              <div className="flex items-center gap-2">
                {['#4f46e5', '#0f172a', '#ffffff', '#10b981'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBorderColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ${borderColor === c ? 'border-slate-900 scale-110' : 'border-slate-300'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="w-7 h-7 rounded border border-slate-300 cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 items-end">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Output Resolution
              </label>
              <select
                value={outputPx}
                onChange={(e) => setOutputPx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value={400}>400 × 400 px</option>
                <option value={800}>800 × 800 px</option>
                <option value={1024}>1024 × 1024 px</option>
              </select>
            </div>
            <FilenameInput value={filenameBase} onChange={setFilenameBase} extension="png" label="Output Filename" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!img}
              onClick={() => exportOutput(true)}
              className="py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 disabled:opacity-40 text-indigo-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>Preview PNG</span>
            </button>
            <button
              type="button"
              disabled={!img}
              onClick={() => exportOutput(false)}
              className="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
          </div>
        </div>

        <div
          className="lg:col-span-6 rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col items-center justify-center min-h-[380px]"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)',
            backgroundSize: '20px 20px',
            backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            backgroundColor: '#ffffff',
          }}
        >
          {img ? (
            <canvas ref={canvasRef} className="w-64 h-64 sm:w-80 sm:h-80 object-contain" />
          ) : (
            <div className="text-center text-slate-400 space-y-2">
              <Circle className="w-12 h-12 mx-auto opacity-40" />
              <p className="text-xs font-semibold">Upload an image or click Try Sample Avatar</p>
            </div>
          )}
          <p className="text-[11px] text-slate-500 bg-white/90 px-3 py-1 rounded-full flex items-center gap-1.5 mt-5 shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Transparent PNG corners generated 100% locally.</span>
          </p>
        </div>
      </div>

      <OutputPreviewModal
        isOpen={previewState.open}
        onClose={() => setPreviewState((s) => ({ ...s, open: false }))}
        title="Circle Avatar Preview"
        mediaType="image"
        previewUrl={previewState.url}
        filename={filenameBase}
        extension="png"
        onFilenameChange={setFilenameBase}
        onDownload={() => {
          if (!previewState.url) return;
          const a = document.createElement('a');
          a.href = previewState.url;
          a.download = `${filenameBase.trim() || 'circle-avatar'}.png`;
          a.click();
        }}
        details={previewState.details}
      />

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
