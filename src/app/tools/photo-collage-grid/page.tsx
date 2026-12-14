'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  LayoutGrid,
  Upload,
  Download,
  Eye,
  Trash2,
  ArrowUp,
  ArrowDown,
  Archive,
  ShieldCheck,
  Scissors,
  Rows3,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { buildZipBlob } from '@/lib/zipBuilder';

type StudioMode = 'collage' | 'stitch' | 'grid_split';
type CollageLayout = '2x1' | '1x2' | '2x2' | '3x1' | '3x2' | '3x3' | 'hero_1_2';
type AspectPreset = '1:1' | '4:5' | '16:9' | 'a4';
type SplitPreset = '3x3' | '3x2' | '3x1' | '2x2';

interface LoadedPhoto {
  id: string;
  name: string;
  url: string;
  img: HTMLImageElement;
}

const ASPECT_DIMENSIONS: Record<AspectPreset, { w: number; h: number; label: string }> = {
  '1:1': { w: 1200, h: 1200, label: '1:1 Square' },
  '4:5': { w: 1080, h: 1350, label: '4:5 Portrait' },
  '16:9': { w: 1600, h: 900, label: '16:9 Wide' },
  a4: { w: 1240, h: 1754, label: 'A4 Print' },
};

const COLLAGE_SLOTS: Record<CollageLayout, { label: string; cols: number; rows: number; maxPhotos: number }> = {
  '2x1': { label: '2 Columns (Side by Side)', cols: 2, rows: 1, maxPhotos: 2 },
  '1x2': { label: '2 Rows (Top / Bottom)', cols: 1, rows: 2, maxPhotos: 2 },
  '2x2': { label: '2×2 Classic Quad', cols: 2, rows: 2, maxPhotos: 4 },
  '3x1': { label: '3 Columns Strip', cols: 3, rows: 1, maxPhotos: 3 },
  '3x2': { label: '3×2 Six-Tile Grid', cols: 3, rows: 2, maxPhotos: 6 },
  '3x3': { label: '3×3 Nine-Photo Grid', cols: 3, rows: 3, maxPhotos: 9 },
  hero_1_2: { label: '1 Hero + 2 Side Tiles', cols: 2, rows: 2, maxPhotos: 3 },
};

const SPLIT_DIMS: Record<SplitPreset, { cols: number; rows: number; label: string }> = {
  '3x3': { cols: 3, rows: 3, label: '3×3 Instagram Grid (9 tiles)' },
  '3x2': { cols: 3, rows: 2, label: '3×2 Profile Grid (6 tiles)' },
  '3x1': { cols: 3, rows: 1, label: '3×1 Panorama Carousel (3 tiles)' },
  '2x2': { cols: 2, rows: 2, label: '2×2 Quad Split (4 tiles)' },
};

const FAQS = [
  {
    q: 'Do my photos stay completely private when making collages or grids?',
    a: 'Yes. Everything draws inside an offline HTML5 Canvas right inside your browser—zero images leave your phone or computer.',
  },
  {
    q: 'In what order should I post 3x3 Instagram Grid slices?',
    a: 'Instagram shows your newest upload at the top-left of your profile, so post slices in reverse order (from slice-09 down to slice-01) or left-to-right for 3x1 carousels.',
  },
];

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  if (radius > 0) {
    ctx.roundRect(dx, dy, dw, dh, radius);
  } else {
    ctx.rect(dx, dy, dw, dh);
  }
  ctx.clip();

  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const srcRatio = sw / sh;
  const dstRatio = dw / dh;
  let sx = 0,
    sy = 0,
    cw = sw,
    ch = sh;
  if (srcRatio > dstRatio) {
    cw = sh * dstRatio;
    sx = (sw - cw) / 2;
  } else {
    ch = sw / dstRatio;
    sy = (sh - ch) / 2;
  }
  ctx.drawImage(img, sx, sy, cw, ch, dx, dy, dw, dh);
  ctx.restore();
}

export default function PhotoCollageGridPage() {
  const [mode, setMode] = useState<StudioMode>('collage');
  const [photos, setPhotos] = useState<LoadedPhoto[]>([]);

  // Collage state
  const [layout, setLayout] = useState<CollageLayout>('2x2');
  const [aspect, setAspect] = useState<AspectPreset>('1:1');
  const [gapPx, setGapPx] = useState<number>(16);
  const [radiusPx, setRadiusPx] = useState<number>(12);
  const [bgColor, setBgColor] = useState<string>('#ffffff');

  // Stitch state
  const [stitchDir, setStitchDir] = useState<'vertical' | 'horizontal'>('vertical');

  // Grid Split state
  const [splitPreset, setSplitPreset] = useState<SplitPreset>('3x3');

  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [customFilename, setCustomFilename] = useState<string>('localkit-collage');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const loaded = await Promise.all(
      valid.map(
        (f) =>
          new Promise<LoadedPhoto>((resolve, reject) => {
            const url = URL.createObjectURL(f);
            const img = new Image();
            img.onload = () =>
              resolve({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                name: f.name,
                url,
                img,
              });
            img.onerror = () => {
              URL.revokeObjectURL(url);
              reject(new Error(`Unable to load ${f.name}`));
            };
            img.src = url;
          })
      )
    );

    if (mode === 'grid_split') {
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([loaded[0]]);
    } else {
      setPhotos((prev) => [...prev, ...loaded]);
    }
  };

  const renderCanvas = useCallback(
    (canvas: HTMLCanvasElement, showSplitGuides: boolean) => {
      if (photos.length === 0) return;
      const ctx = canvas.getContext('2d')!;

      if (mode === 'collage') {
        const dims = ASPECT_DIMENSIONS[aspect];
        canvas.width = dims.w;
        canvas.height = dims.h;
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, dims.w, dims.h);

        const cfg = COLLAGE_SLOTS[layout];
        const pad = gapPx;
        const innerW = dims.w - pad * 2;
        const innerH = dims.h - pad * 2;

        if (layout === 'hero_1_2') {
          const leftW = Math.round((innerW - gapPx) * 0.55);
          const rightW = innerW - gapPx - leftW;
          const halfH = Math.round((innerH - gapPx) / 2);
          if (photos[0]) drawCoverImage(ctx, photos[0].img, pad, pad, leftW, innerH, radiusPx);
          if (photos[1]) drawCoverImage(ctx, photos[1].img, pad + leftW + gapPx, pad, rightW, halfH, radiusPx);
          if (photos[2]) {
            drawCoverImage(
              ctx,
              photos[2].img,
              pad + leftW + gapPx,
              pad + halfH + gapPx,
              rightW,
              innerH - halfH - gapPx,
              radiusPx
            );
          }
          return;
        }

        const cellW = (innerW - gapPx * (cfg.cols - 1)) / cfg.cols;
        const cellH = (innerH - gapPx * (cfg.rows - 1)) / cfg.rows;
        for (let r = 0; r < cfg.rows; r++) {
          for (let c = 0; c < cfg.cols; c++) {
            const idx = r * cfg.cols + c;
            const photo = photos[idx];
            const x = pad + c * (cellW + gapPx);
            const y = pad + r * (cellH + gapPx);
            if (photo) {
              drawCoverImage(ctx, photo.img, x, y, cellW, cellH, radiusPx);
            } else {
              ctx.save();
              ctx.fillStyle = 'rgba(148,163,184,0.16)';
              ctx.beginPath();
              ctx.roundRect(x, y, cellW, cellH, radiusPx);
              ctx.fill();
              ctx.restore();
            }
          }
        }
        return;
      }

      if (mode === 'stitch') {
        if (stitchDir === 'vertical') {
          const targetW = Math.min(1600, Math.max(...photos.map((p) => p.img.naturalWidth || 800)));
          const scaledHeights = photos.map((p) => {
            const iw = p.img.naturalWidth || 800;
            const ih = p.img.naturalHeight || 600;
            return Math.round((ih * targetW) / iw);
          });
          const totalH =
            scaledHeights.reduce((s, h) => s + h, 0) + gapPx * Math.max(0, photos.length - 1) + gapPx * 2;
          canvas.width = targetW + gapPx * 2;
          canvas.height = Math.max(100, totalH);
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          let curY = gapPx;
          photos.forEach((p, idx) => {
            drawCoverImage(ctx, p.img, gapPx, curY, targetW, scaledHeights[idx], radiusPx);
            curY += scaledHeights[idx] + gapPx;
          });
        } else {
          const targetH = Math.min(1400, Math.max(...photos.map((p) => p.img.naturalHeight || 800)));
          const scaledWidths = photos.map((p) => {
            const iw = p.img.naturalWidth || 800;
            const ih = p.img.naturalHeight || 600;
            return Math.round((iw * targetH) / ih);
          });
          const totalW =
            scaledWidths.reduce((s, w) => s + w, 0) + gapPx * Math.max(0, photos.length - 1) + gapPx * 2;
          canvas.width = Math.max(100, totalW);
          canvas.height = targetH + gapPx * 2;
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          let curX = gapPx;
          photos.forEach((p, idx) => {
            drawCoverImage(ctx, p.img, curX, gapPx, scaledWidths[idx], targetH, radiusPx);
            curX += scaledWidths[idx] + gapPx;
          });
        }
        return;
      }

      // Grid Splitter preview
      const mainImg = photos[0].img;
      const w = mainImg.naturalWidth || mainImg.width;
      const h = mainImg.naturalHeight || mainImg.height;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(mainImg, 0, 0, w, h);

      if (showSplitGuides) {
        const cfg = SPLIT_DIMS[splitPreset];
        const cellW = w / cfg.cols;
        const cellH = h / cfg.rows;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(3, Math.round(w / 220));
        for (let c = 1; c < cfg.cols; c++) {
          ctx.beginPath();
          ctx.moveTo(c * cellW, 0);
          ctx.lineTo(c * cellW, h);
          ctx.stroke();
        }
        for (let r = 1; r < cfg.rows; r++) {
          ctx.beginPath();
          ctx.moveTo(0, r * cellH);
          ctx.lineTo(w, r * cellH);
          ctx.stroke();
        }
        const fontSize = Math.max(24, Math.round(Math.min(cellW, cellH) * 0.2));
        ctx.font = `800 ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let r = 0; r < cfg.rows; r++) {
          for (let c = 0; c < cfg.cols; c++) {
            const num = r * cfg.cols + c + 1;
            const cx = (c + 0.5) * cellW;
            const cy = (r + 0.5) * cellH;
            ctx.fillStyle = 'rgba(15,23,42,0.65)';
            ctx.beginPath();
            ctx.arc(cx, cy, fontSize * 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(String(num), cx, cy);
          }
        }
        ctx.restore();
      }
    },
    [photos, mode, aspect, bgColor, layout, gapPx, radiusPx, stitchDir, splitPreset]
  );

  useEffect(() => {
    if (canvasRef.current && photos.length > 0) {
      renderCanvas(canvasRef.current, true);
    }
  }, [photos, renderCanvas]);

  const buildSingleCompositeBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const c = document.createElement('canvas');
      renderCanvas(c, false);
      c.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Export failed'));
        },
        exportFormat,
        0.93
      );
    });
  };

  const handlePreview = async () => {
    if (photos.length === 0) return;
    const blob = await buildSingleCompositeBlob();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    setPreviewOpen(true);
  };

  const handleDownloadComposite = async () => {
    if (photos.length === 0) return;
    if (mode === 'grid_split') {
      await handleDownloadSplitZip();
      return;
    }
    const blob = await buildSingleCompositeBlob();
    const ext = exportFormat === 'image/jpeg' ? 'jpg' : 'png';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(customFilename || 'localkit-collage').trim()}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadSplitZip = async () => {
    if (photos.length === 0) return;
    const img = photos[0].img;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const cfg = SPLIT_DIMS[splitPreset];
    const cellW = Math.floor(w / cfg.cols);
    const cellH = Math.floor(h / cfg.rows);
    const ext = exportFormat === 'image/jpeg' ? 'jpg' : 'png';
    const base = (customFilename || 'grid-slice').trim();

    const entries: { filename: string; data: Uint8Array }[] = [];
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const idx = r * cfg.cols + c + 1;
        const tile = document.createElement('canvas');
        tile.width = cellW;
        tile.height = cellH;
        const tctx = tile.getContext('2d')!;
        if (exportFormat === 'image/jpeg') {
          tctx.fillStyle = '#ffffff';
          tctx.fillRect(0, 0, cellW, cellH);
        }
        tctx.drawImage(img, c * cellW, r * cellH, cellW, cellH, 0, 0, cellW, cellH);
        const blob = await new Promise<Blob>((resolve, reject) =>
          tile.toBlob((b) => (b ? resolve(b) : reject(new Error('Tile failed'))), exportFormat, 0.94)
        );
        entries.push({
          filename: `${base}-${String(idx).padStart(2, '0')}.${ext}`,
          data: new Uint8Array(await blob.arrayBuffer()),
        });
      }
    }
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${base}-${splitPreset}-tiles.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= photos.length) return;
    setPhotos((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found) URL.revokeObjectURL(found.url);
      return prev.filter((p) => p.id !== id);
    });
  };

  const ext = exportFormat === 'image/jpeg' ? 'jpg' : 'png';

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Photo Collage, Joiner & Grid Splitter" slug="photo-collage-grid" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Collage Grids • Join Screenshots • Instagram 3×3 / Carousel Splitter</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Photo Collage, Image Joiner &amp; Grid Splitter
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Combine photos into crisp collages, stitch receipts/screenshots vertically or horizontally, or split banners into numbered 3×3 ZIP tiles.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* 3 Studio Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { id: 'collage', label: 'Photo Collage Grid', icon: LayoutGrid },
            { id: 'stitch', label: 'Join Images Vertically / Horiz.', icon: Rows3 },
            { id: 'grid_split', label: 'Instagram 3×3 & Carousel Split', icon: Scissors },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id as StudioMode);
                  setCustomFilename(
                    tab.id === 'grid_split'
                      ? 'grid-slice'
                      : tab.id === 'stitch'
                      ? 'joined-images'
                      : 'localkit-collage'
                  );
                }}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Upload Bar */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-5 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple={mode !== 'grid_split'}
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-2">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {mode === 'grid_split'
              ? 'Drop 1 photo or panorama to slice into grid tiles'
              : 'Drop multiple photos here (or tap to add more)'}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {photos.length > 0 ? `${photos.length} image${photos.length === 1 ? '' : 's'} loaded` : '100% browser rendering • Zero watermarks'}
          </p>
        </div>

        {photos.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Live Preview */}
            <div className="lg:col-span-2 space-y-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-100 p-3 flex items-center justify-center overflow-hidden">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[540px] rounded-xl shadow-sm bg-white"
                />
              </div>

              {/* Photo Order Strip */}
              {mode !== 'grid_split' && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700">Photo Order ({photos.length})</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {photos.map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <img src={p.url} alt={p.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-slate-700 truncate">#{idx + 1}</p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move photo earlier"
                            className="p-1 rounded text-slate-500 hover:bg-white disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePhoto(idx, 1)}
                            disabled={idx === photos.length - 1}
                            aria-label="Move photo later"
                            className="p-1 rounded text-slate-500 hover:bg-white disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(p.id)}
                            aria-label="Remove photo"
                            className="p-1 rounded text-rose-500 hover:bg-white"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Settings Sidebar */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-4 h-fit">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Layout &amp; Export
              </h2>

              {mode === 'collage' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Grid Layout</label>
                    <select
                      value={layout}
                      onChange={(e) => setLayout(e.target.value as CollageLayout)}
                      aria-label="Collage layout"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                    >
                      {Object.entries(COLLAGE_SLOTS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Canvas Aspect Ratio</label>
                    <select
                      value={aspect}
                      onChange={(e) => setAspect(e.target.value as AspectPreset)}
                      aria-label="Canvas aspect ratio"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                    >
                      {Object.entries(ASPECT_DIMENSIONS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label} ({v.w}×{v.h})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {mode === 'stitch' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Join Direction</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setStitchDir('vertical')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                        stitchDir === 'vertical'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Vertical ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => setStitchDir('horizontal')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                        stitchDir === 'horizontal'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Horizontal →
                    </button>
                  </div>
                </div>
              )}

              {mode === 'grid_split' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Grid Split Style</label>
                  <select
                    value={splitPreset}
                    onChange={(e) => setSplitPreset(e.target.value as SplitPreset)}
                    aria-label="Grid split style"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    {Object.entries(SPLIT_DIMS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {mode !== 'grid_split' && (
                <>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>Spacing Gap</span>
                      <span>{gapPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={gapPx}
                      onChange={(e) => setGapPx(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-600">
                      <span>Tile Corner Radius</span>
                      <span>{radiusPx}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={radiusPx}
                      onChange={(e) => setRadiusPx(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Background Color</label>
                    <div className="flex items-center gap-2">
                      {['#ffffff', '#0f172a', '#f1f5f9', '#fef3c7'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setBgColor(col)}
                          style={{ backgroundColor: col }}
                          aria-label={`Set background ${col}`}
                          className={`w-7 h-7 rounded-lg border ${
                            bgColor === col ? 'ring-2 ring-indigo-600 border-indigo-600' : 'border-slate-300'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        aria-label="Custom background color"
                        className="w-9 h-7 rounded-lg border border-slate-300 cursor-pointer"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Format</label>
                  <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as 'image/png' | 'image/jpeg')}
                    aria-label="Export format"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="image/png">PNG (Lossless Crisp)</option>
                    <option value="image/jpeg">JPG (Compact Shareable)</option>
                  </select>
                </div>

                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension={mode === 'grid_split' ? 'zip' : ext}
                />

                <div className="flex gap-2">
                  {mode !== 'grid_split' && (
                    <button
                      type="button"
                      onClick={handlePreview}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadComposite}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                  >
                    {mode === 'grid_split' ? (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>Download ZIP ({SPLIT_DIMS[splitPreset].cols * SPLIT_DIMS[splitPreset].rows})</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Full-res browser rendering • Zero uploads • No watermarks</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Collage & Joined Photo Preview"
        mediaType="image"
        previewUrl={previewUrl}
        filename={customFilename}
        extension={ext}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownloadComposite}
      />
    </div>
  );
}
