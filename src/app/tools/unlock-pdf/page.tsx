'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import { ArrowLeft, Upload, Lock, Unlock, Download, ShieldCheck, Loader2, CheckCircle2, Eye } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { ensurePdfJs } from '@/lib/pdfjsLoader';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';

const FAQS = [
  {
    q: 'Do I need the current password to unlock a PDF?',
    a: 'Yes. Enter the known password once (such as your e-Aadhaar or bank statement password). Your browser decrypts every page locally and builds a permanently unlocked PDF copy.',
  },
  {
    q: 'Does my private financial PDF ever leave my computer?',
    a: 'Never. Decryption and PDF reconstruction run 100% locally in your browser with zero server uploads.',
  },
];

export default function UnlockPdfPage() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [unlockedUrl, setUnlockedUrl] = useState<string | null>(null);
  const [unlockedPages, setUnlockedPages] = useState(0);
  const [customFilename, setCustomFilename] = useState('unlocked-document');
  const [previewOpen, setPreviewOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }
    setPdfFile(file);
    setCustomFilename(`unlocked-${file.name.replace(/\.pdf$/i, '') || 'document'}`);
    setError('');
    setUnlockedUrl(null);
    setStatus('');
  };

  const handleUnlock = async () => {
    if (!pdfFile) return;
    setError('');
    setUnlockedUrl(null);
    setIsProcessing(true);
    setStatus('Decrypting PDF in browser...');

    try {
      const pdfjs = await ensurePdfJs();
      const buffer = await pdfFile.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: buffer, password: password || undefined }).promise;
      const total = doc.numPages;

      const outPdf = await PDFDocument.create();
      for (let i = 1; i <= total; i++) {
        setStatus(`Rebuilding unlocked page ${i} of ${total}...`);
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        const jpgBytes = await fetch(canvas.toDataURL('image/jpeg', 0.94)).then((r) => r.arrayBuffer());
        const embedded = await outPdf.embedJpg(jpgBytes);
        const origVp = page.getViewport({ scale: 1.0 });
        const pdfPage = outPdf.addPage([origVp.width, origVp.height]);
        pdfPage.drawImage(embedded, { x: 0, y: 0, width: origVp.width, height: origVp.height });
      }

      const bytes = await outPdf.save();
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setUnlockedUrl(URL.createObjectURL(blob));
      setUnlockedPages(total);
      setStatus('');
    } catch (err: any) {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('password') || err?.name === 'PasswordException') {
        setError('Incorrect or missing PDF password. Please enter the exact opening password.');
      } else {
        setError('Unable to unlock this PDF. Please verify the file and password.');
      }
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors" />
        <ShareToolButton toolName="Unlock PDF Locally" slug="unlock-pdf" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 mb-3">
          <Lock className="w-3.5 h-3.5" />
          <span>100% Client-Side • Zero Bank/Aadhaar Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Unlock PDF &amp; Remove Password</h1>
        <p className="text-sm text-slate-500 mt-1">
          Save an unlocked copy of password-protected bank statements, paystubs, or e-Aadhaar PDFs privately in your browser.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 rounded-2xl p-8 text-center cursor-pointer"
        >
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">{pdfFile ? pdfFile.name : 'Select Locked PDF Document'}</p>
          <p className="text-xs text-slate-500 mt-1">Decrypted locally in your browser RAM</p>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">Current PDF Opening Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password (e.g., PAN/DOB/Aadhaar code)"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="button"
          disabled={!pdfFile || isProcessing}
          onClick={handleUnlock}
          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
          <span>{isProcessing ? status || 'Unlocking...' : 'Unlock PDF Privately'}</span>
        </button>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {unlockedUrl && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Unlocked {unlockedPages} page{unlockedPages === 1 ? '' : 's'} with password removed!</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-slate-800 text-xs font-bold shrink-0"
                >
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span>Preview PDF</span>
                </button>
                <a
                  href={unlockedUrl}
                  download={`${(customFilename || 'unlocked-document').trim()}.pdf`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Unlocked PDF</span>
                </a>
              </div>
            </div>
            <FilenameInput
              value={customFilename}
              onChange={setCustomFilename}
              extension="pdf"
              label="Output Unlocked PDF Filename"
            />
          </div>
        )}

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Unlocked PDF Preview"
        mediaType="pdf"
        previewUrl={unlockedUrl}
        filename={customFilename}
        extension="pdf"
        onFilenameChange={setCustomFilename}
        onDownload={() => {
          if (!unlockedUrl) return;
          const a = document.createElement('a');
          a.href = unlockedUrl;
          a.download = `${(customFilename || 'unlocked-document').trim()}.pdf`;
          a.click();
          setPreviewOpen(false);
        }}
        details={`${unlockedPages} page${unlockedPages === 1 ? '' : 's'} unlocked`}
      />

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser-side decryption • Passwords and PDFs are never sent anywhere.</span>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="bottom-content" className="mt-8" />
    </div>
  );
}
