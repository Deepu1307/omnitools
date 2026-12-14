'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { loadHealthProfile, saveHealthProfile } from '@/lib/healthProfile';
import { 
  Activity, 
  ArrowLeft, 
  Sparkles, 
  Heart, 
  Scale, 
  Info,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  TrendingDown,
  TrendingUp,
  Plus,
  Trash2,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';

type HeightUnit = 'ft_in' | 'cm' | 'm';
type WeightUnit = 'kg' | 'lbs' | 'st';

interface BmiLogEntry {
  id: string;
  date: string;
  weightLabel: string;
  weightKg: number;
  bmi: number;
  category: string;
}

const BMI_TRACKER_KEY = 'localkit_bmi_weight_tracker_v1';

export default function BmiCalculatorPage() {
  // Independent unit selections
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('ft_in');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');

  // Height inputs
  const [heightFeet, setHeightFeet] = useState<number | ''>(5);
  const [heightInches, setHeightInches] = useState<number | ''>(9);
  const [heightCm, setHeightCm] = useState<number | ''>(175);
  const [heightMeters, setHeightMeters] = useState<number | ''>(1.75);

  // Weight inputs
  const [weightKg, setWeightKg] = useState<number | ''>(70);
  const [weightLbs, setWeightLbs] = useState<number | ''>(154);
  const [weightStones, setWeightStones] = useState<number | ''>(11);
  const [weightStoneLbs, setWeightStoneLbs] = useState<number | ''>(0);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [bmiHistory, setBmiHistory] = useState<BmiLogEntry[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BMI_TRACKER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setBmiHistory(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const profile = loadHealthProfile();
    const totalInches = Math.round(profile.heightCm / 2.54);
    setHeightCm(Math.round(profile.heightCm));
    setHeightMeters(parseFloat((profile.heightCm / 100).toFixed(2)));
    setHeightFeet(Math.floor(totalInches / 12));
    setHeightInches(totalInches % 12);

    setWeightKg(parseFloat(profile.weightKg.toFixed(1)));
    const totalLbs = profile.weightKg * 2.20462;
    setWeightLbs(Math.round(totalLbs));
    setWeightStones(Math.floor(totalLbs / 14));
    setWeightStoneLbs(Math.round(totalLbs % 14));

    if (profile.unitSystem === 'imperial') {
      setHeightUnit('ft_in');
      setWeightUnit('lbs');
    }
    setHasLoadedProfile(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedProfile) return;
    let cm = Number(heightCm) || 0;
    if (heightUnit === 'm') cm = (Number(heightMeters) || 0) * 100;
    else if (heightUnit === 'ft_in') cm = ((Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0)) * 2.54;

    let kg = Number(weightKg) || 0;
    if (weightUnit === 'lbs') kg = (Number(weightLbs) || 0) * 0.45359237;
    else if (weightUnit === 'st') kg = ((Number(weightStones) || 0) * 14 + (Number(weightStoneLbs) || 0)) * 0.45359237;

    if (cm >= 50 && kg >= 15) {
      saveHealthProfile({
        unitSystem: weightUnit === 'lbs' ? 'imperial' : 'metric',
        heightCm: parseFloat(cm.toFixed(1)),
        weightKg: parseFloat(kg.toFixed(1)),
      });
    }
  }, [
    hasLoadedProfile,
    heightUnit,
    weightUnit,
    heightCm,
    heightMeters,
    heightFeet,
    heightInches,
    weightKg,
    weightLbs,
    weightStones,
    weightStoneLbs,
  ]);

  // Quick preset helper
  const handlePresetChange = (preset: string) => {
    if (preset === 'ft_in_kg') {
      setHeightUnit('ft_in');
      setWeightUnit('kg');
    } else if (preset === 'cm_kg') {
      setHeightUnit('cm');
      setWeightUnit('kg');
    } else if (preset === 'ft_in_lbs') {
      setHeightUnit('ft_in');
      setWeightUnit('lbs');
    } else if (preset === 'st_lbs') {
      setHeightUnit('ft_in');
      setWeightUnit('st');
    }
  };

  const getActivePreset = () => {
    if (heightUnit === 'ft_in' && weightUnit === 'kg') return 'ft_in_kg';
    if (heightUnit === 'cm' && weightUnit === 'kg') return 'cm_kg';
    if (heightUnit === 'ft_in' && weightUnit === 'lbs') return 'ft_in_lbs';
    if (heightUnit === 'ft_in' && weightUnit === 'st') return 'st_lbs';
    return 'custom';
  };

  // Convert height when changing height unit
  const handleHeightUnitChange = (newUnit: HeightUnit) => {
    // Current height in total cm
    let totalCm = 175;
    if (heightUnit === 'cm') {
      totalCm = Number(heightCm) || 175;
    } else if (heightUnit === 'm') {
      totalCm = (Number(heightMeters) || 1.75) * 100;
    } else {
      const ft = Number(heightFeet) || 0;
      const inch = Number(heightInches) || 0;
      totalCm = (ft * 12 + inch) * 2.54;
    }

    if (newUnit === 'cm') {
      setHeightCm(Math.round(totalCm));
    } else if (newUnit === 'm') {
      setHeightMeters(parseFloat((totalCm / 100).toFixed(2)));
    } else {
      const totalInches = Math.round(totalCm / 2.54);
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(totalInches % 12);
    }
    setHeightUnit(newUnit);
  };

  // Convert weight when changing weight unit
  const handleWeightUnitChange = (newUnit: WeightUnit) => {
    let totalKg = 70;
    if (weightUnit === 'kg') {
      totalKg = Number(weightKg) || 70;
    } else if (weightUnit === 'lbs') {
      totalKg = (Number(weightLbs) || 154) / 2.20462;
    } else {
      const st = Number(weightStones) || 0;
      const lbs = Number(weightStoneLbs) || 0;
      totalKg = (st * 14 + lbs) * 0.45359237;
    }

    if (newUnit === 'kg') {
      setWeightKg(parseFloat(totalKg.toFixed(1)));
    } else if (newUnit === 'lbs') {
      setWeightLbs(Math.round(totalKg * 2.20462));
    } else {
      const totalLbs = totalKg * 2.20462;
      setWeightStones(Math.floor(totalLbs / 14));
      setWeightStoneLbs(Math.round(totalLbs % 14));
    }
    setWeightUnit(newUnit);
  };

  // Calculate BMI in metric base (meters & kg)
  const calculateBmi = () => {
    let hMeters = 0;
    let wKg = 0;

    // Height calculation
    if (heightUnit === 'cm') {
      hMeters = (Number(heightCm) || 0) / 100;
    } else if (heightUnit === 'm') {
      hMeters = Number(heightMeters) || 0;
    } else {
      const totalInches = (Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0);
      hMeters = totalInches * 0.0254;
    }

    // Weight calculation
    if (weightUnit === 'kg') {
      wKg = Number(weightKg) || 0;
    } else if (weightUnit === 'lbs') {
      wKg = (Number(weightLbs) || 0) * 0.45359237;
    } else {
      const totalLbs = (Number(weightStones) || 0) * 14 + (Number(weightStoneLbs) || 0);
      wKg = totalLbs * 0.45359237;
    }

    if (hMeters <= 0 || wKg <= 0) return null;

    const bmi = parseFloat((wKg / (hMeters * hMeters)).toFixed(1));

    // Ideal weight range for BMI 18.5 - 24.9
    const minIdealKg = 18.5 * (hMeters * hMeters);
    const maxIdealKg = 24.9 * (hMeters * hMeters);

    let category = '';
    let categoryColor = '';
    let gaugePercent = 0;

    if (bmi < 18.5) {
      category = 'Underweight';
      categoryColor = 'text-sky-600 bg-sky-50 border-sky-200';
      gaugePercent = Math.min(25, (bmi / 18.5) * 25);
    } else if (bmi <= 24.9) {
      category = 'Normal / Healthy Weight';
      categoryColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
      gaugePercent = 25 + ((bmi - 18.5) / (24.9 - 18.5)) * 25;
    } else if (bmi <= 29.9) {
      category = 'Overweight';
      categoryColor = 'text-amber-700 bg-amber-50 border-amber-200';
      gaugePercent = 50 + ((bmi - 25) / (29.9 - 25)) * 25;
    } else {
      category = 'Obese';
      categoryColor = 'text-rose-700 bg-rose-50 border-rose-200';
      gaugePercent = Math.min(100, 75 + ((bmi - 30) / 15) * 25);
    }

    let minIdealStr = '';
    let maxIdealStr = '';

    if (weightUnit === 'kg') {
      minIdealStr = `${minIdealKg.toFixed(1)} kg`;
      maxIdealStr = `${maxIdealKg.toFixed(1)} kg`;
    } else if (weightUnit === 'lbs') {
      minIdealStr = `${(minIdealKg * 2.20462).toFixed(1)} lbs`;
      maxIdealStr = `${(maxIdealKg * 2.20462).toFixed(1)} lbs`;
    } else {
      const minLbs = minIdealKg * 2.20462;
      const maxLbs = maxIdealKg * 2.20462;
      minIdealStr = `${Math.floor(minLbs / 14)} st ${Math.round(minLbs % 14)} lbs`;
      maxIdealStr = `${Math.floor(maxLbs / 14)} st ${Math.round(maxLbs % 14)} lbs`;
    }

    return {
      bmi,
      category,
      categoryColor,
      gaugePercent,
      minIdeal: minIdealStr,
      maxIdeal: maxIdealStr,
      hMeters,
      wKg,
    };
  };

  const result = calculateBmi();

  const logCurrentBmi = () => {
    if (!result) return;
    const weightLabel =
      weightUnit === 'kg'
        ? `${result.wKg.toFixed(1)} kg`
        : weightUnit === 'lbs'
          ? `${(result.wKg * 2.20462).toFixed(1)} lbs`
          : `${Math.floor((result.wKg * 2.20462) / 14)} st ${Math.round((result.wKg * 2.20462) % 14)} lbs`;

    const entry: BmiLogEntry = {
      id: `${Date.now()}`,
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      weightLabel,
      weightKg: Number(result.wKg.toFixed(1)),
      bmi: Number(result.bmi),
      category: result.category,
    };
    const next = [entry, ...bmiHistory].slice(0, 30);
    setBmiHistory(next);
    try {
      localStorage.setItem(BMI_TRACKER_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const deleteBmiEntry = (id: string) => {
    const next = bmiHistory.filter((item) => item.id !== id);
    setBmiHistory(next);
    try {
      localStorage.setItem(BMI_TRACKER_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const clearBmiHistory = () => {
    setBmiHistory([]);
    try {
      localStorage.removeItem(BMI_TRACKER_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="BMI & Ideal Body Weight Calculator" slug="bmi-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <Activity className="w-3.5 h-3.5" />
          <span>Health & Wellness • WHO Adult Guidelines</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">BMI & Ideal Body Weight Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">Check your Body Mass Index (BMI), healthy weight target range, and wellness category with flexible unit support.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
            <div>
              <h3 className="font-bold text-base text-slate-800 shrink-0">Your Measurements</h3>
              <p className="text-[11px] text-slate-400">Synced locally only — nothing is sent to a server.</p>
            </div>
            {/* Quick Regional Preset Dropdown */}
            <div className="relative w-full sm:w-auto max-w-full min-w-0">
              <select
                value={getActivePreset()}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="w-full sm:w-auto max-w-full pl-3 pr-8 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-white text-xs font-bold text-slate-700 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer appearance-none shadow-2xs transition-colors truncate"
                title="Select Regional Measurement Preset"
              >
                <option value="ft_in_kg">ft &amp; in + kg (India / UK)</option>
                <option value="cm_kg">cm + kg (Metric System)</option>
                <option value="ft_in_lbs">ft &amp; in + lbs (US Imperial)</option>
                <option value="st_lbs">Stone &amp; lbs (UK Imperial)</option>
                <option value="custom">Custom Units</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* HEIGHT INPUT SECTION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Height
              </label>
              {/* Height Unit Switcher */}
              <div className="relative">
                <select
                  value={heightUnit}
                  onChange={(e) => handleHeightUnitChange(e.target.value as HeightUnit)}
                  className="pl-2.5 pr-7 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-700 hover:border-emerald-500 focus:outline-none cursor-pointer appearance-none"
                >
                  <option value="ft_in">Feet & Inches (ft, in)</option>
                  <option value="cm">Centimeters (cm)</option>
                  <option value="m">Meters (m)</option>
                </select>
                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {heightUnit === 'ft_in' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      max="8"
                      value={heightFeet}
                      placeholder="Feet"
                      onChange={(e) => setHeightFeet(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">ft</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="11"
                      value={heightInches}
                      placeholder="Inches"
                      onChange={(e) => setHeightInches(e.target.value === '' ? '' : Math.max(0, Math.min(11, Number(e.target.value))))}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">in</span>
                  </div>
                </div>
                {(Number(heightFeet) > 0 || Number(heightInches) > 0) && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.round(((Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0)) * 2.54)} cm
                  </p>
                )}
              </>
            )}

            {heightUnit === 'cm' && (
              <>
                <div className="relative">
                  <input
                    type="number"
                    min="50"
                    max="260"
                    value={heightCm}
                    placeholder="175"
                    onChange={(e) => setHeightCm(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-3 text-xs font-semibold text-slate-400">cm</span>
                </div>
                {Number(heightCm) > 0 && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.floor(Math.round(Number(heightCm) / 2.54) / 12)} ft {Math.round(Number(heightCm) / 2.54) % 12} in
                  </p>
                )}
              </>
            )}

            {heightUnit === 'm' && (
              <>
                <div className="relative">
                  <input
                    type="number"
                    min="0.5"
                    max="2.6"
                    step="0.01"
                    value={heightMeters}
                    placeholder="1.75"
                    onChange={(e) => setHeightMeters(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-3 text-xs font-semibold text-slate-400">m</span>
                </div>
                {Number(heightMeters) > 0 && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.round(Number(heightMeters) * 100)} cm
                  </p>
                )}
              </>
            )}
          </div>

          {/* WEIGHT INPUT SECTION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Weight
              </label>
              {/* Weight Unit Switcher */}
              <div className="relative">
                <select
                  value={weightUnit}
                  onChange={(e) => handleWeightUnitChange(e.target.value as WeightUnit)}
                  className="pl-2.5 pr-7 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-xs font-semibold text-slate-700 hover:border-emerald-500 focus:outline-none cursor-pointer appearance-none"
                >
                  <option value="kg">Kilograms (kg)</option>
                  <option value="lbs">Pounds (lbs)</option>
                  <option value="st">Stone & Pounds (st, lbs)</option>
                </select>
                <ChevronDown className="w-3 h-3 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {weightUnit === 'kg' && (
              <>
                <div className="relative">
                  <input
                    type="number"
                    min="20"
                    max="300"
                    step="0.1"
                    value={weightKg}
                    placeholder="70"
                    onChange={(e) => setWeightKg(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-3 text-xs font-semibold text-slate-400">kg</span>
                </div>
                {Number(weightKg) > 0 && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.round(Number(weightKg) * 2.20462 * 10) / 10} lbs
                  </p>
                )}
              </>
            )}

            {weightUnit === 'lbs' && (
              <>
                <div className="relative">
                  <input
                    type="number"
                    min="40"
                    max="660"
                    step="0.5"
                    value={weightLbs}
                    placeholder="154"
                    onChange={(e) => setWeightLbs(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-3 text-xs font-semibold text-slate-400">lbs</span>
                </div>
                {Number(weightLbs) > 0 && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.round((Number(weightLbs) / 2.20462) * 10) / 10} kg
                  </p>
                )}
              </>
            )}

            {weightUnit === 'st' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      type="number"
                      min="3"
                      max="50"
                      value={weightStones}
                      placeholder="Stone"
                      onChange={(e) => setWeightStones(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">st</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="13"
                      value={weightStoneLbs}
                      placeholder="Lbs"
                      onChange={(e) => setWeightStoneLbs(e.target.value === '' ? '' : Math.max(0, Math.min(13, Number(e.target.value))))}
                      className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-base font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <span className="absolute right-3 top-3 text-xs font-semibold text-slate-400">lbs</span>
                  </div>
                </div>
                {(Number(weightStones) > 0 || Number(weightStoneLbs) > 0) && (
                  <p className="text-[11px] text-slate-400 font-medium">
                    ≈ {Math.round(((Number(weightStones) || 0) * 14 + (Number(weightStoneLbs) || 0)) * 0.45359237 * 10) / 10} kg
                  </p>
                )}
              </>
            )}
          </div>

          <a
            href="#bmi-result-card"
            className="md:hidden w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>View BMI Result Below</span>
          </a>
        </div>

        {/* Results Card */}
        <div id="bmi-result-card" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-6">
          {result ? (
            <div className="space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Your BMI Score</span>
                <div className="flex items-baseline gap-3">
                  <span className="text-5xl font-black text-slate-900">{result.bmi}</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${result.categoryColor}`}>
                    {result.category}
                  </span>
                </div>
              </div>

              {/* Gauge Bar */}
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-400 mb-1.5">
                  <span>Underweight</span>
                  <span>Normal</span>
                  <span>Overweight</span>
                  <span>Obese</span>
                </div>
                <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  <div className="w-1/4 h-full bg-sky-400" />
                  <div className="w-1/4 h-full bg-emerald-500" />
                  <div className="w-1/4 h-full bg-amber-400" />
                  <div className="w-1/4 h-full bg-rose-500" />
                </div>
                <div className="relative w-full h-3">
                  <div 
                    style={{ left: `${result.gaugePercent}%` }}
                    className="absolute -top-1 -translate-x-1/2 w-3.5 h-3.5 bg-slate-900 border-2 border-white rounded-full shadow-md transition-all duration-300"
                  />
                </div>
              </div>

              {/* Ideal Body Weight Card */}
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <span className="text-xs font-bold uppercase text-emerald-800 tracking-wider block">Healthy Weight Target</span>
                <span className="text-xl font-extrabold text-emerald-950 mt-1 block">
                  {result.minIdeal} — {result.maxIdeal}
                </span>
                <span className="text-xs text-emerald-700/80 mt-0.5 block">
                  Recommended healthy body weight range based on your height.
                </span>
              </div>

              <button
                type="button"
                onClick={logCurrentBmi}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Log Weight &amp; BMI to Tracker</span>
              </button>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center p-8 text-center text-slate-400">
              <p className="text-sm">Enter your height and weight above to view your BMI assessment.</p>
            </div>
          )}

          {/* Reference Table */}
          <div className="border-t border-slate-100 pt-4">
            <span className="text-xs font-bold text-slate-600 block mb-2">WHO Adult BMI Categories:</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-slate-50 flex justify-between">
                <span className="text-slate-500">Underweight</span>
                <span className="font-bold text-slate-700">&lt; 18.5</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 flex justify-between">
                <span className="text-slate-500">Normal</span>
                <span className="font-bold text-emerald-600">18.5 – 24.9</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 flex justify-between">
                <span className="text-slate-500">Overweight</span>
                <span className="font-bold text-amber-600">25.0 – 29.9</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 flex justify-between">
                <span className="text-slate-500">Obese</span>
                <span className="font-bold text-rose-600">≥ 30.0</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weight & BMI History Tracker */}
      <div className="mt-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-600" />
              <span>Weight &amp; BMI Tracker</span>
            </h2>
            <p className="text-xs text-slate-500">
              Track your healthy &amp; fit progress over time. Saved privately in your browser.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {result && (
              <button
                type="button"
                onClick={logCurrentBmi}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Today</span>
              </button>
            )}
            {bmiHistory.length > 0 && (
              <button
                type="button"
                onClick={clearBmiHistory}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-xs font-semibold text-slate-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {bmiHistory.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
            No entries yet. Click <strong>Log Weight &amp; BMI to Tracker</strong> above to start tracking your weight and BMI trend.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[11px]">
                  <th className="py-2 pr-3 font-bold">Date</th>
                  <th className="py-2 pr-3 font-bold">Weight</th>
                  <th className="py-2 pr-3 font-bold">BMI</th>
                  <th className="py-2 pr-3 font-bold">Category</th>
                  <th className="py-2 pr-3 font-bold">Change</th>
                  <th className="py-2 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bmiHistory.map((entry, idx) => {
                  const prev = bmiHistory[idx + 1];
                  const diffKg = prev ? entry.weightKg - prev.weightKg : 0;
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-semibold text-slate-700">{entry.date}</td>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{entry.weightLabel}</td>
                      <td className="py-2.5 pr-3 font-extrabold text-slate-900">{entry.bmi}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{entry.category}</td>
                      <td className="py-2.5 pr-3">
                        {prev ? (
                          <span
                            className={`inline-flex items-center gap-0.5 font-bold ${
                              diffKg < 0
                                ? 'text-emerald-600'
                                : diffKg > 0
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                            }`}
                          >
                            {diffKg < 0 && <TrendingDown className="w-3 h-3" />}
                            {diffKg > 0 && <TrendingUp className="w-3 h-3" />}
                            {diffKg === 0 ? '0.0 kg' : `${diffKg > 0 ? '+' : ''}${diffKg.toFixed(1)} kg`}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteBmiEntry(entry.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
