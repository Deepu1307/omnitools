'use client';

import React, { useState, useEffect, useMemo } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import { loadHealthProfile, saveHealthProfile } from '@/lib/healthProfile';
import { Activity, ShieldCheck, Info } from 'lucide-react';

export default function BodyFatCalculatorPage() {
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightCm, setHeightCm] = useState<number>(175);
  const [weightKg, setWeightKg] = useState<number>(70);
  const [neckCm, setNeckCm] = useState<number>(38);
  const [waistCm, setWaistCm] = useState<number>(84);
  const [hipCm, setHipCm] = useState<number>(96);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const profile = loadHealthProfile();
    setGender(profile.gender);
    setHeightCm(Math.round(profile.heightCm));
    setWeightKg(parseFloat(profile.weightKg.toFixed(1)));
    setUnit(profile.unitSystem === 'imperial' ? 'in' : 'cm');
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (heightCm >= 50 && weightKg >= 15) {
      saveHealthProfile({
        unitSystem: unit === 'in' ? 'imperial' : 'metric',
        gender,
        heightCm,
        weightKg,
      });
    }
  }, [loaded, unit, gender, heightCm, weightKg]);

  const displayLen = (cmVal: number) =>
    unit === 'cm' ? Math.round(cmVal * 10) / 10 : Math.round((cmVal / 2.54) * 10) / 10;

  const parseLenToCm = (raw: number) => (unit === 'cm' ? raw : raw * 2.54);

  const displayWeight = unit === 'cm' ? weightKg : Math.round(weightKg * 2.20462 * 10) / 10;

  const stats = useMemo(() => {
    const h = Math.max(100, heightCm);
    const n = Math.max(20, neckCm);
    const w = Math.max(40, waistCm);
    const hp = Math.max(40, hipCm);

    let bfPct = 18;
    if (gender === 'male') {
      const diff = Math.max(1, w - n);
      bfPct = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(h)) - 450;
    } else {
      const sum = Math.max(1, w + hp - n);
      bfPct = 495 / (1.29579 - 0.35004 * Math.log10(sum) + 0.221 * Math.log10(h)) - 450;
    }

    const clampedBf = Math.max(2, Math.min(60, parseFloat(bfPct.toFixed(1))));
    const fatMassKg = parseFloat(((weightKg * clampedBf) / 100).toFixed(1));
    const leanMassKg = parseFloat((weightKg - fatMassKg).toFixed(1));
    const whRatio = parseFloat((w / h).toFixed(2));

    let category = 'Fitness';
    let badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
    let markerPct = 40;

    if (gender === 'male') {
      if (clampedBf < 6) {
        category = 'Essential Fat';
        badgeClass = 'bg-sky-500/20 text-sky-300 border-sky-400/30';
        markerPct = 12;
      } else if (clampedBf < 14) {
        category = 'Athletic';
        badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
        markerPct = 28;
      } else if (clampedBf < 18) {
        category = 'Fitness';
        badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
        markerPct = 46;
      } else if (clampedBf < 25) {
        category = 'Average';
        badgeClass = 'bg-amber-500/20 text-amber-300 border-amber-400/30';
        markerPct = 66;
      } else {
        category = 'High / Obese Range';
        badgeClass = 'bg-rose-500/20 text-rose-300 border-rose-400/30';
        markerPct = 88;
      }
    } else {
      if (clampedBf < 14) {
        category = 'Essential Fat';
        badgeClass = 'bg-sky-500/20 text-sky-300 border-sky-400/30';
        markerPct = 14;
      } else if (clampedBf < 21) {
        category = 'Athletic';
        badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
        markerPct = 30;
      } else if (clampedBf < 25) {
        category = 'Fitness';
        badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';
        markerPct = 48;
      } else if (clampedBf < 32) {
        category = 'Average';
        badgeClass = 'bg-amber-500/20 text-amber-300 border-amber-400/30';
        markerPct = 68;
      } else {
        category = 'High / Obese Range';
        badgeClass = 'bg-rose-500/20 text-rose-300 border-rose-400/30';
        markerPct = 88;
      }
    }

    return { bf: clampedBf, fatMassKg, leanMassKg, whRatio, category, badgeClass, markerPct };
  }, [gender, heightCm, weightKg, neckCm, waistCm, hipCm]);

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Body Fat Percentage Calculator" slug="body-fat-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Activity className="w-3.5 h-3.5" />
          <span>US Navy Circumference Method • Metric &amp; Imperial</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Body Fat Percentage &amp; Lean Mass Calculator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Estimate body fat %, fat mass, lean muscle mass, and waist-to-height ratio privately using tape measurements.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-slate-800">Measurements</h3>
              <p className="text-[11px] text-slate-400">Synced locally only — nothing leaves your browser.</p>
            </div>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
              <button
                type="button"
                onClick={() => setUnit('cm')}
                className={`px-2.5 py-1 rounded-md ${unit === 'cm' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}`}
              >
                Metric (cm/kg)
              </button>
              <button
                type="button"
                onClick={() => setUnit('in')}
                className={`px-2.5 py-1 rounded-md ${unit === 'in' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'}`}
              >
                Imperial (in/lbs)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`py-2 rounded-xl text-xs font-bold capitalize ${
                  gender === g ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Height ({unit})
              </label>
              <input
                type="number"
                step="0.5"
                value={displayLen(heightCm)}
                onChange={(e) => setHeightCm(Math.max(100, parseLenToCm(Number(e.target.value) || 170)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Weight ({unit === 'cm' ? 'kg' : 'lbs'})
              </label>
              <input
                type="number"
                step="0.5"
                value={displayWeight}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setWeightKg(Math.max(20, unit === 'cm' ? v : v * 0.45359237));
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Waist at Navel ({unit})
              </label>
              <input
                type="number"
                step="0.5"
                value={displayLen(waistCm)}
                onChange={(e) => setWaistCm(Math.max(40, parseLenToCm(Number(e.target.value) || 80)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Neck Circumference ({unit})
              </label>
              <input
                type="number"
                step="0.5"
                value={displayLen(neckCm)}
                onChange={(e) => setNeckCm(Math.max(20, parseLenToCm(Number(e.target.value) || 38)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
          </div>

          {gender === 'female' && (
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Hip Circumference ({unit})
              </label>
              <input
                type="number"
                step="0.5"
                value={displayLen(hipCm)}
                onChange={(e) => setHipCm(Math.max(50, parseLenToCm(Number(e.target.value) || 95)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
          )}

          <a
            href="#bodyfat-result"
            className="lg:hidden w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center"
          >
            Jump to Body Fat Result
          </a>
        </div>

        <div
          id="bodyfat-result"
          className="lg:col-span-6 bg-slate-900 rounded-2xl p-6 sm:p-7 text-white shadow-lg space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                Estimated Body Fat
              </span>
              <div className="text-5xl font-black tracking-tight">{stats.bf}%</div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${stats.badgeClass}`}>
              {stats.category}
            </span>
          </div>

          {/* 4-segment bar */}
          <div>
            <div className="relative h-3 rounded-full overflow-hidden flex bg-slate-800">
              <div className="w-1/4 bg-sky-500/80" />
              <div className="w-1/4 bg-emerald-500/80" />
              <div className="w-1/4 bg-amber-500/80" />
              <div className="w-1/4 bg-rose-500/80" />
              <div
                className="absolute top-0 bottom-0 w-1 bg-white shadow"
                style={{ left: `calc(${stats.markerPct}% - 2px)` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
              <span>Athletic</span>
              <span>Fitness</span>
              <span>Average</span>
              <span>High</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">Fat Mass</span>
              <span className="text-base font-bold text-amber-300">
                {unit === 'cm' ? `${stats.fatMassKg} kg` : `${(stats.fatMassKg * 2.20462).toFixed(1)} lbs`}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">Lean Mass</span>
              <span className="text-base font-bold text-emerald-300">
                {unit === 'cm' ? `${stats.leanMassKg} kg` : `${(stats.leanMassKg * 2.20462).toFixed(1)} lbs`}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[10px] text-slate-400 uppercase block">Waist / Height</span>
              <span className="text-base font-bold text-white">{stats.whRatio}</span>
            </div>
          </div>

          <div className="text-xs text-slate-300 flex items-start gap-2 pt-2 border-t border-white/10">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              General wellness estimate only (US Navy tape formula). Waist-to-height ratio under 0.50 is generally associated with lower cardiometabolic risk.
            </span>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% browser-side calculation. Zero server logging.</span>
          </p>
        </div>
      </div>

      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
