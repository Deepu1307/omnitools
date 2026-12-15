'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import {
  Share2,
  ArrowLeft,
  Cake,
  Award,
  BookmarkPlus,
  Trash2,
  Users,
  Clock,
  Sparkles,
  Image as ImageIcon,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import ShareToolButton from '@/components/ShareToolButton';

const getTodayLocal = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface SavedBirthday {
  id: string;
  label: string;
  birthDate: string;
}

const AGE_FAQS = [
  {
    q: 'How is exact chronological age calculated across leap years?',
    a: 'Exact age counts full calendar years and months from your date of birth to the target date, automatically accounting for 28-, 29-, 30-, and 31-day months as well as February 29 leap years.',
  },
  {
    q: 'Can I compare the age gap between two people?',
    a: 'Yes. Switch to the Compare Two Ages mode to find the exact years, months, days, and total days difference between any two dates of birth.',
  },
  {
    q: 'Are saved family birthdays uploaded anywhere?',
    a: 'No. Your saved birthday countdown list stays strictly in your own browser localStorage and never leaves your device.',
  },
];

function computeCalendarDiff(fromStr: string, toStr: string) {
  const [by, bm, bd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const start = new Date(by, bm - 1, bd);
  const end = new Date(ty, tm - 1, td);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;

  const older = start <= end ? start : end;
  const younger = start <= end ? end : start;

  let years = younger.getFullYear() - older.getFullYear();
  let months = younger.getMonth() - older.getMonth();
  let days = younger.getDate() - older.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(younger.getFullYear(), younger.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const diffDays = Math.floor((younger.getTime() - older.getTime()) / (1000 * 60 * 60 * 24));
  return { years, months, days, diffDays, isReversed: start > end };
}

function getDaysUntilBirthday(dobStr: string, refDate: Date) {
  const [by, bm, bd] = dobStr.split('-').map(Number);
  if (!by || !bm || !bd) return null;
  const todayMidnight = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  let nextBday = new Date(refDate.getFullYear(), bm - 1, bd);
  if (nextBday < todayMidnight) {
    nextBday = new Date(refDate.getFullYear() + 1, bm - 1, bd);
  }
  const daysLeft = Math.ceil((nextBday.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
  const turningAge = nextBday.getFullYear() - by;
  return { daysLeft, turningAge };
}

export default function AgeCalculatorPage() {
  const [mode, setMode] = useState<'single' | 'compare'>('single');
  const [birthDate, setBirthDate] = useState<string>('2000-01-01');
  const [targetDate, setTargetDate] = useState<string>('2026-12-11');
  const [secondBirthDate, setSecondBirthDate] = useState<string>('1996-08-15');
  const [liveTick, setLiveTick] = useState<boolean>(true);
  const [nowTick, setNowTick] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  // Saved birthdays tracker (localStorage)
  const [savedBirthdays, setSavedBirthdays] = useState<SavedBirthday[]>([]);
  const [profileLabel, setProfileLabel] = useState<string>('');

  useEffect(() => {
    setTargetDate(getTodayLocal());
    setNowTick(Date.now());
    try {
      const raw = localStorage.getItem('localkit_saved_birthdays');
      if (raw) setSavedBirthdays(JSON.parse(raw));
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!liveTick) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [liveTick]);

  const persistBirthdays = (next: SavedBirthday[]) => {
    setSavedBirthdays(next);
    try {
      localStorage.setItem('localkit_saved_birthdays', JSON.stringify(next));
    } catch (_) {}
  };

  const stats = useMemo(() => {
    if (!birthDate || !targetDate) return null;
    const [by, bm, bd] = birthDate.split('-').map(Number);
    const [ty, tm, td] = targetDate.split('-').map(Number);
    const birth = new Date(by, bm - 1, bd);
    const target = new Date(ty, tm - 1, td);
    if (isNaN(birth.getTime()) || isNaN(target.getTime()) || birth > target) return null;

    const cal = computeCalendarDiff(birthDate, targetDate);
    if (!cal) return null;

    const todayStr = nowTick > 0 ? getTodayLocal() : '';
    const isTargetingToday = nowTick > 0 && targetDate === todayStr;
    const exactTargetMs = isTargetingToday
      ? nowTick
      : new Date(ty, tm - 1, td, 12, 0, 0).getTime();
    const diffMs = Math.max(0, exactTargetMs - birth.getTime());

    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const totalWeeks = Math.floor(totalDays / 7);
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const totalMinutes = Math.floor(diffMs / (1000 * 60));
    const totalSeconds = Math.floor(diffMs / 1000);

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const birthDayOfWeek = daysOfWeek[birth.getDay()];

    const bdayInfo = getDaysUntilBirthday(birthDate, target);
    const daysUntilNextBday = bdayInfo?.daysLeft ?? 0;

    const zodiacList = [
      { sign: 'Capricorn', start: [1, 1], end: [1, 19] },
      { sign: 'Aquarius', start: [1, 20], end: [2, 18] },
      { sign: 'Pisces', start: [2, 19], end: [3, 20] },
      { sign: 'Aries', start: [3, 21], end: [4, 19] },
      { sign: 'Taurus', start: [4, 20], end: [5, 20] },
      { sign: 'Gemini', start: [5, 21], end: [6, 20] },
      { sign: 'Cancer', start: [6, 21], end: [7, 22] },
      { sign: 'Leo', start: [7, 23], end: [8, 22] },
      { sign: 'Virgo', start: [8, 23], end: [9, 22] },
      { sign: 'Libra', start: [9, 23], end: [10, 22] },
      { sign: 'Scorpio', start: [10, 23], end: [11, 21] },
      { sign: 'Sagittarius', start: [11, 22], end: [12, 21] },
      { sign: 'Capricorn', start: [12, 22], end: [12, 31] },
    ];
    const birthMonth = birth.getMonth() + 1;
    const birthDay = birth.getDate();
    const zodiac =
      zodiacList.find(
        ({ start, end }) => (birthMonth === start[0] && birthDay >= start[1]) || (birthMonth === end[0] && birthDay <= end[1])
      )?.sign || 'Capricorn';

    const formatMilestone = (daysAhead: number) =>
      new Date(birth.getTime() + daysAhead * 86400000).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });

    const billionSecondsDate = new Date(birth.getTime() + 1_000_000_000 * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const earthYears = totalDays / 365.2425;
    const hijriYearsApprox = (totalDays / 354.367).toFixed(1);
    let hijriDobFormatted = '';
    try {
      hijriDobFormatted = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(birth);
    } catch {
      hijriDobFormatted = `${hijriYearsApprox} Hijri yrs`;
    }

    const eighteenthDate = new Date(birth.getFullYear() + 18, birth.getMonth(), birth.getDate());
    const todayMid = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    const daysToEighteen = Math.ceil((eighteenthDate.getTime() - todayMid.getTime()) / 86400000);

    return {
      years: cal.years,
      months: cal.months,
      days: cal.days,
      totalDays,
      totalWeeks,
      totalHours,
      totalMinutes,
      totalSeconds,
      birthDayOfWeek,
      daysUntilNextBday,
      zodiac,
      hijriYearsApprox,
      hijriDobFormatted,
      daysToEighteen,
      eighteenthDateFormatted: eighteenthDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      tenThousandDaysFormatted: formatMilestone(10000),
      twentyThousandDaysFormatted: formatMilestone(20000),
      billionSecondsDate,
      planetary: {
        mercury: (earthYears / 0.2408467).toFixed(1),
        venus: (earthYears / 0.61519726).toFixed(1),
        mars: (earthYears / 1.8808158).toFixed(1),
        jupiter: (earthYears / 11.862615).toFixed(2),
      },
    };
  }, [birthDate, targetDate, nowTick]);

  const ageGap = useMemo(() => {
    if (mode !== 'compare') return null;
    return computeCalendarDiff(birthDate, secondBirthDate);
  }, [mode, birthDate, secondBirthDate]);

  const sortedBirthdays = useMemo(() => {
    const now = new Date();
    return savedBirthdays
      .map((item) => {
        const info = getDaysUntilBirthday(item.birthDate, now);
        return { ...item, daysLeft: info?.daysLeft ?? 999, turningAge: info?.turningAge ?? 0 };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [savedBirthdays]);

  const handleSaveBirthday = (e: React.FormEvent) => {
    e.preventDefault();
    const label = profileLabel.trim() || `Person (${birthDate})`;
    const next: SavedBirthday[] = [
      { id: Date.now().toString(), label, birthDate },
      ...savedBirthdays.filter((x) => !(x.label === label && x.birthDate === birthDate)),
    ].slice(0, 12);
    persistBirthdays(next);
    setProfileLabel('');
  };

  const [copiedImg, setCopiedImg] = useState(false);

  const buildAgeCardBlob = async (): Promise<Blob | null> => {
    if (!stats) return null;
    const c = document.createElement('canvas');
    c.width = 920;
    c.height = 520;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 920, 520);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#312e81');
    grad.addColorStop(1, '#4f46e5');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(0, 0, 920, 520, 28);
    ctx.fill();

    // Subtle card frame
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(24, 24, 872, 472, 20);
    ctx.stroke();

    // Header pill
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(48, 48, 280, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#c7d2fe';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('CHRONOLOGICAL AGE MILESTONE', 68, 70);

    ctx.fillStyle = '#e0e7ff';
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Born ${birthDate}`, 872, 70);

    // Hero Age
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Inter, system-ui, sans-serif';
    ctx.fillText(`${stats.years} yrs • ${stats.months} mos • ${stats.days} days`, 48, 170);

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText(
      `Next birthday in ${stats.daysUntilNextBday} days • Born on a ${stats.birthDayOfWeek} • Zodiac: ${stats.zodiac}`,
      48,
      218
    );

    // 3 Stat Tiles
    const tiles = [
      { label: 'TOTAL DAYS LIVED', val: stats.totalDays.toLocaleString() },
      { label: 'TOTAL HOURS LIVED', val: stats.totalHours.toLocaleString() },
      { label: 'LIVE SECONDS', val: stats.totalSeconds.toLocaleString() },
    ];
    tiles.forEach((tile, idx) => {
      const tx = 48 + idx * 282;
      const ty = 266;
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.beginPath();
      ctx.roundRect(tx, ty, 264, 128, 16);
      ctx.fill();

      ctx.fillStyle = '#c7d2fe';
      ctx.font = 'bold 12px Inter, system-ui, sans-serif';
      ctx.fillText(tile.label, tx + 20, ty + 36);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px Inter, system-ui, sans-serif';
      ctx.fillText(tile.val, tx + 20, ty + 88);
    });

    // Footer branding
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.fillText('Generated privately on LocalKit.online/tools/age-calculator', 48, 456);

    return new Promise((resolve) => c.toBlob((blob) => resolve(blob), 'image/png'));
  };

  const handleCopySummary = () => {
    if (!stats) return;
    const text = `I am ${stats.years} years, ${stats.months} months, and ${stats.days} days old (${stats.totalDays.toLocaleString()} days / ${stats.totalSeconds.toLocaleString()} seconds)! Calculated on LocalKit.online`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyAgeImage = async () => {
    const blob = await buildAgeCardBlob();
    if (!blob) return;
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedImg(true);
        setTimeout(() => setCopiedImg(false), 2500);
        return;
      }
    } catch {
      // fallback to download if clipboard image write is blocked
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `age-milestone-${stats?.years || 0}yrs.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadAgeImage = async () => {
    const blob = await buildAgeCardBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `age-milestone-${stats?.years || 0}yrs.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="Exact Age & Birthday Tracker" slug="age-calculator" />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Exact Age & Birthday Tracker</h1>
          <p className="text-sm text-slate-500 mt-1">
            Calculate your exact chronological age down to live seconds, compare two birthdates, and track upcoming family birthdays.
          </p>
        </div>
        {stats && mode === 'single' && (
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={handleCopyAgeImage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm transition-colors"
            >
              {copiedImg ? <Check className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
              <span>{copiedImg ? 'Copied Card Image!' : 'Copy Image Card'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAgeImage}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Save PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied Text!' : 'Copy Text'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex p-1 bg-slate-100 rounded-xl mb-6">
        <button
          onClick={() => setMode('single')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            mode === 'single' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Exact Age & Milestones</span>
        </button>
        <button
          onClick={() => setMode('compare')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
            mode === 'compare' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Compare Two Ages</span>
        </button>
      </div>

      {/* Input Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              {mode === 'compare' ? 'Person A Date of Birth' : 'Date of Birth'}
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {mode === 'single' ? (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Calculate Age As Of
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Person B Date of Birth
              </label>
              <input
                type="date"
                value={secondBirthDate}
                onChange={(e) => setSecondBirthDate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
        </div>

        {/* Save Birthday Quick Form */}
        {mode === 'single' && (
          <form onSubmit={handleSaveBirthday} className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={profileLabel}
              onChange={(e) => setProfileLabel(e.target.value)}
              placeholder="Save DOB for countdown (e.g., Mom, Alex, Baby)..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save Birthday</span>
            </button>
          </form>
        )}
      </div>

      {/* Age Difference Result */}
      {mode === 'compare' && ageGap && (
        <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-6 sm:p-8 text-white shadow-lg mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">Exact Age Difference</span>
          <div className="mt-2 text-3xl sm:text-5xl font-black tracking-tight flex flex-wrap items-baseline gap-3">
            <span>{ageGap.years} <span className="text-lg font-medium text-indigo-200">years</span></span>
            <span>{ageGap.months} <span className="text-lg font-medium text-indigo-200">months</span></span>
            <span>{ageGap.days} <span className="text-lg font-medium text-indigo-200">days</span></span>
          </div>
          <p className="mt-3 text-xs text-indigo-100">
            Total difference: <strong>{ageGap.diffDays.toLocaleString()} days</strong> ({Math.floor(ageGap.diffDays / 7).toLocaleString()} weeks).
          </p>
        </div>
      )}

      {/* Results Section */}
      {mode === 'single' && stats && (
        <div className="space-y-6 mb-8">
          <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-2xl p-6 sm:p-8 text-white shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Current Exact Age</span>
              <button
                onClick={() => setLiveTick((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold transition-colors"
              >
                <span className={`w-2 h-2 rounded-full ${liveTick ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                <span>{liveTick ? 'Live Seconds ON' : 'Paused'}</span>
              </button>
            </div>
            <div className="mt-2 text-3xl sm:text-5xl font-black tracking-tight flex flex-wrap items-baseline gap-3">
              <span>{stats.years} <span className="text-lg sm:text-2xl font-medium text-indigo-200">years</span></span>
              <span>{stats.months} <span className="text-lg sm:text-2xl font-medium text-indigo-200">months</span></span>
              <span>{stats.days} <span className="text-lg sm:text-2xl font-medium text-indigo-200">days</span></span>
            </div>
            <p className="mt-4 text-xs sm:text-sm text-indigo-100">
              Born on a <strong className="text-white">{stats.birthDayOfWeek}</strong> • Zodiac: <strong className="text-white">{stats.zodiac}</strong> • Live Seconds:{' '}
              <strong className="text-white font-mono">{stats.totalSeconds.toLocaleString()}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-medium text-slate-400 uppercase">Total Days</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalDays.toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-medium text-slate-400 uppercase">Total Weeks</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalWeeks.toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-medium text-slate-400 uppercase">Total Hours</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalHours.toLocaleString()}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-medium text-slate-400 uppercase">Total Minutes</span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalMinutes.toLocaleString()}</p>
            </div>
          </div>

          {/* Birthday & Milestone Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 flex items-start gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl shrink-0">
                <Cake className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Next Birthday Countdown</h4>
                <p className="text-2xl font-extrabold text-amber-700 mt-1">
                  {stats.daysUntilNextBday === 0 ? 'Happy Birthday Today!' : `${stats.daysUntilNextBday} days`}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Until turning {stats.years + (stats.daysUntilNextBday === 0 ? 0 : 1)} years old.</p>
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 flex items-start gap-4">
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Life Day, Hijri &amp; 18th Milestones</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Hijri Birth Date: <strong>{stats.hijriDobFormatted}</strong> ({stats.hijriYearsApprox} lunar yrs)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  18th Birthday:{' '}
                  <strong>
                    {stats.daysToEighteen > 0
                      ? `${stats.eighteenthDateFormatted} (${stats.daysToEighteen.toLocaleString()} days left)`
                      : `${stats.eighteenthDateFormatted} (Reached)`}
                  </strong>
                </p>
                <p className="text-xs text-slate-600 mt-0.5">10,000 Days: <strong>{stats.tenThousandDaysFormatted}</strong></p>
                <p className="text-xs text-slate-600 mt-0.5">1 Billion Secs: <strong>{stats.billionSecondsDate}</strong></p>
              </div>
            </div>
          </div>

          {/* Planetary Age Fun Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Your Age Across Other Planets</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Mercury Years</span>
                <strong className="text-base text-slate-900">{stats.planetary.mercury} yrs</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Venus Years</span>
                <strong className="text-base text-slate-900">{stats.planetary.venus} yrs</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Mars Years</span>
                <strong className="text-base text-slate-900">{stats.planetary.mars} yrs</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block">Jupiter Years</span>
                <strong className="text-base text-slate-900">{stats.planetary.jupiter} yrs</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Family & Friends Birthday Tracker */}
      {sortedBirthdays.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mb-8">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold text-slate-900">Saved Birthday Countdowns (Browser Local)</h3>
            <span className="text-[11px] text-slate-400">Sorted by closest birthday</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sortedBirthdays.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
              >
                <button
                  onClick={() => {
                    setMode('single');
                    setBirthDate(item.birthDate);
                  }}
                  className="text-left min-w-0 flex-1 hover:text-indigo-600"
                >
                  <p className="text-xs font-bold text-slate-800 truncate">{item.label}</p>
                  <p className="text-[11px] text-indigo-700 font-semibold mt-0.5">
                    {item.daysLeft === 0 ? 'Birthday Today!' : `${item.daysLeft}d left`} • Turning {item.turningAge}
                  </p>
                </button>
                <button
                  onClick={() => persistBirthdays(savedBirthdays.filter((b) => b.id !== item.id))}
                  className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                  aria-label="Delete saved birthday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <ToolFaqSection faqs={AGE_FAQS} />
      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
