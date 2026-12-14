'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import {
  Video,
  Upload,
  Download,
  Play,
  Pause,
  Scissors,
  Film,
  Eye,
  VolumeX,
  Music,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

export default function VideoClipperPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [clippedBlobUrl, setClippedBlobUrl] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [customFilename, setCustomFilename] = useState<string>('localkit-clipped');
  const [previewModalOpen, setPreviewModalOpen] = useState<boolean>(false);
  const [muteOutput, setMuteOutput] = useState<boolean>(false);
  const [extractedAudioUrl, setExtractedAudioUrl] = useState<string | null>(null);
  const [isExtractingAudio, setIsExtractingAudio] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setErrorMessage('Please select a valid MP4 or WebM video file.');
      return;
    }
    setErrorMessage(null);
    setVideoFile(file);
    const base = file.name.replace(/\.[^/.]+$/, '');
    setCustomFilename(`${base || 'video'}-clipped`);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setClippedBlobUrl(null);
  };

  const onLoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      setDuration(dur);
      setStartTime(0);
      setEndTime(Math.min(dur, 10));
    }
  };

  const handlePlayPreviewRange = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = startTime;
    videoRef.current.play();
    setIsPlaying(true);
  };

  const onTimeUpdate = () => {
    if (videoRef.current) {
      if (videoRef.current.currentTime >= endTime) {
        videoRef.current.pause();
        videoRef.current.currentTime = startTime;
        setIsPlaying(false);
      }
    }
  };

  // Client-side video trimming via Canvas & MediaRecorder
  const handleExportClip = async () => {
    if (!videoRef.current || !videoUrl) return;
    setIsExporting(true);
    setExportProgress(0);

    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = false;
    await video.play();
    video.pause();

    video.currentTime = startTime;

    const stream: MediaStream | null = (video as any).captureStream
      ? (video as any).captureStream()
      : (video as any).mozCaptureStream?.() || null;

    if (!stream) {
      setErrorMessage('Your browser does not support in-browser media recording.');
      setIsExporting(false);
      return;
    }

    const recordStream = muteOutput ? new MediaStream(stream.getVideoTracks()) : stream;
    const mediaRecorder = new MediaRecorder(recordStream, { mimeType: 'video/webm' });
    const chunks: Blob[] = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setClippedBlobUrl(url);
      setIsExporting(false);
    };

    mediaRecorder.start();
    video.play();

    const checkInterval = setInterval(() => {
      if (video.currentTime >= endTime || video.ended) {
        clearInterval(checkInterval);
        mediaRecorder.stop();
        video.pause();
      } else {
        const progress = Math.round(((video.currentTime - startTime) / (endTime - startTime)) * 100);
        setExportProgress(Math.min(100, Math.max(0, progress)));
      }
    }, 100);
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}.${ms}`;
  };

  const handleExtractAudioWav = async () => {
    if (!videoFile) return;
    setIsExtractingAudio(true);
    setErrorMessage(null);
    try {
      const ab = await videoFile.arrayBuffer();
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      const sr = decoded.sampleRate;
      const s0 = Math.max(0, Math.floor(startTime * sr));
      const s1 = Math.min(decoded.length, Math.max(s0 + sr * 0.2, Math.floor(endTime * sr)));
      const frames = Math.max(1, s1 - s0);
      const chCount = decoded.numberOfChannels;
      const bytesPerSample = 2;
      const blockAlign = chCount * bytesPerSample;
      const dataSize = frames * blockAlign;
      const wavAb = new ArrayBuffer(44 + dataSize);
      const v = new DataView(wavAb);
      const wStr = (off: number, s: string) => {
        for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
      };
      wStr(0, 'RIFF'); v.setUint32(4, 36 + dataSize, true); wStr(8, 'WAVE');
      wStr(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
      v.setUint16(22, chCount, true); v.setUint32(24, sr, true);
      v.setUint32(28, sr * blockAlign, true); v.setUint16(32, blockAlign, true);
      v.setUint16(34, 16, true); wStr(36, 'data'); v.setUint32(40, dataSize, true);
      let off = 44;
      for (let i = s0; i < s1; i++) {
        for (let ch = 0; ch < chCount; ch++) {
          const sample = Math.max(-1, Math.min(1, decoded.getChannelData(ch)[i]));
          v.setInt16(off, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
          off += 2;
        }
      }
      if (extractedAudioUrl) URL.revokeObjectURL(extractedAudioUrl);
      setExtractedAudioUrl(URL.createObjectURL(new Blob([wavAb], { type: 'audio/wav' })));
    } catch {
      setErrorMessage('Could not decode audio track from this video container in your browser.');
    } finally {
      setIsExtractingAudio(false);
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Video Clipper & Trimmer" slug="video-clipper" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/80 mb-3">
          <Film className="w-3.5 h-3.5" />
          <span>Client-Side Video Trimmer • No Watermarks</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Video Clipper & Trimmer</h1>
        <p className="text-sm text-slate-500 mt-1">Select and trim clips from videos in your browser with exact second precision.</p>
      </div>

      {!videoUrl ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          className="border-2 border-dashed border-slate-300 hover:border-purple-500 rounded-3xl p-12 text-center cursor-pointer bg-white transition-all shadow-sm hover:bg-slate-50/50"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            accept="video/mp4,video/webm"
            className="hidden"
          />
          <div className="w-16 h-16 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-4">
            <Video className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-lg text-slate-800">Select or Drag Your MP4 Video</h3>
          <p className="text-xs text-slate-400 mt-1.5">Processed 100% locally. Zero server upload time.</p>
          <button className="mt-5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500 transition-colors shadow">
            Browse Video File
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <span className="font-bold text-slate-800 text-sm truncate max-w-sm">{videoFile?.name}</span>
            <button
              onClick={() => { setVideoUrl(null); setClippedBlobUrl(null); }}
              className="text-xs text-slate-400 hover:text-rose-500"
            >
              Choose Another Video
            </button>
          </div>

          {/* Video Player Display */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video flex items-center justify-center shadow-inner">
            <video
              ref={videoRef}
              src={videoUrl}
              onLoadedMetadata={onLoadedMetadata}
              onTimeUpdate={onTimeUpdate}
              className="max-h-full max-w-full"
              controls={false}
            />
          </div>

          {/* Trimming Timeline Controls */}
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-400 uppercase block">Start Timestamp</span>
                <span className="font-bold text-slate-800 text-base">{formatSeconds(startTime)}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-400 uppercase block">End Timestamp</span>
                <span className="font-bold text-slate-800 text-base">{formatSeconds(endTime)}</span>
              </div>
              <div className="col-span-2 sm:col-span-1 bg-purple-50 p-3 rounded-xl border border-purple-200">
                <span className="text-[11px] font-semibold text-purple-600 uppercase block">Clip Length</span>
                <span className="font-bold text-purple-900 text-base">{formatSeconds(Math.max(0, endTime - startTime))}</span>
              </div>
            </div>

            {/* Slider controls */}
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Start Point</span>
                  <span>{startTime.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={Math.max(0, endTime - 0.5)}
                  step="0.1"
                  value={startTime}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setStartTime(val);
                    if (videoRef.current) videoRef.current.currentTime = val;
                  }}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>End Point</span>
                  <span>{endTime.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={startTime + 0.5}
                  max={duration || 10}
                  step="0.1"
                  value={endTime}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setEndTime(val);
                  }}
                  className="w-full accent-purple-600 cursor-pointer"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl">
                {errorMessage}
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={muteOutput}
                onChange={(e) => setMuteOutput(e.target.checked)}
                className="accent-purple-600"
              />
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              <span>Mute audio track in exported clip</span>
            </label>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handlePlayPreviewRange}
                className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>Preview Selection</span>
              </button>

              <button
                onClick={handleExportClip}
                disabled={isExporting}
                className="flex-1 py-3 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center gap-2 transition-colors shadow disabled:opacity-50"
              >
                <Scissors className="w-4 h-4" />
                <span>{isExporting ? `Trimming Clip (${exportProgress}%)...` : muteOutput ? 'Export Muted Clip' : 'Export Clipped Video'}</span>
              </button>

              <button
                type="button"
                onClick={handleExtractAudioWav}
                disabled={isExtractingAudio}
                className="flex-1 py-3 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Music className="w-4 h-4 text-emerald-400" />
                <span>{isExtractingAudio ? 'Extracting...' : 'Extract Audio (WAV)'}</span>
              </button>
            </div>

            {extractedAudioUrl && (
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h5 className="font-bold text-indigo-950 text-xs">Extracted Audio Track Ready (.WAV)</h5>
                  <audio controls src={extractedAudioUrl} className="mt-1.5 h-8 max-w-full" />
                </div>
                <a
                  href={extractedAudioUrl}
                  download={`${(customFilename || 'localkit-audio').trim()}.wav`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Audio WAV</span>
                </a>
              </div>
            )}

            {clippedBlobUrl && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h5 className="font-bold text-emerald-900 text-sm">Clip Ready!</h5>
                    <p className="text-xs text-emerald-700">Exported without watermarks directly from your browser.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 rounded-lg text-xs font-bold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview Clip</span>
                    </button>
                    <a
                      href={clippedBlobUrl}
                      download={`${(customFilename || 'localkit-clipped').trim()}.webm`}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download WebM</span>
                    </a>
                  </div>
                </div>
                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension="webm"
                  label="Output Clip Filename"
                />
              </div>
            )}
          </div>
        </div>
      )}

      <OutputPreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        title="Clipped Video Preview"
        mediaType="video"
        previewUrl={clippedBlobUrl}
        filename={customFilename}
        extension="webm"
        onFilenameChange={setCustomFilename}
        onDownload={() => {
          if (!clippedBlobUrl) return;
          const a = document.createElement('a');
          a.href = clippedBlobUrl;
          a.download = `${(customFilename || 'localkit-clipped').trim()}.webm`;
          a.click();
          setPreviewModalOpen(false);
        }}
        details={`${(endTime - startTime).toFixed(1)}s clip • WebM`}
      />

      <AdBanner slot="in-tool" />
    </div>
  );
}
