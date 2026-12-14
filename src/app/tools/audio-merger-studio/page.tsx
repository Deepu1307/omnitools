'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sliders,
  Upload,
  Play,
  Square,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ShieldCheck,
  Loader2,
  Volume2,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { FilenameInput } from '@/components/OutputPreviewModal';
import {
  applyAudioEffectsOffline,
  createDemoMelodyBuffer,
  encodeWav16,
  mergeWithCrossfade,
  reverseAudioBuffer,
  trimSilenceFromBuffer,
} from '@/lib/audioEngine';
import { formatFileBytes } from '@/lib/imageCompression';

interface TrackEntry {
  id: string;
  name: string;
  buffer: AudioBuffer;
  durationSec: number;
}

const FAQS = [
  {
    q: 'Which audio formats can I load into Audio Merger & EQ Studio?',
    a: 'Your browser natively decodes MP3, WAV, M4A, AAC, OGG, FLAC, and WebM audio tracks directly in memory with zero server uploads.',
  },
  {
    q: 'What does Remove Leading/Trailing Silence do?',
    a: 'It automatically trims quiet dead-air gaps from the beginning and end of each track before merging and applying EQ.',
  },
];

function fmtDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export default function AudioMergerStudioPage() {
  const [tracks, setTracks] = useState<TrackEntry[]>([]);
  const [crossfadeSec, setCrossfadeSec] = useState<number>(1.0);
  const [volumePct, setVolumePct] = useState<number>(120);
  const [bassDb, setBassDb] = useState<number>(3);
  const [midDb, setMidDb] = useState<number>(0);
  const [trebleDb, setTrebleDb] = useState<number>(1);
  const [speed, setSpeed] = useState<number>(1.0);
  const [normalizePeak, setNormalizePeak] = useState<boolean>(true);
  const [trimSilence, setTrimSilence] = useState<boolean>(false);
  const [reverseAudio, setReverseAudio] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [customFilename, setCustomFilename] = useState<string>('localkit-mixed-audio');

  const inputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const srcNodeRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => {
      if (srcNodeRef.current) {
        try {
          srcNodeRef.current.stop();
        } catch (_) {}
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const stopAudio = () => {
    if (srcNodeRef.current) {
      try {
        srcNodeRef.current.stop();
      } catch (_) {}
      srcNodeRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const ctx = audioCtxRef.current || new AudioContext();
    audioCtxRef.current = ctx;

    const added: TrackEntry[] = [];
    for (const f of Array.from(fileList)) {
      try {
        const ab = await f.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          buffer: decoded,
          durationSec: decoded.duration,
        });
      } catch (_) {
        setError(`Could not decode "${f.name}". Try MP3, WAV, M4A, or OGG.`);
      }
    }
    if (added.length > 0) {
      setTracks((prev) => [...prev, ...added]);
    }
  };

  const addDemoTracks = () => {
    const t1: TrackEntry = {
      id: `demo-1-${Date.now()}`,
      name: 'Demo Melody A (C-Major).wav',
      buffer: createDemoMelodyBuffer(261.63, 2.2),
      durationSec: 2.2,
    };
    const t2: TrackEntry = {
      id: `demo-2-${Date.now()}`,
      name: 'Demo Melody B (G-Major).wav',
      buffer: createDemoMelodyBuffer(392.0, 2.2),
      durationSec: 2.2,
    };
    setTracks((prev) => [...prev, t1, t2]);
  };

  const buildProcessedBuffer = async (): Promise<AudioBuffer> => {
    let working = tracks.map((t) =>
      trimSilence ? trimSilenceFromBuffer(t.buffer, 0.015) : t.buffer
    );
    let merged = mergeWithCrossfade(working, crossfadeSec);
    if (reverseAudio) {
      merged = reverseAudioBuffer(merged);
    }
    return applyAudioEffectsOffline(merged, {
      volumePct,
      bassDb,
      midDb,
      trebleDb,
      speed,
      normalizePeak,
    });
  };

  const handlePreviewToggle = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }
    if (tracks.length === 0) return;
    const ctx = audioCtxRef.current || new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();

    const processed = await buildProcessedBuffer();
    const src = ctx.createBufferSource();
    src.buffer = processed;
    src.connect(ctx.destination);
    src.onended = () => setIsPlaying(false);
    srcNodeRef.current = src;
    src.start(0);
    setIsPlaying(true);
  };

  const handleExportWav = async () => {
    if (tracks.length === 0) return;
    setIsExporting(true);
    try {
      const processed = await buildProcessedBuffer();
      const wavBlob = encodeWav16(processed);
      const u = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${(customFilename || 'localkit-mixed-audio').trim()}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    } finally {
      setIsExporting(false);
    }
  };

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= tracks.length) return;
    setTracks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const totalRawSec = tracks.reduce((s, t) => s + t.durationSec, 0);
  const estOutputBytes = Math.round((totalRawSec / Math.max(0.5, speed)) * 44100 * 2 * 2);

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Audio Merger, Volume Booster & EQ Studio" slug="audio-merger-studio" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Sliders className="w-3.5 h-3.5" />
          <span>Merge + Crossfade • 300% Volume • Bass/EQ • Speed &amp; Reverse</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Audio Merger, Volume Booster &amp; EQ Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Combine multiple audio tracks with smooth crossfade, boost volume and bass, tweak 3-band EQ, change speed, or reverse audio 100% locally.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* Upload + Demo */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Add Audio Files (MP3, WAV, M4A)</span>
          </button>
          <button
            type="button"
            onClick={addDemoTracks}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Load 2 Demo Tracks</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

        {/* Track Queue */}
        {tracks.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">
              Track Sequence ({tracks.length} track{tracks.length === 1 ? '' : 's'} • {fmtDur(totalRawSec)} raw)
            </p>
            <div className="space-y-2">
              {tracks.map((tr, i) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{tr.name}</p>
                      <p className="text-[11px] text-slate-500">{fmtDur(tr.durationSec)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveTrack(i, -1)}
                      disabled={i === 0}
                      aria-label="Move track up"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTrack(i, 1)}
                      disabled={i === tracks.length - 1}
                      aria-label="Move track down"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTracks((prev) => prev.filter((x) => x.id !== tr.id))}
                      aria-label="Remove track"
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span className="inline-flex items-center gap-1"><Volume2 className="w-3.5 h-3.5" /> Volume Boost</span>
              <span className="text-indigo-600">{volumePct}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={300}
              step={5}
              value={volumePct}
              onChange={(e) => setVolumePct(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Crossfade Overlap</span>
              <span className="text-indigo-600">{crossfadeSec.toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.2}
              value={crossfadeSec}
              onChange={(e) => setCrossfadeSec(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Speed &amp; Pitch</span>
              <span className="text-indigo-600">{speed.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Bass Boost (Low Shelf)</span>
              <span>{bassDb > 0 ? `+${bassDb}` : bassDb} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={bassDb}
              onChange={(e) => setBassDb(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Mid Presence</span>
              <span>{midDb > 0 ? `+${midDb}` : midDb} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={midDb}
              onChange={(e) => setMidDb(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Treble Crispness</span>
              <span>{trebleDb > 0 ? `+${trebleDb}` : trebleDb} dB</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={trebleDb}
              onChange={(e) => setTrebleDb(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={normalizePeak}
              onChange={(e) => setNormalizePeak(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span>Auto-Normalize Loudness (Prevent Clipping)</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={trimSilence}
              onChange={(e) => setTrimSilence(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span>Remove Leading/Trailing Silence</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={reverseAudio}
              onChange={(e) => setReverseAudio(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <span>Reverse Final Audio</span>
          </label>
        </div>

        {/* Export Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-slate-100">
          <div className="flex-1">
            <FilenameInput
              value={customFilename}
              onChange={setCustomFilename}
              extension="wav"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePreviewToggle}
              disabled={tracks.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800"
            >
              {isPlaying ? <Square className="w-3.5 h-3.5 text-rose-600" /> : <Play className="w-3.5 h-3.5 text-indigo-600" />}
              <span>{isPlaying ? 'Stop Preview' : 'Play Mix Preview'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportWav}
              disabled={tracks.length === 0 || isExporting}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-sm"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>Export WAV {tracks.length > 0 ? `(~${formatFileBytes(estOutputBytes)})` : ''}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Web Audio API OfflineAudioContext processing • Zero file uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />
    </div>
  );
}
