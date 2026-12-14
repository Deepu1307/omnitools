'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import { loadHealthProfile, saveHealthProfile } from '@/lib/healthProfile';
import { 
  Flame, 
  ArrowLeft, 
  Sparkles, 
  Target, 
  Dumbbell, 
  TrendingDown, 
  TrendingUp,
  Info 
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';

export default function CalorieCalculatorPage() {
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState<number | ''>(28);

  // Height and Weight unit modes
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft_in'>('cm');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');

  // Values
  const [heightCm, setHeightCm] = useState<number | ''>(178);
  const [heightFeet, setHeightFeet] = useState<number | ''>(5);
  const [heightInches, setHeightInches] = useState<number | ''>(10);

  const [weightKg, setWeightKg] = useState<number | ''>(75);
  const [weightLbs, setWeightLbs] = useState<number | ''>(165);

  const [activity, setActivity] = useState<number>(1.375); // 1.2 sedentary, 1.375 light, 1.55 moderate, 1.725 very active
  const [hasLoadedProfile, setHasLoadedProfile] = useState<boolean>(false);

  useEffect(() => {
    const profile = loadHealthProfile();
    setGender(profile.gender);
    setAge(profile.age);
    const totalInches = Math.round(profile.heightCm / 2.54);
    setHeightCm(Math.round(profile.heightCm));
    setHeightFeet(Math.floor(totalInches / 12));
    setHeightInches(totalInches % 12);
    setWeightKg(Math.round(profile.weightKg));
    setWeightLbs(Math.round(profile.weightKg * 2.20462));
    if (profile.unitSystem === 'imperial') {
      setHeightUnit('ft_in');
      setWeightUnit('lbs');
    }
    setHasLoadedProfile(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedProfile) return;
    const cm =
      heightUnit === 'cm'
        ? Number(heightCm) || 0
        : ((Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0)) * 2.54;
    const kg =
      weightUnit === 'kg'
        ? Number(weightKg) || 0
        : (Number(weightLbs) || 0) * 0.45359237;
    if (cm >= 50 && kg >= 15) {
      saveHealthProfile({
        unitSystem: weightUnit === 'lbs' ? 'imperial' : 'metric',
        gender,
        age: Number(age) || 28,
        heightCm: parseFloat(cm.toFixed(1)),
        weightKg: parseFloat(kg.toFixed(1)),
      });
    }
  }, [hasLoadedProfile, gender, age, heightUnit, weightUnit, heightCm, heightFeet, heightInches, weightKg, weightLbs]);

  // Helper to switch height unit with bi-directional auto-conversion
  const handleHeightUnitChange = (newUnit: 'cm' | 'ft_in') => {
    if (newUnit === heightUnit) return;
    if (newUnit === 'ft_in') {
      const cmVal = Number(heightCm) || 178;
      const totalInches = Math.round(cmVal / 2.54);
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(totalInches % 12);
    } else {
      const ft = Number(heightFeet) || 0;
      const inch = Number(heightInches) || 0;
      const totalInches = ft * 12 + inch;
      const cmVal = Math.round(totalInches * 2.54);
      setHeightCm(cmVal > 0 ? cmVal : 178);
    }
    setHeightUnit(newUnit);
  };

  // Helper to switch weight unit with bi-directional auto-conversion
  const handleWeightUnitChange = (newUnit: 'kg' | 'lbs') => {
    if (newUnit === weightUnit) return;
    if (newUnit === 'lbs') {
      const kgVal = Number(weightKg) || 75;
      setWeightLbs(Math.round(kgVal * 2.20462));
    } else {
      const lbsVal = Number(weightLbs) || 165;
      setWeightKg(Math.round(lbsVal / 2.20462));
    }
    setWeightUnit(newUnit);
  };

  // Global presets
  const isAllMetric = heightUnit === 'cm' && weightUnit === 'kg';
  const isAllImperial = heightUnit === 'ft_in' && weightUnit === 'lbs';

  const applyPreset = (preset: 'metric' | 'imperial') => {
    if (preset === 'metric') {
      handleHeightUnitChange('cm');
      handleWeightUnitChange('kg');
    } else {
      handleHeightUnitChange('ft_in');
      handleWeightUnitChange('lbs');
    }
  };

  // Mifflin-St Jeor Formula
  const calculateCalories = () => {
    let finalHeightCm = 170;
    if (heightUnit === 'cm') {
      finalHeightCm = Number(heightCm) > 0 ? Number(heightCm) : 170;
    } else {
      const totalInches = (Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0);
      finalHeightCm = totalInches > 0 ? totalInches * 2.54 : 170;
    }

    let finalWeightKg = 70;
    if (weightUnit === 'kg') {
      finalWeightKg = Number(weightKg) > 0 ? Number(weightKg) : 70;
    } else {
      finalWeightKg = Number(weightLbs) > 0 ? Number(weightLbs) * 0.45359237 : 70;
    }

    const safeAge = Number(age) > 0 ? Number(age) : 25;

    let bmr = 10 * finalWeightKg + 6.25 * finalHeightCm - 5 * safeAge;
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;

    const tdee = Math.max(800, Math.round(bmr * activity));
    const weightLoss = tdee - 500;
    const muscleGain = tdee + 300;

    // Macro grams for weight loss (40% carbs, 30% protein, 30% fat)
    const proteinGrams = Math.round((tdee * 0.3) / 4);
    const carbGrams = Math.round((tdee * 0.4) / 4);
    const fatGrams = Math.round((tdee * 0.3) / 9);

    return {
      bmr: Math.round(bmr),
      tdee,
      weightLoss: Math.max(1200, weightLoss),
      muscleGain,
      proteinGrams,
      carbGrams,
      fatGrams,
      finalHeightCm: Math.round(finalHeightCm),
      finalWeightKg: Math.round(finalWeightKg * 10) / 10,
    };
  };

  const stats = calculateCalories();

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Daily Calorie & TDEE Macro Calculator" slug="calorie-calculator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 mb-3">
          <Flame className="w-3.5 h-3.5" />
          <span>Mifflin-St Jeor Scientific Formula • TDEE & Macros</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Daily Calorie & TDEE Macro Calculator</h1>
        <p className="text-sm text-slate-500 mt-1">Calculate your Total Daily Energy Expenditure (TDEE) and exact calories for fat loss or muscle building.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Controls Column */}
        <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-base text-slate-800">Your Profile</h3>
            
            {/* Quick Unit System Switcher */}
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => applyPreset('metric')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                  isAllMetric
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Metric
              </button>
              <button
                type="button"
                onClick={() => applyPreset('imperial')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                  isAllImperial
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Imperial
              </button>
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-2">Gender</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGender('male')}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  gender === 'male' ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Male
              </button>
              <button
                type="button"
                onClick={() => setGender('female')}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  gender === 'female' ? 'bg-amber-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Female
              </button>
            </div>
          </div>

          {/* Age */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">Age (Years)</label>
            <input
              type="number"
              min="10"
              max="120"
              value={age}
              placeholder="28"
              onChange={(e) => setAge(e.target.value === '' ? '' : Math.max(1, Number(e.target.value)))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Height with Flexible Units (cm / feet + inches) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Height
              </label>
              <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleHeightUnitChange('cm')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    heightUnit === 'cm'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  cm
                </button>
                <button
                  type="button"
                  onClick={() => handleHeightUnitChange('ft_in')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    heightUnit === 'ft_in'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  ft + in
                </button>
              </div>
            </div>

            {heightUnit === 'cm' ? (
              <div className="relative">
                <input
                  type="number"
                  min="50"
                  max="260"
                  value={heightCm}
                  placeholder="178"
                  onChange={(e) => setHeightCm(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                  className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-slate-400">cm</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={heightFeet}
                    placeholder="5"
                    onChange={(e) => setHeightFeet(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-semibold text-slate-400">ft</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="11"
                    value={heightInches}
                    placeholder="10"
                    onChange={(e) => setHeightInches(e.target.value === '' ? '' : Math.max(0, Math.min(11, Number(e.target.value))))}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-semibold text-slate-400">in</span>
                </div>
              </div>
            )}

            {/* Live conversion subtitle */}
            <p className="text-[11px] text-slate-400 mt-1 font-medium">
              {heightUnit === 'cm' && Number(heightCm) > 0 && (
                <>≈ {Math.floor(Math.round(Number(heightCm) / 2.54) / 12)} ft {Math.round(Number(heightCm) / 2.54) % 12} in</>
              )}
              {heightUnit === 'ft_in' && (Number(heightFeet) > 0 || Number(heightInches) > 0) && (
                <>≈ {Math.round(((Number(heightFeet) || 0) * 12 + (Number(heightInches) || 0)) * 2.54)} cm</>
              )}
            </p>
          </div>

          {/* Weight with Flexible Units (kg / lbs) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Weight
              </label>
              <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleWeightUnitChange('kg')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    weightUnit === 'kg'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  kg
                </button>
                <button
                  type="button"
                  onClick={() => handleWeightUnitChange('lbs')}
                  className={`px-2 py-0.5 rounded-md font-bold transition-all ${
                    weightUnit === 'lbs'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  lbs
                </button>
              </div>
            </div>

            <div className="relative">
              {weightUnit === 'kg' ? (
                <>
                  <input
                    type="number"
                    min="20"
                    max="300"
                    value={weightKg}
                    placeholder="75"
                    onChange={(e) => setWeightKg(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-slate-400">kg</span>
                </>
              ) : (
                <>
                  <input
                    type="number"
                    min="40"
                    max="660"
                    value={weightLbs}
                    placeholder="165"
                    onChange={(e) => setWeightLbs(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl border border-slate-300 text-slate-800 text-sm font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-semibold text-slate-400">lbs</span>
                </>
              )}
            </div>

            {/* Live conversion subtitle */}
            <p className="text-[11px] text-slate-400 mt-1 font-medium">
              {weightUnit === 'kg' && Number(weightKg) > 0 && (
                <>≈ {Math.round(Number(weightKg) * 2.20462 * 10) / 10} lbs</>
              )}
              {weightUnit === 'lbs' && Number(weightLbs) > 0 && (
                <>≈ {Math.round(Number(weightLbs) / 2.20462 * 10) / 10} kg</>
              )}
            </p>
          </div>

          {/* Activity Level */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">Activity Level</label>
            <select
              value={activity}
              onChange={(e) => setActivity(parseFloat(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none bg-white"
            >
              <option value={1.2}>Sedentary (Desk Job, Little Exercise)</option>
              <option value={1.375}>Light Exercise (1-2 days/week)</option>
              <option value={1.55}>Moderate Exercise (3-5 days/week)</option>
              <option value={1.725}>Very Active (6-7 heavy workouts/week)</option>
            </select>
          </div>

          <a
            href="#calorie-result-card"
            className="lg:hidden w-full py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Jump to Calorie Targets</span>
          </a>
          <p className="text-[11px] text-slate-400">
            Synced locally with your other health calculators — nothing leaves your device.
          </p>
        </div>

        {/* Results Column */}
        <div id="calorie-result-card" className="lg:col-span-2 space-y-6">
          {/* Main Maintenance Banner */}
          <div className="bg-gradient-to-br from-slate-900 via-amber-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">Daily Maintenance Calories (TDEE)</span>
            <div className="mt-2 text-4xl sm:text-5xl font-black text-white tracking-tight flex items-baseline gap-2">
              <span>{stats.tdee.toLocaleString()}</span>
              <span className="text-lg text-amber-300 font-medium">calories / day</span>
            </div>
            <p className="mt-3 text-xs text-slate-300">
              Your Basal Metabolic Rate (BMR) is <strong>{stats.bmr} kcal</strong> (calories burned by your body at complete rest).
            </p>
          </div>

          {/* Goal Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                <TrendingDown className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 block">Fat Loss Deficit</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.weightLoss.toLocaleString()} kcal</span>
                <span className="text-[11px] text-slate-400">
                  500 kcal deficit ({weightUnit === 'kg' ? '~0.5 kg loss per week' : '~1.1 lbs loss per week'})
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 block">Muscle Gain Surplus</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{stats.muscleGain.toLocaleString()} kcal</span>
                <span className="text-[11px] text-slate-400">
                  300 kcal lean building surplus ({weightUnit === 'kg' ? '~0.3 kg gain per week' : '~0.7 lbs gain per week'})
                </span>
              </div>
            </div>
          </div>

          {/* Macro Gram Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Recommended Daily Macronutrients</h4>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl">
                <span className="text-[11px] font-bold text-indigo-700 uppercase block">Protein</span>
                <span className="text-xl font-black text-indigo-950 mt-0.5 block">{stats.proteinGrams}g</span>
                <span className="text-[10px] text-slate-400">30% total</span>
              </div>
              <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl">
                <span className="text-[11px] font-bold text-sky-700 uppercase block">Carbs</span>
                <span className="text-xl font-black text-sky-950 mt-0.5 block">{stats.carbGrams}g</span>
                <span className="text-[10px] text-slate-400">40% total</span>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
                <span className="text-[11px] font-bold text-amber-700 uppercase block">Fats</span>
                <span className="text-xl font-black text-amber-950 mt-0.5 block">{stats.fatGrams}g</span>
                <span className="text-[10px] text-slate-400">30% total</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
