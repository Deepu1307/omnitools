'use client';

import React, { useState, useMemo } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { Heart, Activity, Flame, Zap, ShieldCheck } from 'lucide-react';

type Method = 'karvonen' | 'percent_max';

const ZONES = [
  {
    zone: 'Zone 1',
    name: 'Recovery / Warm-Up',
    pctMin: 50,
    pctMax: 60,
    benefit: 'Active recovery, light walking, blood flow & warm-up',
    color: 'bg-sky-50 border-sky-200 text-sky-900',
    badge: 'bg-sky-100 text-sky-800',
  },
  {
    zone: 'Zone 2',
    name: 'Fat Burn / Aerobic Base',
    pctMin: 60,
    pctMax: 70,
    benefit: 'Endurance base, fat oxidation, conversational pace',
    color: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  {
    zone: 'Zone 3',
    name: 'Aerobic / Tempo',
    pctMin: 70,
    pctMax: 80,
    benefit: 'Cardiovascular fitness, steady-state running & cycling',
    color: 'bg-amber-50 border-amber-200 text-amber-900',
    badge: 'bg-amber-100 text-amber-800',
  },
  {
    zone: 'Zone 4',
    name: 'Lactate Threshold',
    pctMin: 80,
    pctMax: 90,
    benefit: 'Speed endurance, race pace & threshold tolerance',
    color: 'bg-orange-50 border-orange-200 text-orange-900',
    badge: 'bg-orange-100 text-orange-800',
  },
  {
    zone: 'Zone 5',
    name: 'VO2 Max / Peak',
    pctMin: 90,
    pctMax: 100,
    benefit: 'Maximum sprint power, HIIT intervals & anaerobic peak',
    color: 'bg-rose-50 border-rose-200 text-rose-900',
    badge: 'bg-rose-100 text-rose-800',
  },
];

const FAQS = [
  {
    q: 'What is the difference between Karvonen (HRR) and Standard % Max HR?',
    a: 'Standard % Max HR calculates zones directly from your Maximum Heart Rate (e.g. 220 − Age). The Karvonen method factors in your Resting Heart Rate (Heart Rate Reserve = Max HR − Resting HR), giving more personalized zones for fit individuals.',
  },
  {
    q: 'Which heart rate zone is best for fat burning and endurance?',
    a: 'Zone 2 (60–70% of Max HR or HRR) is ideal for building aerobic base and maximizing fat oxidation while keeping effort sustainable.',
  },
];

export default function HeartRateZonesCalculatorPage() {
  const [age, setAge] = useState<number>(30);
  const [restingHr, setRestingHr] = useState<number>(62);
  const [customMaxHr, setCustomMaxHr] = useState<string>('');
  const [method, setMethod] = useState<Method>('karvonen');

  const maxHr = useMemo(() => {
    const parsed = Number(customMaxHr);
    if (customMaxHr.trim() !== '' && Number.isFinite(parsed) && parsed >= 100 && parsed <= 230) {
      return Math.round(parsed);
    }
    return Math.max(100, Math.round(220 - Math.min(100, Math.max(10, age))));
  }, [age, customMaxHr]);

  const hrr = Math.max(20, maxHr - Math.min(120, Math.max(35, restingHr)));

  const computedZones = useMemo(() => {
    return ZONES.map((z) => {
      const low =
        method === 'karvonen'
          ? Math.round(hrr * (z.pctMin / 100) + restingHr)
          : Math.round(maxHr * (z.pctMin / 100));
      const high =
        method === 'karvonen'
          ? Math.round(hrr * (z.pctMax / 100) + restingHr)
          : Math.round(maxHr * (z.pctMax / 100));
      return { ...z, low, high };
    });
  }, [method, hrr, restingHr, maxHr]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Heart Rate Zones Calculator" slug="heart-rate-zones-calculator" />
      </div>

      <div className="mb-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-3">
          <Heart className="w-3.5 h-3.5" />
          <span>Cardio &amp; Training • Karvonen &amp; Max HR</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Heart Rate Zones Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Calculate your 5 personalized heart rate training zones for fat burn, aerobic endurance, threshold, and VO2 max.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Age (years)</label>
            <input
              type="number"
              min={10}
              max={100}
              value={age}
              onChange={(e) => setAge(Math.max(10, Math.min(100, Number(e.target.value) || 10)))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Resting HR (bpm)</label>
            <input
              type="number"
              min={35}
              max={120}
              value={restingHr}
              onChange={(e) => setRestingHr(Math.max(35, Math.min(120, Number(e.target.value) || 60)))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Custom Max HR (optional)
            </label>
            <input
              type="number"
              min={100}
              max={230}
              placeholder={`Auto: ${220 - age} bpm`}
              value={customMaxHr}
              onChange={(e) => setCustomMaxHr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMethod('karvonen')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                method === 'karvonen'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Karvonen (HRR) — Recommended
            </button>
            <button
              type="button"
              onClick={() => setMethod('percent_max')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                method === 'percent_max'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Standard % Max HR
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-rose-500" /> Max HR: {maxHr} bpm
            </span>
            <span className="inline-flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-emerald-600" /> HR Reserve: {hrr} bpm
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {computedZones.map((z) => (
            <div
              key={z.zone}
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${z.color}`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${z.badge}`}>
                    {z.zone} ({z.pctMin}–{z.pctMax}%)
                  </span>
                  <span className="font-extrabold text-sm">{z.name}</span>
                </div>
                <p className="text-xs opacity-80 mt-1">{z.benefit}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="text-xl font-black tracking-tight">
                  {z.low} – {z.high}
                </span>
                <span className="text-xs font-bold ml-1">bpm</span>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% browser-calculated. No health data leaves your device.</span>
        </p>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
