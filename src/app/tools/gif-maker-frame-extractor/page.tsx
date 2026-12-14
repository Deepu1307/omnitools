'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Film,
  Upload,
  Download,
  Eye,
  Trash2,
  ArrowUp,
  ArrowDown,
  Archive,
  Sparkles,
  ShieldCheck,
  Loader2,
  Images,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { encodeAnimatedGif, type GifFrameInput } from '@/lib/gifEncoder';
import { createSampleAnimatedGifBlob, decodeGifFrames } from '@/lib/gifDecoder';
import { buildZipBlob } from '@/lib/zipBuilder';
import { formatFileBytes } from '@/lib/imageCompression';

type ToolTab = 'make_gif' | 'extract_frames';

interface SlideItem {
  id: string;
  name: string;
  url: string;
  img: HTMLImageElement;
}

interface ExtractedFrame {
  index: number;
  url: string;
  blob: Blob;
  delayMs: number;
}

const FAQS = [
  {
    q: 'Are watermarks added to created GIFs or extracted PNG frames?',
    a: 'Never. Every output is 100% watermark-free and encoded directly inside your browser.',
  },
  {
    q: 'What does Boomerang Loop do?',
    a: 'It plays your image slides forward and then smoothly reverses back to frame 1 for a seamless loop.',
  },
];

function drawCaptionText(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  y: number
) {
  if (!text.trim()) return;
  const fontSize = Math.max(18, Math.round(w * 0.08));
  ctx.save();
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.14));
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#ffffff';
  const upper = text.trim().toUpperCase();
  ctx.strokeText(upper, w / 2, y, w - 20);
  ctx.fillText(upper, w / 2, y, w - 20);
  ctx.restore();
}

export default function GifMakerFrameExtractorPage() {
  const [tab, setTab] = useState<ToolTab>('make_gif');

  // Maker state
  const [slides, setSlides] = useState<SlideItem[]>([]);
  const [delayMs, setDelayMs] = useState<number>(350);
  const [gifWidth, setGifWidth] = useState<number>(420);
  const [topCaption, setTopCaption] = useState<string>('');
  const [bottomCaption, setBottomCaption] = useState<string>('');
  const [boomerang, setBoomerang] = useState<boolean>(false);
  const [isBuilding, setIsBuilding] = useState<boolean>(false);
  const [gifOutUrl, setGifOutUrl] = useState<string | null>(null);
  const [gifOutBytes, setGifOutBytes] = useState<number>(0);
  const [gifFilename, setGifFilename] = useState<string>('localkit-animation');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  // Extractor state
  const [extracted, setExtracted] = useState<ExtractedFrame[]>([]);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [zipPrefix, setZipPrefix] = useState<string>('gif-frame');

  const slideInputRef = useRef<HTMLInputElement>(null);
  const gifInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      slides.forEach((s) => URL.revokeObjectURL(s.url));
      if (gifOutUrl) URL.revokeObjectURL(gifOutUrl);
      extracted.forEach((f) => URL.revokeObjectURL(f.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSlideFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const loaded = await Promise.all(
      valid.map(
        (f) =>
          new Promise<SlideItem>((resolve, reject) => {
            const url = URL.createObjectURL(f);
            const img = new Image();
            img.onload = () =>
              resolve({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: f.name,
                url,
                img,
              });
            img.onerror = () => {
              URL.revokeObjectURL(url);
              reject(new Error('Failed to load slide'));
            };
            img.src = url;
          })
      )
    );
    setSlides((prev) => [...prev, ...loaded]);
  };

  const loadSampleSlides = async () => {
    const palette = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b'];
    const labels = ['STEP 1', 'STEP 2', 'STEP 3', 'DONE!'];
    const created: SlideItem[] = await Promise.all(
      palette.map(
        (col, idx) =>
          new Promise<SlideItem>((resolve) => {
            const c = document.createElement('canvas');
            c.width = 480;
            c.height = 360;
            const ctx = c.getContext('2d')!;
            ctx.fillStyle = col;
            ctx.fillRect(0, 0, 480, 360);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 48px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(labels[idx], 240, 180);
            c.toBlob((blob) => {
              const url = URL.createObjectURL(blob!);
              const img = new Image();
              img.onload = () =>
                resolve({
                  id: `sample-${idx}-${Date.now()}`,
                  name: `slide-${idx + 1}.png`,
                  url,
                  img,
                });
              img.src = url;
            }, 'image/png');
          })
      )
    );
    setSlides((prev) => [...prev, ...created]);
  };

  const handleBuildGif = async () => {
    if (slides.length === 0) return;
    setIsBuilding(true);

    try {
      const first = slides[0].img;
      const outW = Math.max(120, Math.min(720, gifWidth));
      const outH = Math.max(
        100,
        Math.round((outW * (first.naturalHeight || 360)) / Math.max(1, first.naturalWidth || 480))
      );

      let sequence = [...slides];
      if (boomerang && sequence.length > 2) {
        sequence = [...sequence, ...sequence.slice(1, -1).reverse()];
      }

      const frames: GifFrameInput[] = sequence.map((sl) => {
        const c = document.createElement('canvas');
        c.width = outW;
        c.height = outH;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, outW, outH);

        const iw = sl.img.naturalWidth || outW;
        const ih = sl.img.naturalHeight || outH;
        const scale = Math.min(outW / iw, outH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(sl.img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);

        drawCaptionText(ctx, topCaption, outW, Math.round(outH * 0.14));
        drawCaptionText(ctx, bottomCaption, outW, Math.round(outH * 0.86));

        return {
          rgba: ctx.getImageData(0, 0, outW, outH).data,
          delayMs,
        };
      });

      const gifBlob = encodeAnimatedGif(outW, outH, frames);
      if (gifOutUrl) URL.revokeObjectURL(gifOutUrl);
      setGifOutUrl(URL.createObjectURL(gifBlob));
      setGifOutBytes(gifBlob.size);
    } finally {
      setIsBuilding(false);
    }
  };

  const handleDownloadGif = () => {
    if (!gifOutUrl) return;
    const a = document.createElement('a');
    a.href = gifOutUrl;
    a.download = `${(gifFilename || 'localkit-animation').trim()}.gif`;
    a.click();
  };

  const extractFromBlob = async (blob: Blob, stem: string) => {
    setIsExtracting(true);
    extracted.forEach((f) => URL.revokeObjectURL(f.url));
    setExtracted([]);
    setZipPrefix(`${stem}-frame`);

    try {
      const decoded = await decodeGifFrames(blob);
      const out: ExtractedFrame[] = [];
      for (let i = 0; i < decoded.frames.length; i++) {
        const fr = decoded.frames[i];
        const pngBlob = await new Promise<Blob>((res, rej) =>
          fr.canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG frame failed'))), 'image/png')
        );
        out.push({
          index: i + 1,
          url: URL.createObjectURL(pngBlob),
          blob: pngBlob,
          delayMs: fr.delayMs,
        });
      }
      setExtracted(out);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDownloadFramesZip = async () => {
    if (extracted.length === 0) return;
    const prefix = (zipPrefix || 'frame').trim();
    const entries = await Promise.all(
      extracted.map(async (f) => ({
        filename: `${prefix}-${String(f.index).padStart(2, '0')}.png`,
        data: new Uint8Array(await f.blob.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const u = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${prefix}-all-${extracted.length}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Images to GIF Maker & Frame Extractor" slug="gif-maker-frame-extractor" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Film className="w-3.5 h-3.5" />
          <span>Images to GIF • Top/Bottom Captions • Frame Extractor (ZIP)</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Images to GIF &amp; Frame Extractor
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Combine multiple photos into looping animated GIFs with meme captions, or split any GIF into numbered PNG frames inside your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('make_gif')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'make_gif'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Images to Animated GIF</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('extract_frames')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'extract_frames'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Images className="w-4 h-4" />
            <span>Extract GIF Frames (ZIP)</span>
          </button>
        </div>

        {tab === 'make_gif' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => slideInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
              >
                <Upload className="w-4 h-4" />
                <span>Add Photos (PNG / JPG / WebP)</span>
              </button>
              <button
                type="button"
                onClick={loadSampleSlides}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Load 4 Demo Slides</span>
              </button>
              <input
                ref={slideInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleSlideFiles(e.target.files)}
              />
            </div>

            {slides.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {slides.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2"
                  >
                    <img src={s.url} alt={s.name} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                    <span className="text-[11px] font-bold text-slate-700 flex-1 truncate">#{idx + 1}</span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move slide earlier"
                        className="p-1 text-slate-500 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSlide(idx, 1)}
                        disabled={idx === slides.length - 1}
                        aria-label="Move slide later"
                        className="p-1 text-slate-500 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlides((prev) => prev.filter((x) => x.id !== s.id))}
                        aria-label="Remove slide"
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                  <span>Frame Delay</span>
                  <span>{delayMs}ms</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={1500}
                  step={20}
                  value={delayMs}
                  onChange={(e) => setDelayMs(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">GIF Width (px)</label>
                <input
                  type="number"
                  min={160}
                  max={720}
                  value={gifWidth}
                  onChange={(e) => setGifWidth(Math.max(120, Number(e.target.value) || 320))}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Top Caption (Optional)</label>
                <input
                  type="text"
                  value={topCaption}
                  onChange={(e) => setTopCaption(e.target.value)}
                  placeholder="TOP TEXT"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Bottom Caption (Optional)</label>
                <input
                  type="text"
                  value={bottomCaption}
                  onChange={(e) => setBottomCaption(e.target.value)}
                  placeholder="BOTTOM TEXT"
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={boomerang}
                  onChange={(e) => setBoomerang(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span>Boomerang Reverse Loop</span>
              </label>

              <button
                type="button"
                onClick={handleBuildGif}
                disabled={slides.length === 0 || isBuilding}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-sm"
              >
                {isBuilding ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Encoding GIF...</span>
                  </>
                ) : (
                  <>
                    <Film className="w-4 h-4" />
                    <span>Create Animated GIF</span>
                  </>
                )}
              </button>
            </div>

            {gifOutUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <img
                    src={gifOutUrl}
                    alt="Created GIF"
                    className="w-36 h-auto rounded-xl border border-emerald-200 bg-white shadow-sm"
                  />
                  <div className="flex-1 w-full space-y-3">
                    <p className="text-xs font-bold text-emerald-800">
                      Animated GIF Ready ({formatFileBytes(gifOutBytes)})
                    </p>
                    <FilenameInput
                      value={gifFilename}
                      onChange={setGifFilename}
                      extension="gif"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadGif}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download GIF</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => gifInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
              >
                <Upload className="w-4 h-4" />
                <span>Upload GIF to Extract Frames</span>
              </button>
              <button
                type="button"
                onClick={() => extractFromBlob(createSampleAnimatedGifBlob(), 'sample-gif')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Try Sample GIF</span>
              </button>
              <input
                ref={gifInputRef}
                type="file"
                accept="image/gif,.gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) extractFromBlob(f, f.name.replace(/\.[^.]+$/, '') || 'gif');
                }}
              />
            </div>

            {isExtracting && (
              <div className="flex items-center justify-center gap-2 py-8 text-xs font-bold text-indigo-600">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Extracting PNG frames...</span>
              </div>
            )}

            {extracted.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-bold text-slate-700">
                    Extracted {extracted.length} PNG frame{extracted.length === 1 ? '' : 's'}
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadFramesZip}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Download All Frames (ZIP)</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                  {extracted.map((fr) => (
                    <div
                      key={fr.index}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex flex-col items-center gap-1.5"
                    >
                      <img
                        src={fr.url}
                        alt={`Frame ${fr.index}`}
                        className="w-full aspect-square object-contain rounded-lg bg-white border border-slate-200"
                      />
                      <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-600">
                        <span>#{fr.index} ({fr.delayMs}ms)</span>
                        <a
                          href={fr.url}
                          download={`${zipPrefix}-${String(fr.index).padStart(2, '0')}.png`}
                          className="text-indigo-600 hover:underline"
                        >
                          Save
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser Canvas + GIF89a • Zero server uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Animated GIF Preview"
        mediaType="image"
        previewUrl={gifOutUrl}
        filename={gifFilename}
        extension="gif"
        details={formatFileBytes(gifOutBytes)}
        onFilenameChange={setGifFilename}
        onDownload={handleDownloadGif}
      />
    </div>
  );
}
