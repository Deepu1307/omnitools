'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Lock,
  Upload,
  Download,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { protectPdfWithPassword } from '@/lib/pdfEncrypt';

const FAQS = [
  {
    q: 'Which PDF viewers support this password protection?',
    a: 'All standard viewers including Adobe Acrobat Reader, Google Chrome, Microsoft Edge, Safari, and macOS Preview automatically prompt for your password upon opening.',
  },
  {
    q: 'Can I recover a forgotten password later?',
    a: 'No—because encryption runs offline with zero copies stored anywhere, make sure you save your password in a trusted password manager.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function ProtectPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [customFilename, setCustomFilename] = useState('protected-document');
  const [previewOpen, setPreviewOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const handleSelectFile = (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a valid PDF file.');
      return;
    }
    setError('');
    setFile(f);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    setCustomFilename(`protected-${f.name.replace(/\.pdf$/i, '') || 'document'}`);
  };

  const handleProtect = async () => {
    if (!file) return;
    setError('');
    if (!userPassword.trim()) {
      setError('Please enter an opening password to lock the PDF.');
      return;
    }
    if (userPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter carefully.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await protectPdfWithPassword(file, {
        userPassword,
        ownerPassword: ownerPassword || undefined,
        permissions: {
          allowPrinting,
          allowCopying,
          allowModifying,
        },
      });
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(res.blob));
      setOutputBytes(res.blob.size);
      setPageCount(res.pageCount);
    } catch (err) {
      setError(
        err instanceof Error && err.message.toLowerCase().includes('encrypt')
          ? 'This PDF is already encrypted. Unlock it first with Unlock PDF before applying a new password.'
          : 'Failed to encrypt this PDF. Please try another document.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `${(customFilename || 'protected-document').trim()}.pdf`;
    a.click();
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Protect PDF with Password" slug="protect-pdf" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-3">
          <Lock className="w-3.5 h-3.5" />
          <span>128-Bit RC4 PDF Encryption • Zero Server Uploads</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Protect PDF with Password
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Lock contracts, tax returns, payslips, and ID documents with an opening password and permission controls right in your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleSelectFile(e.dataTransfer.files?.[0]);
          }}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleSelectFile(e.target.files?.[0])}
          />
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {file ? `${file.name} (${formatBytes(file.size)})` : 'Drop your PDF file here, or click to upload'}
          </p>
          <p className="text-xs text-slate-500 mt-1">Never uploaded to the cloud • Standard Adobe/Chrome compatible</p>
        </div>

        {/* Passwords */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Opening Password (Required)
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                placeholder="Enter strong opening password"
                className="w-full px-3 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Confirm Password
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Separate Owner Permissions Password (Optional)
          </label>
          <input
            type={showPass ? 'text' : 'password'}
            value={ownerPassword}
            onChange={(e) => setOwnerPassword(e.target.value)}
            placeholder="Leave empty to use the same password for owner restrictions"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Permission Checkboxes */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <p className="text-xs font-bold text-slate-800 mb-2.5">Viewer Permissions After Unlock</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPrinting}
                onChange={(e) => setAllowPrinting(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span>Allow Printing</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCopying}
                onChange={(e) => setAllowCopying(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span>Allow Text Copying</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowModifying}
                onChange={(e) => setAllowModifying(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span>Allow Editing / Annotations</span>
            </label>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Encrypted in memory—never touches any network</span>
          </div>
          <button
            type="button"
            onClick={handleProtect}
            disabled={!file || isProcessing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Encrypting PDF...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Encrypt &amp; Lock PDF</span>
              </>
            )}
          </button>
        </div>

        {outputUrl && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                PDF Password Locked ({pageCount} pages • {formatBytes(outputBytes)})
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <FilenameInput
                  value={customFilename}
                  onChange={setCustomFilename}
                  extension="pdf"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Test Open</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Locked PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Password-Protected PDF Check"
        mediaType="pdf"
        previewUrl={outputUrl}
        filename={customFilename}
        extension="pdf"
        details={`${formatBytes(outputBytes)} • ${pageCount} pages • Password protected`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownload}
      />
    </div>
  );
}
