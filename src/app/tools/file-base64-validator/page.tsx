'use client';

import React, { useState, useRef, useMemo } from 'react';
import {
  Binary,
  Upload,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Download,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { formatFileBytes } from '@/lib/imageCompression';

type TabMode = 'file' | 'validator';

const FAQS = [
  {
    q: 'Is there a file size limit for File to Base64?',
    a: 'Processing runs locally in your browser memory—files up to ~20 MB encode smoothly without uploading anything.',
  },
  {
    q: 'Can I download a validated Base64 string back as a file?',
    a: 'Yes. Whenever the validator confirms valid Base64, click Download Decoded File.',
  },
];

export default function FileBase64ValidatorPage() {
  const [tab, setTab] = useState<TabMode>('file');
  const [fileName, setFileName] = useState<string>('');
  const [fileMime, setFileMime] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [dataUri, setDataUri] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const [valInput, setValInput] = useState<string>('SGVsbG8gTG9jYWxLaXQub25saW5lIQ==');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f?: File) => {
    if (!f) return;
    setFileName(f.name);
    setFileMime(f.type || 'application/octet-stream');
    setFileSize(f.size);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDataUri(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const validation = useMemo(() => {
    const raw = valInput.trim();
    if (!raw) {
      return { valid: false, status: 'Empty input', cleaned: '', decodedBytes: 0, textPreview: '' };
    }
    let body = raw;
    const prefixMatch = raw.match(/^data:([^;]+);base64,/i);
    if (prefixMatch) body = raw.slice(prefixMatch[0].length);

    const hadWhitespace = /\s/.test(body);
    const hadUrlSafe = /[-_]/.test(body);
    let cleaned = body.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    const missingPad = cleaned.length % 4 > 0 ? 4 - (cleaned.length % 4) : 0;
    if (missingPad > 0) cleaned += '='.repeat(missingPad);

    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
      return {
        valid: false,
        status: 'Invalid Base64 characters detected',
        cleaned,
        decodedBytes: 0,
        textPreview: '',
      };
    }

    try {
      const bin = atob(cleaned);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      let textPreview = '';
      try {
        textPreview = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, 2000));
      } catch {
        textPreview = '(Binary data — not UTF-8 text)';
      }
      const notes: string[] = [];
      if (prefixMatch) notes.push(`stripped ${prefixMatch[1]} header`);
      if (hadUrlSafe) notes.push('normalized URL-safe -_');
      if (hadWhitespace) notes.push('removed whitespace');
      if (missingPad > 0) notes.push(`repaired ${missingPad} = pad`);

      return {
        valid: true,
        status: notes.length ? `Valid (${notes.join(', ')})` : 'Valid Standard Base64',
        cleaned,
        decodedBytes: bytes.length,
        textPreview,
      };
    } catch {
      return {
        valid: false,
        status: 'Malformed Base64 length or padding',
        cleaned,
        decodedBytes: 0,
        textPreview: '',
      };
    }
  }, [valInput]);

  const copyText = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch (_) {}
  };

  const downloadValidated = () => {
    if (!validation.valid) return;
    const bin = atob(validation.cleaned);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes.buffer], { type: 'application/octet-stream' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = 'decoded-file.bin';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const rawB64 = dataUri.includes('base64,') ? dataUri.split('base64,')[1] : '';
  const isAudio = fileMime.startsWith('audio/');
  const audioSnippet = isAudio && dataUri ? `<audio controls src="${dataUri}"></audio>` : '';

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Audio / File to Base64 & Validator" slug="file-base64-validator" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Binary className="w-3.5 h-3.5" />
          <span>MP3 / Audio / Any File → Base64 • Base64 Validator &amp; Repair</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Audio / File to Base64 &amp; Validator
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Convert MP3, WAV, fonts, or any binary file to Base64 Data URIs, or validate and auto-repair Base64 strings offline.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('file')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'file'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Audio / Any File → Base64
          </button>
          <button
            type="button"
            onClick={() => setTab('validator')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold border ${
              tab === 'validator'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            Base64 Validator &amp; Repair
          </button>
        </div>

        {tab === 'file' ? (
          <div className="space-y-4">
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-6 text-center transition-colors"
            >
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {fileName ? `${fileName} (${formatFileBytes(fileSize)} • ${fileMime})` : 'Drop MP3, WAV, JSON, font, or any file'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">100% browser encoding</p>
            </div>

            {dataUri && (
              <div className="space-y-3">
                {isAudio && <audio src={dataUri} controls className="w-full" />}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(rawB64, 'raw')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    {copiedKey === 'raw' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'raw' ? 'Copied Raw' : 'Copy Raw Base64'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(dataUri, 'uri')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                  >
                    {copiedKey === 'uri' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'uri' ? 'Copied URI' : 'Copy Data URI'}</span>
                  </button>
                  {audioSnippet && (
                    <button
                      type="button"
                      onClick={() => copyText(audioSnippet, 'audio')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                    >
                      {copiedKey === 'audio' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'audio' ? 'Copied <audio>' : 'Copy <audio> Tag'}</span>
                    </button>
                  )}
                </div>
                <textarea
                  readOnly
                  rows={5}
                  value={dataUri.slice(0, 18000) + (dataUri.length > 18000 ? '\n... (truncated in preview; Copy buttons copy full string)' : '')}
                  className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 font-mono text-xs text-slate-700"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <textarea
              rows={5}
              value={valInput}
              onChange={(e) => setValInput(e.target.value)}
              placeholder="Paste Base64 string to validate, clean, and inspect..."
              className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <div
              className={`p-4 rounded-2xl border space-y-2 ${
                validation.valid
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50/70 border-rose-200 text-rose-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  {validation.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  )}
                  {validation.status}
                </span>
                {validation.valid && (
                  <span className="text-xs font-bold">{formatFileBytes(validation.decodedBytes)}</span>
                )}
              </div>

              {validation.valid && (
                <>
                  <p className="text-xs font-mono bg-white/80 p-2.5 rounded-xl border border-emerald-200/80 break-all">
                    {validation.textPreview}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setValInput(validation.cleaned)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800"
                    >
                      Apply Auto-Clean
                    </button>
                    <button
                      type="button"
                      onClick={downloadValidated}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Decoded File</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser processing • Zero uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />
    </div>
  );
}
