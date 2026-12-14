'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { compressCanvasToTarget, formatFileBytes } from '@/lib/imageCompression';
import { Upload, Download, Eye, Layers, Sparkles, ShieldCheck } from 'lucide-react';

function makeSampleImg(kind: 'photo' | 'sign'): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const c = document.createElement('canvas');
    c.width = kind === 'photo' ? 400 : 400;
    c.height = kind === 'photo' ? 480 : 140;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = kind === 'photo' ? '#eff6ff' : '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    if (kind === 'photo') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(200, 170, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(200, 185, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(75, 270, 250, 210, 40);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(45, 95);
      ctx.bezierCurveTo(95, 20, 130, 110, 175, 55);
      ctx.bezierCurveTo(210, 20, 240, 105, 345, 70);
      ctx.stroke();
    }
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.src = c.toDataURL('image/png');
  });
}

export default function PhotoSignatureMergerPage() {
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  const [signImg, setSignImg] = useState<HTMLImageElement | null>(null);
  const [layoutMode, setLayoutMode] = useState<'vertical' | 'horizontal'>('vertical');
  const [gapPx, setGapPx] = useState<number>(16);
  const [showBorders, setShowBorders] = useState<boolean>(true);
  const [targetKb, setTargetKb] = useState<number>(100);
  const [filenameBase, setFilenameBase] = useState<string>('photo-with-signature');
  const [outputStats, setOutputStats] = useState<string>('');
  const [previewState, setPreviewState] = useState<{ open: boolean; url: string | null; details: string }>({
    open: false,
    url: null,
    details: '',
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFileToImage = (file: File, setter: (img: HTMLImageElement) => void) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => setter(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const renderComposite = useCallback((): HTMLCanvasElement | null => {
    const canvas = canvasRef.current;
    if (!canvas || !photoImg || !signImg) return null;

    const pad = 24;
    if (layoutMode === 'vertical') {
      const targetW = 450;
      const photoH = Math.round(targetW * (photoImg.height / photoImg.width));
      const signH = Math.max(90, Math.round(targetW * (signImg.height / signImg.width)));
      canvas.width = targetW + pad * 2;
      canvas.height = photoH + signH + gapPx + pad * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(photoImg, pad, pad, targetW, photoH);
      ctx.drawImage(signImg, pad, pad + photoH + gapPx, targetW, signH);

      if (showBorders) {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, targetW, photoH);
        ctx.strokeRect(pad, pad + photoH + gapPx, targetW, signH);
      }
    } else {
      const targetH = 380;
      const photoW = Math.round(targetH * (photoImg.width / photoImg.height));
      const signW = Math.round(targetH * 0.9);
      const signDrawH = Math.min(targetH, Math.round(signW * (signImg.height / signImg.width)));
      canvas.width = photoW + signW + gapPx + pad * 2;
      canvas.height = targetH + pad * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(photoImg, pad, pad, photoW, targetH);
      const signY = pad + Math.round((targetH - signDrawH) / 2);
      ctx.drawImage(signImg, pad + photoW + gapPx, signY, signW, signDrawH);

      if (showBorders) {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(pad, pad, photoW, targetH);
        ctx.strokeRect(pad + photoW + gapPx, pad, signW, targetH);
      }
    }
    return canvas;
  }, [photoImg, signImg, layoutMode, gapPx, showBorders]);

  useEffect(() => {
    renderComposite();
  }, [renderComposite]);

  const handleExport = async (openModal: boolean) => {
    const canvas = renderComposite();
    if (!canvas) return;
    const res = await compressCanvasToTarget({
      source: canvas,
      width: canvas.width,
      height: canvas.height,
      format: targetKb > 0 ? 'image/jpeg' : 'image/png',
      qualityPct: 92,
      targetKb: targetKb > 0 ? targetKb : undefined,
    });
    const url = URL.createObjectURL(res.blob);
    const details = `${res.width} × ${res.height} px • ${formatFileBytes(res.blob.size)}`;
    setOutputStats(details);

    if (openModal) {
      setPreviewState({ open: true, url, details });
      return;
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase.trim() || 'photo-with-signature'}.${targetKb > 0 ? 'jpg' : 'png'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLoadSamples = async () => {
    const [p, s] = await Promise.all([makeSampleImg('photo'), makeSampleImg('sign')]);
    setPhotoImg(p);
    setSignImg(s);
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Merge Photo & Signature Online" slug="photo-signature-merger" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Layers className="w-3.5 h-3.5" />
          <span>Vertical or Side-by-Side • Target KB Limit • Portal Ready</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Merge Photo &amp; Signature in One Image
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Join your passport photo and handwritten signature vertically or horizontally with customizable spacing, borders, and exact 50KB/100KB export limits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <label className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 p-4 text-center space-y-1">
              <Upload className="w-5 h-5 text-indigo-600 mx-auto" />
              <span className="text-xs font-bold text-slate-800 block">
                {photoImg ? 'Change Photo' : '1. Upload Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && loadFileToImage(e.target.files[0], setPhotoImg)}
              />
            </label>

            <label className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 p-4 text-center space-y-1">
              <Upload className="w-5 h-5 text-emerald-600 mx-auto" />
              <span className="text-xs font-bold text-slate-800 block">
                {signImg ? 'Change Sign' : '2. Upload Signature'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && loadFileToImage(e.target.files[0], setSignImg)}
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleLoadSamples}
            className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Try Sample Photo &amp; Signature</span>
          </button>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setLayoutMode('vertical')}
                className={`py-2 rounded-lg text-xs font-bold ${
                  layoutMode === 'vertical' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Photo Above Sign
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('horizontal')}
                className={`py-2 rounded-lg text-xs font-bold ${
                  layoutMode === 'horizontal' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Side-by-Side
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Spacing Gap</span>
                <span>{gapPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={48}
                value={gapPx}
                onChange={(e) => setGapPx(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showBorders}
                onChange={(e) => setShowBorders(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>Draw clean frame borders</span>
            </label>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Target File Size Limit
              </label>
              <select
                value={targetKb}
                onChange={(e) => setTargetKb(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value={50}>Under 50 KB (JPG)</option>
                <option value={100}>Under 100 KB (JPG)</option>
                <option value={200}>Under 200 KB (JPG)</option>
                <option value={0}>HQ Unlimited (PNG)</option>
              </select>
            </div>

            <FilenameInput
              value={filenameBase}
              onChange={setFilenameBase}
              extension={targetKb > 0 ? 'jpg' : 'png'}
              label="Output Filename"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!photoImg || !signImg}
              onClick={() => handleExport(true)}
              className="py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 disabled:opacity-40 text-indigo-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>
            <button
              type="button"
              disabled={!photoImg || !signImg}
              onClick={() => handleExport(false)}
              className="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </button>
          </div>
          {outputStats && <p className="text-[11px] text-emerald-700 font-bold text-center">Last export: {outputStats}</p>}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col items-center justify-center min-h-[360px]">
          {photoImg && signImg ? (
            <canvas ref={canvasRef} className="max-h-[460px] max-w-full w-auto h-auto rounded-xl border border-slate-200 shadow" />
          ) : (
            <div className="text-center space-y-2 text-slate-400">
              <Layers className="w-10 h-10 mx-auto opacity-50" />
              <p className="text-xs font-semibold">Upload both a photo and signature (or click Try Sample) to preview merged output</p>
            </div>
          )}
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Merged locally inside your browser. Zero uploads.</span>
          </p>
        </div>
      </div>

      <OutputPreviewModal
        isOpen={previewState.open}
        onClose={() => setPreviewState((s) => ({ ...s, open: false }))}
        title="Merged Photo & Signature Preview"
        mediaType="image"
        previewUrl={previewState.url}
        filename={filenameBase}
        extension={targetKb > 0 ? 'jpg' : 'png'}
        onFilenameChange={setFilenameBase}
        onDownload={() => {
          if (!previewState.url) return;
          const a = document.createElement('a');
          a.href = previewState.url;
          a.download = `${filenameBase.trim() || 'photo-with-signature'}.${targetKb > 0 ? 'jpg' : 'png'}`;
          a.click();
        }}
        details={previewState.details}
      />

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
