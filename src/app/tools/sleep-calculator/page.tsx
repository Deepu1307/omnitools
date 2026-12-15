'use client';

import React, { useState, useMemo } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import { Moon, Sun, ShieldCheck, Clock, Copy, Check, Coffee } from 'lucide-react';

function formatTime12(totalMinutes: number): string {
  const m = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, '0')} ${ampm}`;
}

export default function SleepCalculatorPage() {
  const [mode, setMode] = useState<'wake' | 'bed'>('wake');
  const [timeStr, setTimeStr] = useState<string>('07:00');
  const [latencyMin, setLatencyMin] = useState<number>(15);
  const [copiedSchedule, setCopiedSchedule] = useState<boolean>(false);

  const nowNaps = useMemo(() => {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return [
      { label: '20-min Power Nap', wake: formatTime12(nowMin + 20 + latencyMin), note: 'Alertness boost, no grogginess' },
      { label: '90-min Full Cycle', wake: formatTime12(nowMin + 90 + latencyMin), note: 'Complete REM + deep recovery' },
    ];
  }, [latencyMin]);

  const cycles = useMemo(() => {
    const [hh, mm] = timeStr.split(':').map((n) => parseInt(n, 10) || 0);
    const baseMin = hh * 60 + mm;

    return [6, 5, 4, 3].map((count) => {
      const sleepMin = count * 90;
      const targetMin = mode === 'wake' ? baseMin - sleepMin - latencyMin : baseMin + sleepMin + latencyMin;
      const hours = (sleepMin / 60).toFixed(1).replace(/\.0$/, '');
      const quality =
        count >= 5 ? 'Recommended' : count === 4 ? 'Minimum Rest' : 'Power / Short Night';
      const tone =
        count >= 5
          ? 'border-indigo-400 bg-indigo-500/15 text-indigo-100'
          : 'border-white/15 bg-white/5 text-slate-200';
      return {
        count,
        hours,
        timeLabel: formatTime12(targetMin),
        quality,
        tone,
      };
    });
  }, [mode, timeStr, latencyMin]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Sleep Cycle & Bedtime Calculator" slug="sleep-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <Moon className="w-3.5 h-3.5" />
          <span>90-Minute REM / NREM Sleep Cycles • Zero Data Stored</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Sleep Cycle &amp; Bedtime Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Find ideal bedtimes or alarm times aligned with complete 90-minute sleep cycles so you wake up refreshed instead of groggy.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => {
                setMode('wake');
                setTimeStr('07:00');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                mode === 'wake' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Wake Up At</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('bed');
                setTimeStr('22:30');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                mode === 'bed' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Go to Bed At</span>
            </button>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
              {mode === 'wake' ? 'Target Wake-Up Time' : 'Target Bedtime'}
            </label>
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value || '07:00')}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xl font-black text-slate-900"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Time to Fall Asleep
              </span>
              <span>{latencyMin} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={5}
              value={latencyMin}
              onChange={(e) => setLatencyMin(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setMode('bed');
              setTimeStr(
                `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
              );
            }}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            Calculate Alarm If I Sleep Right Now
          </button>
        </div>

        <div className="md:col-span-7 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 block">
                {mode === 'wake' ? 'Best Times to Go to Bed' : 'Best Times to Wake Up'}
              </span>
              <p className="text-xs text-slate-300 mt-0.5">
                Includes {latencyMin} minutes to fall asleep + complete 90-minute cycles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const txt = cycles.map((c) => `${c.timeLabel} (${c.hours}h / ${c.count} cycles)`).join('\n');
                navigator.clipboard.writeText(txt);
                setCopiedSchedule(true);
                setTimeout(() => setCopiedSchedule(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
            >
              {copiedSchedule ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSchedule ? 'Copied!' : 'Copy Times'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cycles.map((c) => (
              <div key={c.count} className={`p-4 rounded-xl border ${c.tone}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-2xl font-black">{c.timeLabel}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10">
                    {c.count} cycles
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  {c.hours} hrs sleep • <span className="font-semibold text-white">{c.quality}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
            {nowNaps.map((nap) => (
              <div key={nap.label} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-indigo-300 inline-flex items-center gap-1">
                    <Coffee className="w-3 h-3" /> {nap.label}
                  </span>
                  <p className="text-[11px] text-slate-400">{nap.note}</p>
                </div>
                <span className="text-sm font-black text-white shrink-0">{nap.wake}</span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-white/10">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Adults typically feel most rested after 5–6 cycles (7.5–9 hours).</span>
          </p>
        </div>
      </div>

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
