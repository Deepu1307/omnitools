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
}

const LAB_PROFILE_KEY = 'localkit_pathology_lab_profile_v1';

const DEFAULT_PROFILE: LabProfile = {
  labName: 'LocalKit Diagnostics & Pathology',
  tagline: 'ISO 9001:2015 Certified Diagnostic Centre',
  address: '101 Health Plaza, Main Market Road',
  phone: '+91 9876543210',
  website: 'localkit.online',
  pathologist: 'Dr. A. Sharma, MD (Pathology)',
};

const TEST_TEMPLATES: Record<string, { label: string; rows: Omit<TestRow, 'id'>[] }> = {
  cbc: {
    label: 'CBC (Complete Blood Count)',
    rows: [
      { name: 'Hemoglobin (Hb)', value: '13.8', unit: 'g/dL', refRange: '13.0 - 17.0', flag: 'Normal' },
      { name: 'Total WBC Count', value: '7,400', unit: '/cumm', refRange: '4,000 - 11,000', flag: 'Normal' },
      { name: 'Total RBC Count', value: '4.8', unit: 'mill/cumm', refRange: '4.5 - 5.5', flag: 'Normal' },
      { name: 'Platelet Count', value: '245,000', unit: '/cumm', refRange: '150,000 - 450,000', flag: 'Normal' },
      { name: 'Hematocrit (PCV)', value: '42.0', unit: '%', refRange: '40.0 - 50.0', flag: 'Normal' },
    ],
  },
  lipid: {
    label: 'Lipid Profile',
    rows: [
      { name: 'Total Cholesterol', value: '185', unit: 'mg/dL', refRange: '< 200', flag: 'Normal' },
      { name: 'Triglycerides', value: '168', unit: 'mg/dL', refRange: '< 150', flag: 'High' },
      { name: 'HDL Cholesterol', value: '46', unit: 'mg/dL', refRange: '> 40', flag: 'Normal' },
      { name: 'LDL Cholesterol', value: '105', unit: 'mg/dL', refRange: '< 100', flag: 'High' },
    ],
  },
  lft: {
    label: 'Liver Function (LFT)',
    rows: [
      { name: 'Total Bilirubin', value: '0.8', unit: 'mg/dL', refRange: '0.2 - 1.2', flag: 'Normal' },
      { name: 'SGOT (AST)', value: '28', unit: 'U/L', refRange: '5 - 40', flag: 'Normal' },
      { name: 'SGPT (ALT)', value: '32', unit: 'U/L', refRange: '7 - 56', flag: 'Normal' },
      { name: 'Alkaline Phosphatase', value: '88', unit: 'U/L', refRange: '44 - 147', flag: 'Normal' },
    ],
  },
  kft: {
    label: 'Kidney Function (KFT)',
    rows: [
      { name: 'Blood Urea', value: '26', unit: 'mg/dL', refRange: '15 - 40', flag: 'Normal' },
      { name: 'Serum Creatinine', value: '0.9', unit: 'mg/dL', refRange: '0.7 - 1.3', flag: 'Normal' },
      { name: 'Uric Acid', value: '5.4', unit: 'mg/dL', refRange: '3.5 - 7.2', flag: 'Normal' },
    ],
  },
  sugar: {
    label: 'Blood Sugar & HbA1c',
    rows: [
      { name: 'Fasting Blood Sugar (FBS)', value: '96', unit: 'mg/dL', refRange: '70 - 100', flag: 'Normal' },
      { name: 'Post-Prandial (PPBS)', value: '132', unit: 'mg/dL', refRange: '< 140', flag: 'Normal' },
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

  const applyTemplate = (key: string) => {
    const tpl = TEST_TEMPLATES[key];
    if (!tpl) return;
    setRows(tpl.rows.map((r, i) => ({ ...r, id: `${key}-${Date.now()}-${i}` })));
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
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
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 mb-4 print:hidden">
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

        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${isMaximized ? 'max-w-7xl mx-auto' : ''}`}>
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
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Test</span>
                </button>
              </div>

              {rows.map((r) => (
                <div key={r.id} className="grid grid-cols-12 gap-1.5 items-center p-2 rounded-xl border border-slate-200 bg-slate-50/70">
                  <input
                    type="text"
                    placeholder="Test Name"
                    value={r.name}
                    onChange={(e) => updateRow(r.id, { name: e.target.value })}
                    className="col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Result"
                    value={r.value}
                    onChange={(e) => updateRow(r.id, { value: e.target.value })}
                    className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={r.unit}
                    onChange={(e) => updateRow(r.id, { unit: e.target.value })}
                    className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Ref Range"
                    value={r.refRange}
                    onChange={(e) => updateRow(r.id, { refRange: e.target.value })}
                    className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <select
                    value={r.flag}
                    onChange={(e) => updateRow(r.id, { flag: e.target.value as TestRow['flag'] })}
                    className="col-span-1 px-1 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-bold"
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
          <div className={`${showPreview ? 'lg:col-span-6 block' : 'hidden print:block'} bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm print:border-0 print:shadow-none print:p-0`}>
            <div className="border-b-2 border-slate-900 pb-4 mb-4 flex justify-between items-start gap-4">
              <div>
                <h2 className="text-xl font-black text-slate-900">{profile.labName}</h2>
                <p className="text-xs font-semibold text-cyan-700">{profile.tagline}</p>
                <p className="text-[11px] text-slate-500 mt-1">{profile.address}</p>
              </div>
              <div className="text-right text-[11px] text-slate-600">
                <p className="font-bold">{profile.phone}</p>
                <p>{profile.website}</p>
              </div>
            </div>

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
              <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 mb-8">
                <strong className="block text-[11px] uppercase text-slate-500 mb-1">Clinical Notes</strong>
                {notes}
              </div>
            )}

            <div className="flex justify-between items-end pt-6 border-t border-slate-200 text-xs">
              <span className="text-[11px] text-slate-400 flex items-center gap-1 print:hidden">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                100% browser-generated
              </span>
              <div className="text-right">
                <div className="h-8" />
                <p className="font-bold text-slate-900">{profile.pathologist}</p>
                <p className="text-[11px] text-slate-500">Authorized Signatory</p>
              </div>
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
