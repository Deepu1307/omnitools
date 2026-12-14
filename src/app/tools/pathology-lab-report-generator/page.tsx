'use client';

import React, { useState, useEffect } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import {
  FlaskConical,
  Plus,
  Trash2,
  Printer,
  Save,
  Check,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  ShieldCheck,
  ImagePlus,
  X,
} from 'lucide-react';

interface TestRow {
  id: string;
  name: string;
  value: string;
  unit: string;
  refRange: string;
  flag: 'Normal' | 'Low' | 'High';
}

interface LabProfile {
  labName: string;
  tagline: string;
  address: string;
  phone: string;
  website: string;
  pathologist: string;
  reportTitle: string;
  footerText: string;
  accentColor: string;
  logoDataUrl: string;
  signatureDataUrl: string;
  headerImageUrl: string;
  footerImageUrl: string;
}

const LAB_PROFILE_KEY = 'localkit_pathology_lab_profile_v1';

const DEFAULT_PROFILE: LabProfile = {
  labName: 'LocalKit Diagnostics & Pathology',
  tagline: 'ISO 9001:2015 Certified Diagnostic Centre',
  address: '101 Health Plaza, Main Market Road',
  phone: '+91 9876543210',
  website: 'localkit.online',
  pathologist: 'Dr. A. Sharma, MD (Pathology)',
  reportTitle: 'CLINICAL PATHOLOGY REPORT',
  footerText: 'Tested at LocalKit Diagnostics • Electronically verified report • Not valid for medico-legal purposes.',
  accentColor: '#0e7490',
  logoDataUrl: '',
  signatureDataUrl: '',
  headerImageUrl: '',
  footerImageUrl: '',
};

const SAMPLE_HEADER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="110" viewBox="0 0 800 110">
    <rect width="800" height="110" fill="#0e7490" rx="8"/>
    <circle cx="58" cy="55" r="28" fill="#ffffff" fill-opacity="0.18"/>
    <text x="58" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#ffffff">+</text>
    <text x="105" y="48" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#ffffff">LOCALKIT DIAGNOSTICS &amp; PATHOLOGY</text>
    <text x="105" y="72" font-family="Arial,sans-serif" font-size="13" fill="#cffafe">NABL Accredited Lab • 24x7 Automated Biochemistry &amp; Hematology</text>
    <text x="775" y="48" text-anchor="end" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#ffffff">+91 9876543210</text>
    <text x="775" y="70" text-anchor="end" font-family="Arial,sans-serif" font-size="12" fill="#cffafe">101 Health Plaza, Main Market Road</text>
  </svg>`
)}`;

const SAMPLE_FOOTER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="56" viewBox="0 0 800 56">
    <rect width="800" height="56" fill="#f1f5f9" rx="6"/>
    <line x1="0" y1="2" x2="800" y2="2" stroke="#0e7490" stroke-width="3"/>
    <text x="400" y="25" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="bold" fill="#0f172a">Home Sample Collection Available • Reports Online at localkit.online</text>
    <text x="400" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" fill="#475569">Electronically verified clinical report • Not valid for medico-legal purposes</text>
  </svg>`
)}`;

const TEST_TEMPLATES: Record<string, { label: string; rows: Omit<TestRow, 'id'>[] }> = {
  cbc: {
    label: 'CBC (Complete Blood Count)',
    rows: [
      { name: 'Hemoglobin (Hb)', value: '13.8', unit: 'g/dL', refRange: '13.0 - 17.0', flag: 'Normal' },
      { name: 'Total WBC Count', value: '7,400', unit: '/cumm', refRange: '4,000 - 11,000', flag: 'Normal' },
      { name: 'Total RBC Count', value: '4.8', unit: 'mill/cumm', refRange: '4.5 - 5.5', flag: 'Normal' },
      { name: 'Platelet Count', value: '245,000', unit: '/cumm', refRange: '150,000 - 450,000', flag: 'Normal' },
      { name: 'Hematocrit (PCV)', value: '42.0', unit: '%', refRange: '40.0 - 50.0', flag: 'Normal' },
      { name: 'MCV', value: '87.5', unit: 'fL', refRange: '80.0 - 100.0', flag: 'Normal' },
      { name: 'MCH', value: '28.8', unit: 'pg', refRange: '27.0 - 32.0', flag: 'Normal' },
      { name: 'MCHC', value: '33.0', unit: 'g/dL', refRange: '32.0 - 36.0', flag: 'Normal' },
      { name: 'Neutrophils', value: '60', unit: '%', refRange: '40 - 75', flag: 'Normal' },
      { name: 'Lymphocytes', value: '32', unit: '%', refRange: '20 - 45', flag: 'Normal' },
      { name: 'Monocytes', value: '5', unit: '%', refRange: '2 - 10', flag: 'Normal' },
      { name: 'Eosinophils', value: '3', unit: '%', refRange: '1 - 6', flag: 'Normal' },
    ],
  },
  lipid: {
    label: 'Lipid Profile',
    rows: [
      { name: 'Total Cholesterol', value: '185', unit: 'mg/dL', refRange: '< 200', flag: 'Normal' },
      { name: 'Triglycerides', value: '168', unit: 'mg/dL', refRange: '< 150', flag: 'High' },
      { name: 'HDL Cholesterol', value: '46', unit: 'mg/dL', refRange: '> 40', flag: 'Normal' },
      { name: 'LDL Cholesterol', value: '105', unit: 'mg/dL', refRange: '< 100', flag: 'High' },
      { name: 'VLDL Cholesterol', value: '34', unit: 'mg/dL', refRange: '5 - 40', flag: 'Normal' },
      { name: 'Total / HDL Ratio', value: '4.0', unit: 'ratio', refRange: '< 5.0', flag: 'Normal' },
    ],
  },
  lft: {
    label: 'Liver Function (LFT)',
    rows: [
      { name: 'Total Bilirubin', value: '0.8', unit: 'mg/dL', refRange: '0.2 - 1.2', flag: 'Normal' },
      { name: 'Direct Bilirubin', value: '0.2', unit: 'mg/dL', refRange: '0.0 - 0.3', flag: 'Normal' },
      { name: 'Indirect Bilirubin', value: '0.6', unit: 'mg/dL', refRange: '0.2 - 0.9', flag: 'Normal' },
      { name: 'SGOT (AST)', value: '28', unit: 'U/L', refRange: '5 - 40', flag: 'Normal' },
      { name: 'SGPT (ALT)', value: '32', unit: 'U/L', refRange: '7 - 56', flag: 'Normal' },
      { name: 'Alkaline Phosphatase (ALP)', value: '88', unit: 'U/L', refRange: '44 - 147', flag: 'Normal' },
      { name: 'Total Protein', value: '7.1', unit: 'g/dL', refRange: '6.0 - 8.3', flag: 'Normal' },
      { name: 'Serum Albumin', value: '4.2', unit: 'g/dL', refRange: '3.5 - 5.2', flag: 'Normal' },
    ],
  },
  kft: {
    label: 'Kidney Function (KFT)',
    rows: [
      { name: 'Blood Urea', value: '26', unit: 'mg/dL', refRange: '15 - 40', flag: 'Normal' },
      { name: 'BUN (Blood Urea Nitrogen)', value: '12.1', unit: 'mg/dL', refRange: '7 - 20', flag: 'Normal' },
      { name: 'Serum Creatinine', value: '0.9', unit: 'mg/dL', refRange: '0.7 - 1.3', flag: 'Normal' },
      { name: 'Uric Acid', value: '5.4', unit: 'mg/dL', refRange: '3.5 - 7.2', flag: 'Normal' },
      { name: 'Serum Sodium (Na+)', value: '140', unit: 'mEq/L', refRange: '136 - 145', flag: 'Normal' },
      { name: 'Serum Potassium (K+)', value: '4.2', unit: 'mEq/L', refRange: '3.5 - 5.1', flag: 'Normal' },
      { name: 'Serum Chloride (Cl-)', value: '102', unit: 'mEq/L', refRange: '98 - 107', flag: 'Normal' },
    ],
  },
  sugar: {
    label: 'Blood Sugar & HbA1c',
    rows: [
      { name: 'Fasting Blood Sugar (FBS)', value: '96', unit: 'mg/dL', refRange: '70 - 100', flag: 'Normal' },
      { name: 'Post-Prandial (PPBS)', value: '132', unit: 'mg/dL', refRange: '< 140', flag: 'Normal' },
      { name: 'Random Blood Sugar (RBS)', value: '112', unit: 'mg/dL', refRange: '70 - 140', flag: 'Normal' },
      { name: 'HbA1c', value: '5.6', unit: '%', refRange: '< 5.7', flag: 'Normal' },
    ],
  },
  thyroid: {
    label: 'Thyroid Profile (TFT)',
    rows: [
      { name: 'TSH (Ultrasensitive)', value: '2.4', unit: 'µIU/mL', refRange: '0.4 - 4.2', flag: 'Normal' },
      { name: 'Total T3', value: '115', unit: 'ng/dL', refRange: '80 - 200', flag: 'Normal' },
      { name: 'Total T4', value: '8.2', unit: 'µg/dL', refRange: '5.1 - 14.1', flag: 'Normal' },
    ],
  },
};

const FAQS = [
  {
    q: 'Is patient data uploaded to any server?',
    a: 'No. Everything runs 100% locally in your browser. Your lab profile can be saved in localStorage for reuse, and patient reports are printed or saved as PDF directly from your device.',
  },
  {
    q: 'Can I customize test parameters and reference ranges?',
    a: 'Yes. Start from any one-click panel (CBC, Lipid, LFT, KFT, Blood Sugar, Thyroid) or add custom test rows, edit reference ranges, and mark High/Low flags.',
  },
];

export default function PathologyLabReportGeneratorPage() {
  const [profile, setProfile] = useState<LabProfile>(DEFAULT_PROFILE);
  const [savedProfileToast, setSavedProfileToast] = useState(false);

  const [patientName, setPatientName] = useState('Rahul Verma');
  const [ageGender, setAgeGender] = useState('34 Yrs / Male');
  const [sampleId, setSampleId] = useState('LAB-2026-1042');
  const [refDoctor, setRefDoctor] = useState('Dr. S. Mehta');
  const [sampleType, setSampleType] = useState('Whole Blood / Serum');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('All parameters are within normal physiological limits. Correlate clinically.');

  const [rows, setRows] = useState<TestRow[]>(() =>
    TEST_TEMPLATES.cbc.rows.map((r, i) => ({ ...r, id: `init-${i}` }))
  );

  const [showPreview, setShowPreview] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAB_PROFILE_KEY);
      if (saved) setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(saved) });
    } catch {
      // ignore
    }
  }, []);

  const saveLabProfile = () => {
    try {
      localStorage.setItem(LAB_PROFILE_KEY, JSON.stringify(profile));
      setSavedProfileToast(true);
      setTimeout(() => setSavedProfileToast(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleImageUpload = (
    file: File,
    field: 'logoDataUrl' | 'signatureDataUrl' | 'headerImageUrl' | 'footerImageUrl'
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const applyTemplate = (key: string) => {
    const tpl = TEST_TEMPLATES[key];
    if (!tpl) return;
    const newRows = tpl.rows.map((r, i) => ({ ...r, id: `${key}-${Date.now()}-${i}` }));
    setRows((prev) => {
      const existingNames = new Set(prev.map((p) => p.name.trim().toLowerCase()));
      const filtered = newRows.filter((nr) => !existingNames.has(nr.name.trim().toLowerCase()));
      return [...prev, ...filtered];
    });
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `${Date.now()}`, name: '', value: '', unit: '', refRange: '', flag: 'Normal' },
    ]);
  };

  const updateRow = (id: string, patch: Partial<TestRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-8 print:p-0 print:max-w-none print:m-0">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }
          body {
            background: #ffffff !important;
          }
          table {
            page-break-inside: auto;
          }
          thead {
            display: table-header-group;
          }
          tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-keep-together {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6 print:hidden">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Pathology Lab Report Generator" slug="pathology-lab-report-generator" />
      </div>

      <div className="mb-7 print:hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200 mb-3">
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Pathology &amp; Diagnostic Labs • A4 Printable PDF</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Pathology Lab Report Generator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Create clean, printable A4 diagnostic reports with CBC, LFT, KFT, Lipid, Thyroid &amp; Sugar templates. 100% private.
        </p>
      </div>

      <div className={isMaximized ? 'fixed inset-0 z-50 bg-slate-100 overflow-y-auto p-4 sm:p-6' : ''}>
        {isMaximized && (
          <div className="w-full flex items-center justify-between gap-2 mb-4 print:hidden">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Expanded Lab Report Workspace
            </span>
            <button
              type="button"
              onClick={() => setIsMaximized(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Minimize</span>
            </button>
          </div>
        )}

        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${isMaximized ? 'w-full' : ''}`}>
          {/* Left Form */}
          <div className={`${showPreview ? 'lg:col-span-6' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-5 print:hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Quick Test Panels
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                >
                  {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
                </button>
                {!isMaximized && (
                  <button
                    type="button"
                    onClick={() => setIsMaximized(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Maximize</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Object.entries(TEST_TEMPLATES).map(([key, tpl]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyTemplate(key)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-cyan-50 hover:border-cyan-300 text-xs font-bold text-slate-700 transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* Lab Details */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Lab / Diagnostic Centre Details
                </span>
                <button
                  type="button"
                  onClick={saveLabProfile}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                >
                  {savedProfileToast ? <Check className="w-3 h-3 text-emerald-400" /> : <Save className="w-3 h-3" />}
                  <span>{savedProfileToast ? 'Saved!' : 'Save Lab Info'}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Lab Name"
                  value={profile.labName}
                  onChange={(e) => setProfile({ ...profile, labName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Certification / Tagline"
                  value={profile.tagline}
                  onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Address"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Pathologist Name"
                  value={profile.pathologist}
                  onChange={(e) => setProfile({ ...profile, pathologist: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Website / Email"
                  value={profile.website}
                  onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Report Header Title (e.g. CLINICAL PATHOLOGY REPORT)"
                  value={profile.reportTitle}
                  onChange={(e) => setProfile({ ...profile, reportTitle: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
                />
                <input
                  type="text"
                  placeholder="Custom Footer Text"
                  value={profile.footerText}
                  onChange={(e) => setProfile({ ...profile, footerText: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800"
                />
              </div>

              {/* Separate Logo, Signature & Accent Color */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-cyan-700" />
                  <span>{profile.logoDataUrl ? 'Change Lab Logo' : 'Upload Lab Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, 'logoDataUrl');
                    }}
                  />
                </label>
                {profile.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, logoDataUrl: '' })}
                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Remove Lab Logo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{profile.signatureDataUrl ? 'Change Sign/Stamp' : 'Upload Sign/Stamp'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, 'signatureDataUrl');
                    }}
                  />
                </label>
                {profile.signatureDataUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, signatureDataUrl: '' })}
                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Remove Signature/Stamp"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] font-bold text-slate-500">Accent:</span>
                  {['#0e7490', '#0f172a', '#2563eb', '#059669', '#7c3aed'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setProfile({ ...profile, accentColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-5 h-5 rounded-full border-2 ${profile.accentColor === col ? 'border-slate-900 scale-110' : 'border-white'}`}
                      aria-label={`Select accent color ${col}`}
                    />
                  ))}
                  <label
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-[10px] font-bold text-slate-700 cursor-pointer ml-1"
                    title="Pick any custom accent color"
                  >
                    <input
                      type="color"
                      value={profile.accentColor}
                      onChange={(e) => setProfile({ ...profile, accentColor: e.target.value })}
                      aria-label="Pick custom accent color"
                      className="w-4 h-4 rounded-full cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span>Custom</span>
                  </label>
                </div>
              </div>

              {/* Optional Full-Width Header & Footer Banner Uploads + Sample Testers */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-cyan-700" />
                  <span>{profile.headerImageUrl ? 'Change Header Banner' : 'Upload Header Banner'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, 'headerImageUrl');
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, headerImageUrl: SAMPLE_HEADER_SVG })}
                  className="px-2 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-[11px] font-bold text-cyan-800"
                >
                  Sample Header
                </button>
                {profile.headerImageUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, headerImageUrl: '' })}
                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Remove Header Banner"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{profile.footerImageUrl ? 'Change Footer Banner' : 'Upload Footer Banner'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, 'footerImageUrl');
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, footerImageUrl: SAMPLE_FOOTER_SVG })}
                  className="px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-[11px] font-bold text-indigo-800"
                >
                  Sample Footer
                </button>
                {profile.footerImageUrl && (
                  <button
                    type="button"
                    onClick={() => setProfile({ ...profile, footerImageUrl: '' })}
                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Remove Footer Banner"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Patient Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Patient Name"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
              />
              <input
                type="text"
                placeholder="Age / Gender"
                value={ageGender}
                onChange={(e) => setAgeGender(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
              />
              <input
                type="text"
                placeholder="Sample ID"
                value={sampleId}
                onChange={(e) => setSampleId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-800"
              />
              <input
                type="text"
                placeholder="Ref. Doctor"
                value={refDoctor}
                onChange={(e) => setRefDoctor(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
              />
              <input
                type="text"
                placeholder="Sample Type"
                value={sampleType}
                onChange={(e) => setSampleType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
              />
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800"
              />
            </div>

            {/* Test Rows */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Test Parameters ({rows.length})
                </span>
                <div className="flex items-center gap-2">
                  {rows.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRows([])}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-xs font-bold text-slate-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear All</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Test</span>
                  </button>
                </div>
              </div>

              {rows.map((r) => (
                <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center p-2.5 sm:p-2 rounded-xl border border-slate-200 bg-slate-50/70">
                  <input
                    type="text"
                    placeholder="Test Name"
                    value={r.name}
                    onChange={(e) => updateRow(r.id, { name: e.target.value })}
                    className="col-span-12 sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Result"
                    value={r.value}
                    onChange={(e) => updateRow(r.id, { value: e.target.value })}
                    className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={r.unit}
                    onChange={(e) => updateRow(r.id, { unit: e.target.value })}
                    className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Ref Range"
                    value={r.refRange}
                    onChange={(e) => updateRow(r.id, { refRange: e.target.value })}
                    className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <select
                    value={r.flag}
                    onChange={(e) => updateRow(r.id, { flag: e.target.value as TestRow['flag'] })}
                    className="col-span-2 sm:col-span-1 px-1 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-bold"
                  >
                    <option value="Normal">OK</option>
                    <option value="High">H</option>
                    <option value="Low">L</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeRow(r.id)}
                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                    aria-label="Remove test"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <textarea
              rows={2}
              placeholder="Clinical Notes / Interpretation"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800"
            />

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save A4 Lab Report PDF</span>
            </button>
          </div>

          {/* Right: Live A4 Printable Report */}
          <div className={`${showPreview ? 'lg:col-span-6 flex' : 'hidden print:flex'} flex-col print:min-h-[297mm] bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm print:border-0 print:shadow-none print:rounded-none print:p-[14mm]`}>
            {profile.headerImageUrl ? (
              <div className="mb-4">
                <img
                  src={profile.headerImageUrl}
                  alt="Lab Header Banner"
                  className="w-full max-h-28 object-contain"
                />
              </div>
            ) : (
              <div style={{ borderBottomColor: profile.accentColor }} className="border-b-2 pb-4 mb-4 flex justify-between items-start gap-4">
                <div className="flex items-start gap-3">
                  {profile.logoDataUrl && (
                    <img
                      src={profile.logoDataUrl}
                      alt="Lab Logo"
                      className="w-14 h-14 object-contain rounded-lg shrink-0"
                    />
                  )}
                  <div>
                    <h2 style={{ color: profile.accentColor }} className="text-xl font-black">{profile.labName}</h2>
                    <p className="text-xs font-semibold text-slate-600">{profile.tagline}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{profile.address}</p>
                  </div>
                </div>
                <div className="text-right text-[11px] text-slate-600 shrink-0">
                  <p className="font-bold">{profile.phone}</p>
                  <p>{profile.website}</p>
                </div>
              </div>
            )}

            {profile.reportTitle && (
              <div className="text-center mb-4">
                <span
                  style={{ backgroundColor: `${profile.accentColor}15`, color: profile.accentColor }}
                  className="inline-block px-3 py-1 rounded-md text-xs font-black tracking-wider uppercase"
                >
                  {profile.reportTitle}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200 mb-5">
              <div><span className="text-slate-500">Patient:</span> <strong>{patientName}</strong></div>
              <div><span className="text-slate-500">Sample ID:</span> <strong className="font-mono">{sampleId}</strong></div>
              <div><span className="text-slate-500">Age / Gender:</span> <strong>{ageGender}</strong></div>
              <div><span className="text-slate-500">Date:</span> <strong>{reportDate}</strong></div>
              <div><span className="text-slate-500">Ref. By:</span> <strong>{refDoctor}</strong></div>
              <div><span className="text-slate-500">Sample:</span> <strong>{sampleType}</strong></div>
            </div>

            <table className="w-full text-left text-xs border-collapse mb-5">
              <thead>
                <tr className="border-b-2 border-slate-800 text-slate-700 uppercase text-[11px]">
                  <th className="py-2 pr-2">Test Description</th>
                  <th className="py-2 pr-2">Result</th>
                  <th className="py-2 pr-2">Unit</th>
                  <th className="py-2">Reference Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-2 font-semibold text-slate-800">{r.name || '—'}</td>
                    <td className={`py-2 pr-2 font-extrabold ${r.flag === 'High' ? 'text-rose-600' : r.flag === 'Low' ? 'text-amber-600' : 'text-slate-900'}`}>
                      {r.value || '—'} {r.flag !== 'Normal' && <span className="text-[10px] ml-1">({r.flag})</span>}
                    </td>
                    <td className="py-2 pr-2 text-slate-600">{r.unit}</td>
                    <td className="py-2 text-slate-600">{r.refRange}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {notes && (
              <div className="print-keep-together text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 mb-8">
                <strong className="block text-[11px] uppercase text-slate-500 mb-1">Clinical Notes</strong>
                {notes}
              </div>
            )}

            <div className="mt-auto pt-6 print-keep-together">
              <div className="flex justify-end items-end pt-4 border-t border-slate-200 text-xs">
                <div className="text-right ml-auto">
                  {profile.signatureDataUrl ? (
                    <img
                      src={profile.signatureDataUrl}
                      alt="Authorized Signature"
                      className="h-12 object-contain ml-auto mb-1"
                    />
                  ) : (
                    <div className="h-8" />
                  )}
                  <p className="font-bold text-slate-900">{profile.pathologist}</p>
                  <p className="text-[11px] text-slate-500">Authorized Signatory</p>
                </div>
              </div>

              {profile.footerImageUrl ? (
                <div className="mt-4 pt-2">
                  <img
                    src={profile.footerImageUrl}
                    alt="Lab Footer Banner"
                    className="w-full max-h-20 object-contain"
                  />
                </div>
              ) : (
                profile.footerText && (
                  <div className="mt-4 pt-3 border-t border-slate-100 text-center text-[10px] text-slate-500">
                    {profile.footerText}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="print:hidden">
        <ToolFaqSection faqs={FAQS} />
        <AdBanner slot="in-tool" className="mt-8" />
      </div>
    </div>
  );
}
