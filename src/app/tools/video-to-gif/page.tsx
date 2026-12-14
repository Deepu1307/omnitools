'use client';

import React, { useState, useRef } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { encodeAnimatedGif, type GifFrameInput } from '@/lib/gifEncoder';
import { formatFileBytes } from '@/lib/imageCompression';
import { Film, Upload, Download, Eye, Sparkles, ShieldCheck, Loader2 } from 'lucide-react';

export default function VideoToGifPage() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(3);
  const [fps, setFps] = useState<number>(10);
  const [outWidth, setOutWidth] = useState<number>(480);
  const [isEncoding, setIsEncoding] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [gifUrl, setGifUrl] = useState<string | null>(null);
  const [gifBytes, setGifBytes] = useState<number>(0);
  const [gifDims, setGifDims] = useState<{ w: number; h: number }>({ w: 480, h: 270 });
  const [filenameBase, setFilenameBase] = useState<string>('localkit-clip');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleVideoFile = (file: File) => {
    if (!file.type.startsWith('video/')) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (gifUrl) URL.revokeObjectURL(gifUrl);
    setGifUrl(null);
    setVideoName(file.name);
    setFilenameBase(`${file.name.replace(/\.[^.]+$/, '') || 'clip'}`);
    setVideoUrl(URL.createObjectURL(file));
  };

  const handleCreateSampleVideo = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d')!;
    const frames: GifFrameInput[] = [];
    const total = 24;
    for (let i = 0; i < total; i++) {
      const t = i / total;
      const g = ctx.createLinearGradient(0, 0, 480, 270);
      g.addColorStop(0, '#312e81');
      g.addColorStop(1, '#0284c7');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 480, 270);

      const x = 80 + Math.sin(t * Math.PI * 2) * 140 + 160;
      const y = 135 + Math.cos(t * Math.PI * 2) * 45;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('LOCALKIT.ONLINE GIF', 105, 232);
      frames.push({ rgba: ctx.getImageData(0, 0, 480, 270).data, delayMs: 80 });
    }
    const blob = encodeAnimatedGif(480, 270, frames);
    if (gifUrl) URL.revokeObjectURL(gifUrl);
    setGifUrl(URL.createObjectURL(blob));
    setGifBytes(blob.size);
    setGifDims({ w: 480, h: 270 });
    setFilenameBase('sample-animated');
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    const d = videoRef.current.duration || 5;
    setDuration(d);
    setStartSec(0);
    setEndSec(Math.min(d, 4));
  };

  const handleConvertToGif = async () => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    setIsEncoding(true);
    setProgressPct(0);

    try {
      const clipDur = Math.max(0.4, Math.min(12, endSec - startSec));
      const frameCount = Math.max(4, Math.round(clipDur * fps));
      const aspect = (video.videoHeight || 270) / Math.max(1, video.videoWidth || 480);
      const w = outWidth;
      const h = Math.max(60, Math.round(outWidth * aspect));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const frames: GifFrameInput[] = [];
      const stepSec = clipDur / frameCount;
      const delayMs = Math.round(1000 / fps);

      for (let i = 0; i < frameCount; i++) {
        const seekTime = startSec + i * stepSec;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
          video.currentTime = seekTime;
        });
        ctx.drawImage(video, 0, 0, w, h);
        frames.push({ rgba: ctx.getImageData(0, 0, w, h).data, delayMs });
        setProgressPct(Math.round(((i + 1) / frameCount) * 90));
      }

      const blob = encodeAnimatedGif(w, h, frames);
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      setGifUrl(URL.createObjectURL(blob));
      setGifBytes(blob.size);
      setGifDims({ w, h });
      setProgressPct(100);
    } finally {
      setIsEncoding(false);
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Video to Animated GIF Converter" slug="video-to-gif" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/80 mb-3">
          <Film className="w-3.5 h-3.5" />
          <span>MP4 / WebM to Looping GIF89a • No Watermarks • Zero Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Video to Animated GIF Converter
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Convert MP4 or WebM video clips into lightweight looping GIF animations with custom FPS, width, and trim points locally in your browser.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          {!videoUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.[0]) handleVideoFile(e.dataTransfer.files[0]);
              }}
              className="border-2 border-dashed border-slate-300 hover:border-purple-500 rounded-2xl p-8 text-center cursor-pointer"
            >
              <input
                type="file"
                ref={fileInputRef}
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => e.target.files?.[0] && handleVideoFile(e.target.files[0])}
                className="hidden"
              />
              <Upload className="w-9 h-9 text-purple-600 mx-auto mb-2.5" />
              <p className="text-sm font-bold text-slate-800">Select or Drop MP4 / WebM Video</p>
              <p className="text-xs text-slate-400 mt-1">Best for 1–12 second clips (0 server uploads)</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold">
                  Browse Video
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateSampleVideo();
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Generate Sample GIF</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 truncate">{videoName}</span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(videoUrl);
                    setVideoUrl(null);
                  }}
                  className="text-rose-600 font-bold"
                >
                  Change Video
                </button>
              </div>

              <video
                ref={videoRef}
                src={videoUrl}
                onLoadedMetadata={handleLoadedMetadata}
                controls
                muted
                className="w-full rounded-xl bg-slate-950 max-h-56"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Start ({startSec.toFixed(1)}s)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, endSec - 0.5)}
                    step={0.1}
                    value={startSec}
                    onChange={(e) => setStartSec(parseFloat(e.target.value))}
                    className="w-full accent-purple-600"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    End ({endSec.toFixed(1)}s)
                  </label>
                  <input
                    type="range"
                    min={Math.min(duration, startSec + 0.5)}
                    max={Math.min(duration || 10, startSec + 12)}
                    step={0.1}
                    value={endSec}
                    onChange={(e) => setEndSec(parseFloat(e.target.value))}
                    className="w-full accent-purple-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">Frame Rate</label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value={8}>8 FPS (Smallest File)</option>
                    <option value={10}>10 FPS (Balanced)</option>
                    <option value={12}>12 FPS (Smooth)</option>
                    <option value={15}>15 FPS (Silky)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">GIF Width</label>
                  <select
                    value={outWidth}
                    onChange={(e) => setOutWidth(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value={320}>320 px (Chat / Slack)</option>
                    <option value={480}>480 px (Standard)</option>
                    <option value={640}>640 px (Sharp)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={isEncoding}
                onClick={handleConvertToGif}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow"
              >
                {isEncoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
                <span>{isEncoding ? `Encoding GIF (${progressPct}%)...` : 'Convert Clip to GIF'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col items-center justify-center min-h-[340px] space-y-4">
          {gifUrl ? (
            <>
              <img src={gifUrl} alt="Animated GIF preview" className="max-h-72 max-w-full rounded-xl border border-slate-200 shadow-sm" />
              <div className="w-full space-y-2.5">
                <FilenameInput value={filenameBase} onChange={setFilenameBase} extension="gif" label="GIF Filename" />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview</span>
                  </button>
                  <a
                    href={gifUrl}
                    download={`${filenameBase.trim() || 'localkit-clip'}.gif`}
                    className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download ({formatFileBytes(gifBytes)})</span>
                  </a>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center text-slate-400 space-y-2">
              <Film className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-xs font-semibold">Upload a video or click Generate Sample GIF to preview</p>
            </div>
          )}
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Encoded locally in-browser with zero watermarks.</span>
          </p>
        </div>
      </div>

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Animated GIF Preview"
        mediaType="image"
        previewUrl={gifUrl}
        filename={filenameBase}
        extension="gif"
        onFilenameChange={setFilenameBase}
        onDownload={() => {
          if (!gifUrl) return;
          const a = document.createElement('a');
          a.href = gifUrl;
          a.download = `${filenameBase.trim() || 'localkit-clip'}.gif`;
          a.click();
        }}
        details={`${gifDims.w} × ${gifDims.h} px GIF • ${formatFileBytes(gifBytes)}`}
      />

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
