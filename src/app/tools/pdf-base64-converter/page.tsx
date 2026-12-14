'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FileCode2,
  Upload,
  Copy,
  Check,
  Download,
  Eye,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { formatFileBytes } from '@/lib/imageCompression';

type Mode = 'encode' | 'decode';

const FAQS = [
  {
    q: 'Why is the Base64 string ~33% larger than the original PDF?',
    a: 'Base64 represents every 3 binary bytes as 4 ASCII characters, which adds ~33% overhead in exchange for safe embedding inside JSON, HTML, and APIs.',
  },
  {
    q: 'Can I preview the decoded PDF before downloading?',
    a: 'Yes. Click Preview PDF to inspect the rendered document inside the modal, rename the file, and save.',
  },
];

function cleanBase64Input(raw: string): string {
  let s = raw.trim();
  const commaIdx = s.indexOf('base64,');
  if (commaIdx !== -1 && commaIdx < 80) {
    s = s.slice(commaIdx + 7);
  }
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const mod = s.length % 4;
  if (mod > 0) s += '='.repeat(4 - mod);
  return s;
}

export default function PdfBase64ConverterPage() {
  const [mode, setMode] = useState<Mode>('encode');
  const [pdfName, setPdfName] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<number>(0);
  const [rawBase64, setRawBase64] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const [decodeInput, setDecodeInput] = useState<string>('');
  const [decodeError, setDecodeError] = useState<string>('');
  const [decodedUrl, setDecodedUrl] = useState<string | null>(null);
  const [decodedBytes, setDecodedBytes] = useState<number>(0);
  const [customFilename, setCustomFilename] = useState<string>('decoded-document');
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (decodedUrl) URL.revokeObjectURL(decodedUrl);
    };
  }, [decodedUrl]);

  const handleEncodeFile = async (f?: File) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      return;
    }
    setPdfName(f.name);
    setPdfBytes(f.size);
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunk)));
    }
    setRawBase64(btoa(binary));
  };

  const handleDecode = () => {
    setDecodeError('');
    if (!decodeInput.trim()) {
      setDecodeError('Please paste a Base64 string to decode into PDF.');
      return;
    }
    try {
      const cleaned = cleanBase64Input(decodeInput);
      const binStr = atob(cleaned);
      const out = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) {
        out[i] = binStr.charCodeAt(i);
      }
      const blob = new Blob([out.buffer], { type: 'application/pdf' });
      if (decodedUrl) URL.revokeObjectURL(decodedUrl);
      setDecodedUrl(URL.createObjectURL(blob));
      setDecodedBytes(blob.size);
    } catch (_) {
      setDecodeError('Invalid Base64 string. Please verify no characters were truncated.');
    }
  };

  const copyVal = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch (_) {}
  };

  const handleDownloadPdf = () => {
    if (!decodedUrl) return;
    const a = document.createElement('a');
    a.href = decodedUrl;
    a.download = `${(customFilename || 'decoded-document').trim()}.pdf`;
    a.click();
  };

  const dataUri = rawBase64 ? `data:application/pdf;base64,${rawBase64}` : '';
  const iframeSnippet = dataUri ? `<iframe src="${dataUri}" width="100%" height="600"></iframe>` : '';

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="PDF to Base64 & Base64 to PDF Converter" slug="pdf-base64-converter" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Data URI • HTML &lt;iframe&gt; • Auto-Repair Base64 • Zero Uploads</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          PDF ↔ Base64 Converter
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Encode any PDF into Base64 / HTML iframe embeds, or decode Base64 strings back into a downloadable PDF preview inside your browser.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode('encode')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
              mode === 'encode'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            PDF → Base64
          </button>
          <button
            type="button"
            onClick={() => setMode('decode')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
              mode === 'decode'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Base64 → PDF
          </button>
        </div>

        {mode === 'encode' ? (
          <div className="space-y-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleEncodeFile(e.dataTransfer.files?.[0]);
              }}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleEncodeFile(e.target.files?.[0])}
              />
              <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {pdfName ? `${pdfName} (${formatFileBytes(pdfBytes)})` : 'Drop a PDF file here, or click to encode'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">100% client-side FileReader conversion</p>
            </div>

            {rawBase64 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    Encoded Length: {rawBase64.length.toLocaleString()} chars
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyVal(rawBase64, 'raw')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                    >
                      {copiedKey === 'raw' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'raw' ? 'Copied Raw' : 'Copy Raw Base64'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyVal(dataUri, 'uri')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      {copiedKey === 'uri' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'uri' ? 'Copied URI' : 'Copy Data URI'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyVal(iframeSnippet, 'iframe')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      {copiedKey === 'iframe' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'iframe' ? 'Copied <iframe>' : 'Copy <iframe>'}</span>
                    </button>
                  </div>
                </div>

                <textarea
                  readOnly
                  rows={6}
                  value={rawBase64.slice(0, 20000) + (rawBase64.length > 20000 ? '\n... (truncated in preview; Copy buttons copy full string)' : '')}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 font-mono text-xs text-slate-700"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Paste Base64 String or Data URI
              </label>
              <textarea
                rows={6}
                value={decodeInput}
                onChange={(e) => setDecodeInput(e.target.value)}
                placeholder="JVBERi0xLjQK... or data:application/pdf;base64,JVBERi0..."
                className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {decodeError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{decodeError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleDecode}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              Decode Base64 to PDF
            </button>

            {decodedUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <p className="text-xs font-bold text-emerald-800">
                  Decoded PDF Ready ({formatFileBytes(decodedBytes)})
                </p>
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <FilenameInput
                      value={customFilename}
                      onChange={setCustomFilename}
                      extension="pdf"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser encoding/decoding • Zero uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Decoded PDF Preview"
        mediaType="pdf"
        previewUrl={decodedUrl}
        filename={customFilename}
        extension="pdf"
        details={formatFileBytes(decodedBytes)}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownloadPdf}
      />
    </div>
  );
}
