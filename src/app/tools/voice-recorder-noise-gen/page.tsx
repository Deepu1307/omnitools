'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  Download,
  Headphones,
  Volume2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { FilenameInput } from '@/components/OutputPreviewModal';
import { encodeWav16 } from '@/lib/audioEngine';

type StudioTab = 'recorder' | 'noise';
type NoisePreset = 'white' | 'pink' | 'brown' | 'rain' | 'binaural_40' | 'binaural_10' | 'binaural_6';

const NOISE_OPTIONS: { id: NoisePreset; title: string; subtitle: string }[] = [
  { id: 'brown', title: 'Deep Brown Noise', subtitle: 'Warm low rumble for deep focus & sleep' },
  { id: 'pink', title: 'Balanced Pink Noise', subtitle: 'Soft waterfall tone masking distractions' },
  { id: 'white', title: 'Crisp White Noise', subtitle: 'Classic even static spectrum' },
  { id: 'rain', title: 'Gentle Rain Loop', subtitle: 'Filtered soft rainfall texture' },
  { id: 'binaural_40', title: '40 Hz Gamma Focus', subtitle: '200 Hz L / 240 Hz R (Use headphones)' },
  { id: 'binaural_10', title: '10 Hz Alpha Calm', subtitle: '180 Hz L / 190 Hz R (Use headphones)' },
  { id: 'binaural_6', title: '6 Hz Theta Meditation', subtitle: '160 Hz L / 166 Hz R (Use headphones)' },
];

const FAQS = [
  {
    q: 'Can I export a custom White Noise or Brown Noise loop to play offline?',
    a: 'Yes. Pick your soundscape, select 10s, 30s, or 60s duration, and click Export Loop WAV to download a clean stereo file.',
  },
  {
    q: 'Does the Voice Recorder work on mobile browsers too?',
    a: 'Yes. Tap Start Recording, allow microphone access in Chrome or Safari, watch the live level meter, and save your recording immediately.',
  },
];

function fillNoiseSample(preset: NoisePreset, length: number, sampleRate: number): AudioBuffer {
  const buf = new AudioBuffer({ numberOfChannels: 2, length, sampleRate });
  const left = buf.getChannelData(0);
  const right = buf.getChannelData(1);

  if (preset.startsWith('binaural_')) {
    const diff = preset === 'binaural_40' ? 40 : preset === 'binaural_10' ? 10 : 6;
    const base = preset === 'binaural_40' ? 200 : preset === 'binaural_10' ? 180 : 160;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      left[i] = 0.28 * Math.sin(2 * Math.PI * base * t);
      right[i] = 0.28 * Math.sin(2 * Math.PI * (base + diff) * t);
    }
    return buf;
  }

  for (let ch = 0; ch < 2; ch++) {
    const out = ch === 0 ? left : right;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastBrown = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (preset === 'white') {
        out[i] = white * 0.24;
      } else if (preset === 'pink' || preset === 'rain') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        let pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
        if (preset === 'rain') {
          const swell = 0.72 + 0.28 * Math.sin((i / sampleRate) * 0.45);
          pink *= swell;
        }
        out[i] = Math.max(-1, Math.min(1, pink));
      } else {
        // Brown noise
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        out[i] = Math.max(-1, Math.min(1, lastBrown * 1.9));
      }
    }
  }
  return buf;
}

export default function VoiceRecorderNoiseGenPage() {
  const [tab, setTab] = useState<StudioTab>('recorder');

  // Voice Recorder state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recFilename, setRecFilename] = useState('voice-note');
  const [recError, setRecError] = useState('');

  // Noise Generator state
  const [noisePreset, setNoisePreset] = useState<NoisePreset>('brown');
  const [noiseVolume, setNoiseVolume] = useState<number>(65);
  const [isNoisePlaying, setIsNoisePlaying] = useState<boolean>(false);
  const [exportSec, setExportSec] = useState<number>(30);
  const [noiseFilename, setNoiseFilename] = useState<string>('brown-noise-loop');

  const meterCanvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const analyserCtxRef = useRef<AudioContext | null>(null);

  const noiseCtxRef = useRef<AudioContext | null>(null);
  const noiseSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        noiseSrcRef.current?.stop();
      } catch (_) {}
      noiseCtxRef.current?.close().catch(() => {});
      analyserCtxRef.current?.close().catch(() => {});
    };
  }, [recordedUrl]);

  const stopNoise = () => {
    try {
      noiseSrcRef.current?.stop();
    } catch (_) {}
    noiseSrcRef.current = null;
    setIsNoisePlaying(false);
  };

  const toggleNoisePlay = async () => {
    if (isNoisePlaying) {
      stopNoise();
      return;
    }
    const ctx = noiseCtxRef.current || new AudioContext();
    noiseCtxRef.current = ctx;
    if (ctx.state === 'suspended') await ctx.resume();

    const loopBuf = fillNoiseSample(noisePreset, ctx.sampleRate * 4, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = loopBuf;
    src.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = noiseVolume / 100;
    src.connect(gain);
    gain.connect(ctx.destination);

    noiseSrcRef.current = src;
    noiseGainRef.current = gain;
    src.start(0);
    setIsNoisePlaying(true);
  };

  useEffect(() => {
    if (noiseGainRef.current) {
      noiseGainRef.current.gain.value = noiseVolume / 100;
    }
  }, [noiseVolume]);

  useEffect(() => {
    if (isNoisePlaying) {
      stopNoise();
    }
    setNoiseFilename(`${noisePreset.replace('_', '-')}-loop`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noisePreset]);

  const handleExportNoiseWav = () => {
    const buf = fillNoiseSample(noisePreset, 44100 * exportSec, 44100);
    const wav = encodeWav16(buf);
    const u = URL.createObjectURL(wav);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${(noiseFilename || 'focus-audio').trim()}.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const drawMeter = (analyser: AnalyserNode) => {
    const canvas = meterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const render = () => {
      analyser.getByteTimeDomainData(data);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const slice = canvas.width / data.length;
      let x = 0;
      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += slice;
      }
      ctx.stroke();
      rafRef.current = requestAnimationFrame(render);
    };
    render();
  };

  const startRecording = async () => {
    setRecError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setRecError('Microphone recording is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const actx = analyserCtxRef.current || new AudioContext();
      analyserCtxRef.current = actx;
      const src = actx.createMediaStreamSource(stream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      drawMeter(analyser);

      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };

      mediaRecRef.current = mr;
      mr.start(250);
      setElapsedSec(0);
      setIsRecording(true);
      setIsPaused(false);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } catch (_) {
      setRecError('Microphone permission was denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
    setIsRecording(false);
    setIsPaused(false);
  };

  const togglePauseRec = () => {
    const mr = mediaRecRef.current;
    if (!mr) return;
    if (isPaused) {
      mr.resume();
      setIsPaused(false);
      timerRef.current = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    } else {
      mr.pause();
      setIsPaused(true);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const downloadRecordedWav = async () => {
    if (!recordedBlob) return;
    try {
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(await recordedBlob.arrayBuffer());
      const wav = encodeWav16(decoded);
      ctx.close().catch(() => {});
      const u = URL.createObjectURL(wav);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${(recFilename || 'voice-note').trim()}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    } catch (_) {
      const u = URL.createObjectURL(recordedBlob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `${(recFilename || 'voice-note').trim()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Voice Recorder & Focus Noise Generator" slug="voice-recorder-noise-gen" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Mic className="w-3.5 h-3.5" />
          <span>Browser Voice Recorder (WAV) • White/Brown Noise &amp; Binaural Beats</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Voice Recorder &amp; Focus Noise Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Record crystal-clear voice notes privately with live waveform monitoring, or stream &amp; export Brown/Pink/White Noise and Focus Binaural Beats.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('recorder')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'recorder'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>Voice &amp; Mic Recorder</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('noise')}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'noise'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>Focus Noise &amp; Binaural Beats</span>
          </button>
        </div>

        {tab === 'recorder' ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-900 p-4 text-white space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="inline-flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isRecording && !isPaused ? 'bg-rose-500 animate-pulse' : 'bg-slate-500'}`} />
                  {isRecording ? (isPaused ? 'Paused' : 'Recording...') : 'Ready to record'}
                </span>
                <span className="font-mono text-sm">
                  {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:{String(elapsedSec % 60).padStart(2, '0')}
                </span>
              </div>
              <canvas
                ref={meterCanvasRef}
                width={720}
                height={110}
                className="w-full h-24 rounded-xl bg-slate-950"
              />
            </div>

            {recError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{recError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md"
                >
                  <Mic className="w-4 h-4" />
                  <span>Start Recording</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={togglePauseRec}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                  >
                    <Square className="w-4 h-4" />
                    <span>Stop</span>
                  </button>
                </>
              )}
            </div>

            {recordedUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <audio src={recordedUrl} controls className="w-full" />
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <FilenameInput
                      value={recFilename}
                      onChange={setRecFilename}
                      extension="wav"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={downloadRecordedWav}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download WAV</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {NOISE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNoisePreset(opt.id)}
                  className={`text-left p-3.5 rounded-2xl border transition-all ${
                    noisePreset === opt.id
                      ? 'bg-indigo-50 border-indigo-600 ring-2 ring-indigo-200'
                      : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <p className="text-xs font-extrabold text-slate-900">{opt.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{opt.subtitle}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span className="inline-flex items-center gap-1"><Volume2 className="w-3.5 h-3.5" /> Playback Volume</span>
                  <span>{noiseVolume}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={noiseVolume}
                  onChange={(e) => setNoiseVolume(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Export Loop Duration</label>
                <select
                  value={exportSec}
                  onChange={(e) => setExportSec(Number(e.target.value))}
                  aria-label="Export loop duration"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value={10}>10 Seconds (~1.7 MB WAV)</option>
                  <option value={30}>30 Seconds (~5.2 MB WAV)</option>
                  <option value={60}>60 Seconds (~10.5 MB WAV)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <FilenameInput
                  value={noiseFilename}
                  onChange={setNoiseFilename}
                  extension="wav"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleNoisePlay}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm ${
                    isNoisePlaying
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isNoisePlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isNoisePlaying ? 'Stop Soundscape' : 'Play Continuous Loop'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportNoiseWav}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export WAV Loop</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser Web Audio API • Zero microphone or audio uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />
    </div>
  );
}
