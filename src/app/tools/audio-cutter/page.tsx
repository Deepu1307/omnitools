'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import { formatFileBytes } from '@/lib/imageCompression';
import { Scissors, Upload, Play, Square, Download, Sparkles, ShieldCheck, Volume2 } from 'lucide-react';

function encodeWav16(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

function fmtSec(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return `${m}:${rem}`;
}

export default function AudioCutterPage() {
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [fileTitle, setFileTitle] = useState<string>('trimmed-audio');
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(10);
  const [speed, setSpeed] = useState<number>(1);
  const [gainPct, setGainPct] = useState<number>(100);
  const [fadeInSec, setFadeInSec] = useState<number>(0.2);
  const [fadeOutSec, setFadeOutSec] = useState<number>(0.4);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPlayback = useCallback(() => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch {
        // Ignore already stopped
      }
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback]);

  const drawWaveform = useCallback(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !audioBuffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const dur = Math.max(0.01, audioBuffer.duration);
    const selStartX = (startSec / dur) * w;
    const selEndX = (endSec / dur) * w;

    ctx.fillStyle = 'rgba(79, 70, 229, 0.25)';
    ctx.fillRect(selStartX, 0, Math.max(2, selEndX - selStartX), h);

    const ch = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(ch.length / w));
    const mid = h / 2;

    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const base = x * step;
      for (let i = 0; i < step && base + i < ch.length; i++) {
        const v = ch[base + i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const inSel = x >= selStartX && x <= selEndX;
      ctx.fillStyle = inSel ? '#818cf8' : '#475569';
      const barTop = mid + min * mid * 0.88;
      const barH = Math.max(2, (max - min) * mid * 0.88);
      ctx.fillRect(x, barTop, 1.5, barH);
    }

    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(selStartX, 0, 2, h);
    ctx.fillRect(selEndX - 2, 0, 2, h);
  }, [audioBuffer, startSec, endSec]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  const loadArrayBuffer = async (ab: ArrayBuffer, cleanTitle: string, size: number) => {
    stopPlayback();
    setErrorMsg('');
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new Ctx();
      audioCtxRef.current = ctx;
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      setAudioBuffer(decoded);
      setFileTitle(`${cleanTitle}-cut`);
      setOriginalBytes(size);
      setStartSec(0);
      setEndSec(parseFloat(decoded.duration.toFixed(1)));
    } catch {
      setErrorMsg('Could not decode this audio format in your browser. Try MP3, WAV, OGG, AAC, or M4A.');
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    const ab = await file.arrayBuffer();
    const clean = file.name.replace(/\.[^.]+$/, '') || 'audio';
    await loadArrayBuffer(ab, clean, file.size);
  };

  const handleGenerateSample = async () => {
    const sampleRate = 44100;
    const dur = 6;
    const offline = new OfflineAudioContext(1, sampleRate * dur, sampleRate);
    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
    notes.forEach((freq, idx) => {
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t0 = idx * 0.95;
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.35, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.01, t0 + 0.85);
      osc.connect(gain);
      gain.connect(offline.destination);
      osc.start(t0);
      osc.stop(t0 + 0.9);
    });
    const rendered = await offline.startRendering();
    setAudioBuffer(rendered);
    setFileTitle('sample-chord-cut');
    setOriginalBytes(rendered.length * 2);
    setStartSec(0.5);
    setEndSec(5.2);
    setErrorMsg('');
  };

  const handlePlaySelection = () => {
    if (!audioBuffer) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = audioCtxRef.current || new Ctx();
    audioCtxRef.current = ctx;

    const dur = Math.max(0.1, endSec - startSec);
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.playbackRate.value = speed;

    const gain = ctx.createGain();
    const peakGain = gainPct / 100;
    const now = ctx.currentTime;
    const playDur = dur / speed;

    gain.gain.setValueAtTime(fadeInSec > 0 ? 0.001 : peakGain, now);
    if (fadeInSec > 0) gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(fadeInSec, playDur / 2));
    if (fadeOutSec > 0) {
      const fadeStart = now + Math.max(0, playDur - fadeOutSec);
      gain.gain.setValueAtTime(peakGain, fadeStart);
      gain.gain.linearRampToValueAtTime(0.001, now + playDur);
    }

    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => setIsPlaying(false);
    sourceNodeRef.current = src;
    setIsPlaying(true);
    src.start(0, startSec, dur);
  };

  const handleExportWav = async () => {
    if (!audioBuffer) return;
    setIsExporting(true);
    try {
      const trimDur = Math.max(0.1, endSec - startSec);
      const outDur = trimDur / speed;
      const sampleRate = audioBuffer.sampleRate;
      const outFrames = Math.max(1, Math.round(outDur * sampleRate));
      const offline = new OfflineAudioContext(audioBuffer.numberOfChannels, outFrames, sampleRate);

      const src = offline.createBufferSource();
      src.buffer = audioBuffer;
      src.playbackRate.value = speed;

      const gain = offline.createGain();
      const peakGain = gainPct / 100;
      gain.gain.setValueAtTime(fadeInSec > 0 ? 0.001 : peakGain, 0);
      if (fadeInSec > 0) gain.gain.linearRampToValueAtTime(peakGain, Math.min(fadeInSec, outDur / 2));
      if (fadeOutSec > 0) {
        const fStart = Math.max(0, outDur - fadeOutSec);
        gain.gain.setValueAtTime(peakGain, fStart);
        gain.gain.linearRampToValueAtTime(0.001, outDur);
      }

      src.connect(gain);
      gain.connect(offline.destination);
      src.start(0, startSec, trimDur);

      const rendered = await offline.startRendering();
      const wavBlob = encodeWav16(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileTitle.trim() || 'trimmed-audio'}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Audio Cutter, Speed & Fade Trimmer" slug="audio-cutter" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Scissors className="w-3.5 h-3.5" />
          <span>Web Audio API • Trim, Fade &amp; Speed • Zero Server Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Audio Cutter, Speed &amp; Fade Trimmer
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Cut voice memos, podcasts, ringtones, and music clips with live waveform view, smooth fade in/out, playback speed, and clean WAV export.
        </p>
      </div>

      {!audioBuffer ? (
        <div className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-10 text-center space-y-4">
          {errorMsg && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{errorMsg}</div>}
          <Volume2 className="w-10 h-10 text-indigo-600 mx-auto" />
          <div>
            <h3 className="text-lg font-bold text-slate-900">Select an Audio File to Trim Locally</h3>
            <p className="text-xs text-slate-400 mt-1">Supports MP3, WAV, M4A, OGG, AAC, and FLAC</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <label className="cursor-pointer px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow">
              <Upload className="w-4 h-4" />
              <span>Choose Audio File</span>
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
            </label>
            <button
              type="button"
              onClick={handleGenerateSample}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Try Sample 6s Audio</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Duration: {fmtSec(audioBuffer.duration)} • Selection: {fmtSec(endSec - startSec)}
              </p>
              <p className="text-[11px] text-slate-400">
                {audioBuffer.sampleRate} Hz • {audioBuffer.numberOfChannels} ch • Source {formatFileBytes(originalBytes)}
              </p>
            </div>
            <label className="cursor-pointer text-xs font-bold text-indigo-600 hover:underline">
              Load Another File
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
            </label>
          </div>

          <canvas ref={waveCanvasRef} width={820} height={150} className="w-full h-36 rounded-2xl border border-slate-800" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Trim Start</span>
                <span>{fmtSec(startSec)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0, endSec - 0.2)}
                step={0.1}
                value={startSec}
                onChange={(e) => setStartSec(parseFloat(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Trim End</span>
                <span>{fmtSec(endSec)}</span>
              </div>
              <input
                type="range"
                min={Math.min(audioBuffer.duration, startSec + 0.2)}
                max={audioBuffer.duration}
                step={0.1}
                value={endSec}
                onChange={(e) => setEndSec(parseFloat(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">Speed ({speed}×)</label>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value={0.75}>0.75× Slower</option>
                <option value={1}>1.0× Normal</option>
                <option value={1.25}>1.25× Faster</option>
                <option value={1.5}>1.5× Fast</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">Volume ({gainPct}%)</label>
              <input type="range" min={25} max={200} step={5} value={gainPct} onChange={(e) => setGainPct(Number(e.target.value))} className="w-full accent-indigo-600 mt-2" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">Fade In ({fadeInSec}s)</label>
              <input type="range" min={0} max={3} step={0.2} value={fadeInSec} onChange={(e) => setFadeInSec(parseFloat(e.target.value))} className="w-full accent-indigo-600 mt-2" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">Fade Out ({fadeOutSec}s)</label>
              <input type="range" min={0} max={3} step={0.2} value={fadeOutSec} onChange={(e) => setFadeOutSec(parseFloat(e.target.value))} className="w-full accent-indigo-600 mt-2" />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
            <FilenameInput value={fileTitle} onChange={setFileTitle} extension="wav" label="Output Filename" className="flex-1 min-w-[180px]" />
            <button
              type="button"
              onClick={handlePlaySelection}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Stop Preview' : 'Play Selection'}</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportWav}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Exporting WAV...' : 'Download WAV'}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Decoded &amp; trimmed in browser RAM using Web Audio API. Zero server uploads.</span>
          </p>
        </div>
      )}

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
