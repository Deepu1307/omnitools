'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Minimize2,
  Upload,
  Download,
  Eye,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { encodeAnimatedGif, type GifFrameInput } from '@/lib/gifEncoder';
import { createSampleAnimatedGifBlob, decodeGifFrames, type DecodedGifFrame } from '@/lib/gifDecoder';
import { formatFileBytes } from '@/lib/imageCompression';

type GifPresetId = 'discord_emoji' | 'discord_sticker' | 'discord_chat' | 'custom';
type PlaybackMode = 'normal' | 'reverse' | 'boomerang';

const PRESETS: Record<
  GifPresetId,
  { label: string; sub: string; targetKb: number; maxWidth: number; squareCrop?: number }
> = {
  discord_emoji: {
    label: 'Discord Emoji (256 KB)',
    sub: '128×128 px • Under 256 KB',
    targetKb: 256,
    maxWidth: 128,
    squareCrop: 128,
  },
  discord_sticker: {
    label: 'Discord Sticker (512 KB)',
    sub: '320×320 px • Under 512 KB',
    targetKb: 512,
    maxWidth: 320,
    squareCrop: 320,
  },
  discord_chat: {
    label: 'Discord / Slack GIF (10 MB)',
    sub: '480 px wide • Crisp loop',
    targetKb: 10240,
    maxWidth: 480,
  },
  custom: {
    label: 'Custom Size & KB',
    sub: 'Pick exact width & KB target',
    targetKb: 500,
    maxWidth: 360,
  },
};

const FAQS = [
  {
    q: 'Are my GIFs uploaded to compress or resize them?',
    a: 'Never. Frame decoding, resizing, and GIF89a LZW encoding run 100% inside your browser.',
  },
  {
    q: 'Can I reverse or turn an existing GIF into a boomerang loop?',
    a: 'Yes. Select Reverse or Boomerang under Playback Mode to re-encode frames cleanly.',
  },
];

function renderScaledFrame(
  srcCanvas: HTMLCanvasElement,
  outW: number,
  outH: number,
  squareCrop: boolean
): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, outW, outH);

  if (squareCrop) {
    const sw = srcCanvas.width;
    const sh = srcCanvas.height;
    const side = Math.min(sw, sh);
    const sx = (sw - side) / 2;
    const sy = (sh - side) / 2;
    ctx.drawImage(srcCanvas, sx, sy, side, side, 0, 0, outW, outH);
  } else {
    ctx.drawImage(srcCanvas, 0, 0, outW, outH);
  }
  return ctx.getImageData(0, 0, outW, outH).data;
}

export default function GifCompressorDiscordPage() {
  const [origFileName, setOrigFileName] = useState<string>('animation');
  const [origBytes, setOrigBytes] = useState<number>(0);
  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [frames, setFrames] = useState<DecodedGifFrame[]>([]);

  const [preset, setPreset] = useState<GifPresetId>('discord_emoji');
  const [targetKb, setTargetKb] = useState<number>(256);
  const [maxWidth, setMaxWidth] = useState<number>(128);
  const [frameStep, setFrameStep] = useState<number>(1);
  const [speedMult, setSpeedMult] = useState<number>(1.0);
  const [playback, setPlayback] = useState<PlaybackMode>('normal');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [outBytes, setOutBytes] = useState<number>(0);
  const [outDims, setOutDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [customFilename, setCustomFilename] = useState<string>('discord-ready');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (origUrl) URL.revokeObjectURL(origUrl);
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [origUrl, outUrl]);

  const loadGifBlob = async (blob: Blob, nameStem: string) => {
    if (origUrl) URL.revokeObjectURL(origUrl);
    if (outUrl) URL.revokeObjectURL(outUrl);
    setOutUrl(null);
    setOrigUrl(URL.createObjectURL(blob));
    setOrigBytes(blob.size);
    setOrigFileName(nameStem);
    setCustomFilename(`${nameStem}-${preset.replace('_', '-')}`);

    const decoded = await decodeGifFrames(blob);
    setOrigDims({ w: decoded.width, h: decoded.height });
    setFrames(decoded.frames);
  };

  const handleFile = async (f?: File) => {
    if (!f) return;
    const stem = f.name.replace(/\.[^.]+$/, '') || 'animation';
    await loadGifBlob(f, stem);
  };

  const handleLoadSample = async () => {
    const sample = createSampleAnimatedGifBlob();
    await loadGifBlob(sample, 'sample-loop');
  };

  const selectPreset = (id: GifPresetId) => {
    setPreset(id);
    const p = PRESETS[id];
    setTargetKb(p.targetKb);
    setMaxWidth(p.maxWidth);
    setCustomFilename(`${origFileName}-${id.replace('_', '-')}`);
  };

  const handleOptimize = async () => {
    if (frames.length === 0) return;
    setIsProcessing(true);

    try {
      let ordered = frames.filter((_, idx) => idx % Math.max(1, frameStep) === 0);
      if (ordered.length === 0) ordered = [frames[0]];
      if (playback === 'reverse') {
        ordered = [...ordered].reverse();
      } else if (playback === 'boomerang' && ordered.length > 2) {
        ordered = [...ordered, ...ordered.slice(1, -1).reverse()];
      }

      const isSquare = preset === 'discord_emoji' || preset === 'discord_sticker';
      const targetBytes = Math.max(10, targetKb) * 1024;

      let curW = isSquare
        ? PRESETS[preset].squareCrop!
        : Math.min(origDims.w || maxWidth, Math.max(48, maxWidth));
      let curH = isSquare
        ? curW
        : Math.max(32, Math.round((curW * (origDims.h || curW)) / Math.max(1, origDims.w || curW)));

      let bestBlob: Blob | null = null;
      let bestW = curW;
      let bestH = curH;
      let workingFrames = ordered;

      for (let attempt = 0; attempt < 4; attempt++) {
        const gifFrames: GifFrameInput[] = workingFrames.map((fr) => ({
          rgba: renderScaledFrame(fr.canvas, curW, curH, isSquare),
          delayMs: Math.max(20, Math.round(fr.delayMs / Math.max(0.4, speedMult))),
        }));
        const blob = encodeAnimatedGif(curW, curH, gifFrames);
        bestBlob = blob;
        bestW = curW;
        bestH = curH;
        if (blob.size <= targetBytes) break;

        // If still over target KB, drop every 2nd frame first, then gently shrink dimensions
        if (workingFrames.length > 4) {
          workingFrames = workingFrames.filter((_, idx) => idx % 2 === 0);
        } else {
          curW = Math.max(48, Math.round(curW * 0.8));
          curH = isSquare ? curW : Math.max(48, Math.round(curH * 0.8));
        }
      }

      if (bestBlob) {
        if (outUrl) URL.revokeObjectURL(outUrl);
        setOutUrl(URL.createObjectURL(bestBlob));
        setOutBytes(bestBlob.size);
        setOutDims({ w: bestW, h: bestH });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outUrl) return;
    const a = document.createElement('a');
    a.href = outUrl;
    a.download = `${(customFilename || 'optimized-gif').trim()}.gif`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="GIF Compressor & Discord Sticker/Emoji Maker" slug="gif-compressor-discord" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Discord 256KB Emoji • 512KB Sticker • 10MB GIF • Offline</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          GIF Compressor &amp; Discord Maker
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Shrink animated GIFs cleanly under 256KB, 512KB, or 10MB for Discord Emoji, Stickers, Slack, and web without watermarks.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Upload GIF File</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Try Sample Animated GIF</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/gif,.gif"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {/* Target Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(Object.entries(PRESETS) as [GifPresetId, (typeof PRESETS)[GifPresetId]][]).map(([id, cfg]) => (
            <button
              key={id}
              type="button"
              onClick={() => selectPreset(id)}
              className={`text-left p-3 rounded-2xl border transition-all ${
                preset === id
                  ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-200'
                  : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <p className="text-xs font-extrabold text-slate-900">{cfg.label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{cfg.sub}</p>
            </button>
          ))}
        </div>

        {/* Fine Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Max Size (KB)</label>
            <input
              type="number"
              min={10}
              max={25000}
              value={targetKb}
              onChange={(e) => setTargetKb(Math.max(10, Number(e.target.value) || 10))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Width (px)</label>
            <input
              type="number"
              min={48}
              max={800}
              disabled={preset === 'discord_emoji' || preset === 'discord_sticker'}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Math.max(48, Number(e.target.value) || 48))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 text-xs font-bold text-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Frame Keep</label>
            <select
              value={frameStep}
              onChange={(e) => setFrameStep(Number(e.target.value))}
              aria-label="Frame keep step"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value={1}>All Frames</option>
              <option value={2}>Every 2nd Frame (50%)</option>
              <option value={3}>Every 3rd Frame (33%)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Playback &amp; Speed</label>
            <select
              value={playback}
              onChange={(e) => setPlayback(e.target.value as PlaybackMode)}
              aria-label="Playback direction"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value="normal">Normal Loop</option>
              <option value="reverse">Reverse Loop</option>
              <option value="boomerang">Boomerang (Fwd+Rev)</option>
            </select>
          </div>
        </div>

        {/* Before / After Preview */}
        {origUrl && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 p-3 text-center space-y-2 bg-slate-50">
              <p className="text-xs font-bold text-slate-600">
                Original ({origDims.w}×{origDims.h} • {frames.length} frames • {formatFileBytes(origBytes)})
              </p>
              <img src={origUrl} alt="Original GIF" className="max-h-48 mx-auto rounded-xl border border-slate-200" />
            </div>

            <div className="rounded-2xl border border-slate-200 p-3 text-center space-y-2 bg-slate-50 flex flex-col justify-center">
              {outUrl ? (
                <>
                  <p className="text-xs font-bold text-emerald-700 inline-flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Optimized ({outDims.w}×{outDims.h} • {formatFileBytes(outBytes)})
                  </p>
                  <img src={outUrl} alt="Optimized GIF" className="max-h-48 mx-auto rounded-xl border border-emerald-200" />
                </>
              ) : (
                <p className="text-xs text-slate-400 font-semibold py-12">
                  Click Optimize GIF to generate preview
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Zero server uploads • GIF89a LZW runs in browser</span>
          </div>
          <button
            type="button"
            onClick={handleOptimize}
            disabled={frames.length === 0 || isProcessing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Optimizing GIF...</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Optimize GIF Now</span>
              </>
            )}
          </button>
        </div>

        {outUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <FilenameInput
                value={customFilename}
                onChange={setCustomFilename}
                extension="gif"
              />
            </div>
            <div className="flex items-center gap-2">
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
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download GIF</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Optimized GIF Preview"
        mediaType="image"
        previewUrl={outUrl}
        filename={customFilename}
        extension="gif"
        details={`${outDims.w}×${outDims.h}px • ${formatFileBytes(outBytes)}`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
