'use client';

import React, { useState, useEffect, useMemo } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import { loadHealthProfile, saveHealthProfile } from '@/lib/healthProfile';
import { Activity, Heart, Timer, ShieldCheck } from 'lucide-react';

const RACE_PRESETS = [
  { label: '1500m', km: 1.5 },
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: 'Half Marathon', km: 21.0975 },
  { label: 'Marathon', km: 42.195 },
];

function fmtPace(secPerUnit: number): string {
  if (!isFinite(secPerUnit) || secPerUnit <= 0) return '0:00';
  const m = Math.floor(secPerUnit / 60);
  const s = Math.round(secPerUnit % 60);
  if (s === 60) return `${m + 1}:00`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function fmtTime(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export default function RunningPaceCalculatorPage() {
  const [unit, setUnit] = useState<'km' | 'mi'>('km');
  const [distance, setDistance] = useState<number>(10);
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(50);
  const [seconds, setSeconds] = useState<number>(0);
  const [age, setAge] = useState<number>(28);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const profile = loadHealthProfile();
    setAge(profile.age);
    if (profile.unitSystem === 'imperial') setUnit('mi');
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (age >= 10 && age <= 100) {
      saveHealthProfile({ age, unitSystem: unit === 'mi' ? 'imperial' : 'metric' });
    }
  }, [loaded, age, unit]);

  const metrics = useMemo(() => {
    const distKm = unit === 'km' ? distance : distance * 1.60934;
    const distMi = unit === 'mi' ? distance : distance / 1.60934;
    const totalSec = Math.max(1, hours * 3600 + minutes * 60 + seconds);

    const secPerKm = totalSec / Math.max(0.01, distKm);
    const secPerMi = totalSec / Math.max(0.01, distMi);
    const speedKmh = (distKm / totalSec) * 3600;
    const speedMph = (distMi / totalSec) * 3600;

    const maxHr = Math.round(208 - 0.7 * age);
    const zones = [
      { zone: 'Zone 1 • Recovery', pct: '50–60%', range: `${Math.round(maxHr * 0.5)}–${Math.round(maxHr * 0.6)} bpm` },
      { zone: 'Zone 2 • Aerobic Base', pct: '60–70%', range: `${Math.round(maxHr * 0.6)}–${Math.round(maxHr * 0.7)} bpm` },
      { zone: 'Zone 3 • Tempo', pct: '70–80%', range: `${Math.round(maxHr * 0.7)}–${Math.round(maxHr * 0.8)} bpm` },
      { zone: 'Zone 4 • Threshold', pct: '80–90%', range: `${Math.round(maxHr * 0.8)}–${Math.round(maxHr * 0.9)} bpm` },
      { zone: 'Zone 5 • VO₂ Max', pct: '90–100%', range: `${Math.round(maxHr * 0.9)}–${maxHr} bpm` },
    ];

    const raceSplits = RACE_PRESETS.map((r) => ({
      label: r.label,
      finish: fmtTime(secPerKm * r.km),
    }));

    return { secPerKm, secPerMi, speedKmh, speedMph, maxHr, zones, raceSplits };
  }, [unit, distance, hours, minutes, seconds, age]);

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Running Pace, Race Splits & HR Zones Calculator" slug="running-pace-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Timer className="w-3.5 h-3.5" />
          <span>Pace /km &amp; /mi • Race Finish Predictor • Heart Rate Zones</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Running Pace, Race Splits &amp; HR Zone Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Compute per-km and per-mile running pace, predicted 5K–Marathon times, and personalized aerobic heart rate zones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-800">Distance &amp; Time</h3>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  if (unit !== 'km') {
                    setDistance(parseFloat((distance * 1.60934).toFixed(2)));
                    setUnit('km');
                  }
                }}
                className={`px-2.5 py-1 rounded-md ${unit === 'km' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}`}
              >
                km
              </button>
              <button
                type="button"
                onClick={() => {
                  if (unit !== 'mi') {
                    setDistance(parseFloat((distance / 1.60934).toFixed(2)));
                    setUnit('mi');
                  }
                }}
                className={`px-2.5 py-1 rounded-md ${unit === 'mi' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}`}
              >
                miles
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RACE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setDistance(unit === 'km' ? p.km : parseFloat((p.km / 1.60934).toFixed(2)))}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">Distance ({unit})</label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={distance}
              onChange={(e) => setDistance(Math.max(0.1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">Target / Finish Time</label>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block">Hours</span>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={hours}
                  onChange={(e) => setHours(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Minutes</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={minutes}
                  onChange={(e) => setMinutes(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Seconds</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={seconds}
                  onChange={(e) => setSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-slate-600 block mb-1">Your Age (for Heart Rate Zones)</label>
            <input
              type="number"
              min={10}
              max={100}
              value={age}
              onChange={(e) => setAge(Math.max(10, Math.min(100, Number(e.target.value) || 28)))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-lg grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase text-emerald-400 block">Pace / km</span>
              <span className="text-3xl font-black">{fmtPace(metrics.secPerKm)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-sky-400 block">Pace / mi</span>
              <span className="text-3xl font-black">{fmtPace(metrics.secPerMi)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Speed (km/h)</span>
              <span className="text-xl font-bold">{metrics.speedKmh.toFixed(1)}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Speed (mph)</span>
              <span className="text-xl font-bold">{metrics.speedMph.toFixed(1)}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>Projected Race Times at This Pace</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {metrics.raceSplits.map((r) => (
                <div key={r.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 block">{r.label}</span>
                  <span className="text-sm font-black text-slate-900">{r.finish}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                <span>Heart Rate Training Zones</span>
              </h3>
              <span className="text-xs font-bold text-slate-600">Est. Max HR: {metrics.maxHr} bpm</span>
            </div>
            <div className="space-y-2">
              {metrics.zones.map((z) => (
                <div key={z.zone} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
                  <span className="font-bold text-slate-800">{z.zone}</span>
                  <span className="text-slate-400">{z.pct}</span>
                  <span className="font-bold text-emerald-700">{z.range}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Age &amp; units sync locally inside your browser only.</span>
          </p>
        </div>
      </div>

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
