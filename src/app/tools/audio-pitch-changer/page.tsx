'use client';

import React, { useState, useRef } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { Music, Upload, Play, Square, Download, RotateCcw, ShieldCheck } from 'lucide-react';

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

const FAQS = [
  {
    q: 'How do I lower or raise the key of a song for karaoke?',
    a: 'Upload your MP3, WAV, or M4A file, drag the Pitch (Semitones) slider down (e.g. -2) to lower the key or up (e.g. +2) to raise it, preview live, and click Export WAV.',
  },
  {
    q: 'Are my audio files uploaded to a server?',
    a: 'No. All audio decoding, pitch shifting, and WAV rendering happen 100% locally in your browser using the Web Audio API.',
  },
];

export default function AudioPitchChangerPage() {
  const [fileName, setFileName] = useState<string>('');
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [semitones, setSemitones] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopPlayback = () => {
    try {
      sourceRef.current?.stop();
    } catch {
      // ignore
    }
    sourceRef.current = null;
    setIsPlaying(false);
  };

  const handleFile = async (file: File) => {
    stopPlayback();
    setError('');
    try {
      const arrayBuf = await file.arrayBuffer();
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const decoded = await ctx.decodeAudioData(arrayBuf);
      ctxRef.current = ctx;
      setAudioBuffer(decoded);
      setFileName(file.name.replace(/\.[^/.]+$/, ''));
    } catch {
      setError('Could not decode this audio file. Try MP3, WAV, M4A, or OGG.');
    }
  };

  const togglePlay = () => {
    if (!audioBuffer) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }
    const ctx = ctxRef.current || new AudioContext();
    ctxRef.current = ctx;
    if (ctx.state === 'suspended') ctx.resume();

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.detune.value = semitones * 100;
    src.playbackRate.value = speed;
    src.connect(ctx.destination);
    src.onended = () => setIsPlaying(false);
    src.start(0);
    sourceRef.current = src;
    setIsPlaying(true);
  };

  const exportWav = async () => {
    if (!audioBuffer) return;
    setIsExporting(true);
    try {
      const pitchFactor = Math.pow(2, semitones / 12);
      const effectiveRate = speed * pitchFactor;
      const outLength = Math.max(1, Math.ceil(audioBuffer.length / effectiveRate));
      const offline = new OfflineAudioContext(audioBuffer.numberOfChannels, outLength, audioBuffer.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = audioBuffer;
      src.detune.value = semitones * 100;
      src.playbackRate.value = speed;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName || 'audio'}_${semitones >= 0 ? `+${semitones}` : semitones}st.wav`;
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
        <ShareToolButton toolName="Audio Pitch & Speed Changer" slug="audio-pitch-changer" />
      </div>

      <div className="mb-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-3">
          <Music className="w-3.5 h-3.5" />
          <span>Audio Studio • Semitone &amp; Speed Shifter</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Audio Pitch &amp; Key Changer
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Shift song key in semitones (-12 to +12) or adjust playback speed 100% privately in your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
        <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 cursor-pointer transition-colors">
          <Upload className="w-6 h-6 text-indigo-600 mb-2" />
          <span className="text-sm font-bold text-slate-800">
            {fileName ? `Loaded: ${fileName}` : 'Click to upload MP3, WAV, M4A, or OGG'}
          </span>
          <span className="text-xs text-slate-500 mt-1">100% local — never uploaded</span>
          <input
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </label>

        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Pitch / Key (Semitones)</span>
              <span className="text-indigo-600">{semitones > 0 ? `+${semitones}` : semitones} st</span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={semitones}
              onChange={(e) => setSemitones(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Playback Speed</span>
              <span className="text-indigo-600">{speed.toFixed(2)}x</span>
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
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!audioBuffer}
            onClick={togglePlay}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Stop Preview' : 'Play Preview'}</span>
          </button>

          <button
            type="button"
            disabled={!audioBuffer || isExporting}
            onClick={exportWav}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Rendering WAV...' : 'Export WAV'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSemitones(0);
              setSpeed(1);
            }}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% browser-processed audio. Your files never leave your device.</span>
        </p>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
