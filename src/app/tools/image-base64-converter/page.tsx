'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FileImage,
  Upload,
  Copy,
  Check,
  Download,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { FilenameInput } from '@/components/OutputPreviewModal';
import { formatFileBytes } from '@/lib/imageCompression';

type Mode = 'encode' | 'decode';

const FAQS = [
  {
    q: 'Are my logos or private screenshots uploaded to convert to Base64?',
    a: 'Never. Conversion happens locally in your browser using FileReader.',
  },
  {
    q: 'Can I copy ready-to-use CSS background-image code?',
    a: 'Yes. One click copies the complete background-image: url("..."); rule.',
  },
];

function detectImageMimeFromBase64(b64: string, explicitMime?: string): { mime: string; ext: string } {
  if (explicitMime) {
    if (explicitMime.includes('png')) return { mime: 'image/png', ext: 'png' };
    if (explicitMime.includes('jpeg') || explicitMime.includes('jpg')) return { mime: 'image/jpeg', ext: 'jpg' };
    if (explicitMime.includes('webp')) return { mime: 'image/webp', ext: 'webp' };
    if (explicitMime.includes('gif')) return { mime: 'image/gif', ext: 'gif' };
    if (explicitMime.includes('svg')) return { mime: 'image/svg+xml', ext: 'svg' };
  }
  if (b64.startsWith('iVBORw0')) return { mime: 'image/png', ext: 'png' };
  if (b64.startsWith('/9j/')) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b64.startsWith('R0lGOD')) return { mime: 'image/gif', ext: 'gif' };
  if (b64.startsWith('UklGR')) return { mime: 'image/webp', ext: 'webp' };
  if (b64.startsWith('PHN2Zy') || b64.startsWith('PD94bW')) return { mime: 'image/svg+xml', ext: 'svg' };
  return { mime: 'image/png', ext: 'png' };
}

export default function ImageBase64ConverterPage() {
  const [mode, setMode] = useState<Mode>('encode');
  const [imgName, setImgName] = useState<string>('');
  const [imgMime, setImgMime] = useState<string>('image/png');
  const [imgBytes, setImgBytes] = useState<number>(0);
  const [dataUri, setDataUri] = useState<string>('');
  const [svgUtf8Uri, setSvgUtf8Uri] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const [decodeInput, setDecodeInput] = useState<string>('');
  const [decodeError, setDecodeError] = useState<string>('');
  const [decodedUrl, setDecodedUrl] = useState<string | null>(null);
  const [decodedExt, setDecodedExt] = useState<string>('png');
  const [decodedMime, setDecodedMime] = useState<string>('image/png');
  const [customFilename, setCustomFilename] = useState<string>('decoded-image');

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (decodedUrl) URL.revokeObjectURL(decodedUrl);
    };
  }, [decodedUrl]);

  const handleFile = async (f?: File) => {
    if (!f) return;
    setImgName(f.name);
    setImgBytes(f.size);
    const mime = f.type || (f.name.endsWith('.svg') ? 'image/svg+xml' : 'image/png');
    setImgMime(mime);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataUri(reader.result);
      }
    };
    reader.readAsDataURL(f);

    if (mime === 'image/svg+xml' || f.name.toLowerCase().endsWith('.svg')) {
      const svgText = await f.text();
      const encoded = encodeURIComponent(svgText.replace(/\s+/g, ' ').trim())
        .replace(/'/g, '%27')
        .replace(/"/g, '%22');
      setSvgUtf8Uri(`data:image/svg+xml;utf8,${encoded}`);
    } else {
      setSvgUtf8Uri('');
    }
  };

  const handleDecode = () => {
    setDecodeError('');
    const raw = decodeInput.trim();
    if (!raw) {
      setDecodeError('Please paste an image Base64 string or Data URI.');
      return;
    }

    try {
      let explicitMime: string | undefined;
      let cleanB64 = raw;
      const m = raw.match(/^data:([^;]+);base64,/i);
      if (m) {
        explicitMime = m[1];
        cleanB64 = raw.slice(m[0].length);
      }
      cleanB64 = cleanB64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      const pad = cleanB64.length % 4;
      if (pad > 0) cleanB64 += '='.repeat(4 - pad);

      const bin = atob(cleanB64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);

      const detected = detectImageMimeFromBase64(cleanB64, explicitMime);
      const blob = new Blob([arr.buffer], { type: detected.mime });
      if (decodedUrl) URL.revokeObjectURL(decodedUrl);
      setDecodedUrl(URL.createObjectURL(blob));
      setDecodedExt(detected.ext);
      setDecodedMime(detected.mime);
    } catch (_) {
      setDecodeError('Invalid Base64 image string. Please verify no characters are missing.');
    }
  };

  const copyVal = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1600);
    } catch (_) {}
  };

  const handleDownloadDecoded = () => {
    if (!decodedUrl) return;
    const a = document.createElement('a');
    a.href = decodedUrl;
    a.download = `${(customFilename || 'decoded-image').trim()}.${decodedExt}`;
    a.click();
  };

  const rawB64 = dataUri.includes('base64,') ? dataUri.split('base64,')[1] : '';
  const htmlTag = dataUri ? `<img src="${dataUri}" alt="${imgName || 'image'}" />` : '';
  const cssRule = dataUri ? `background-image: url("${svgUtf8Uri || dataUri}");` : '';

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="Image & SVG to Base64 Converter" slug="image-base64-converter" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <FileImage className="w-3.5 h-3.5" />
          <span>PNG • JPG • WebP • SVG → Base64, &lt;img&gt; &amp; CSS Data URI</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Image &amp; SVG ↔ Base64 Converter
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Convert photos and SVGs into copy-ready HTML &lt;img&gt; and CSS Data URIs, or decode Base64 strings back into PNG/JPG/WebP/SVG files locally.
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
            Image / SVG → Base64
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
            Base64 → Image
          </button>
        </div>

        {mode === 'encode' ? (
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
                accept="image/*,.svg"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {imgName ? `${imgName} (${formatFileBytes(imgBytes)} • ${imgMime})` : 'Drop PNG, JPG, WebP, or SVG here'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Instant local Data URI &amp; CSS generator</p>
            </div>

            {dataUri && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <img
                    src={dataUri}
                    alt={imgName}
                    className="w-24 h-24 object-contain rounded-xl bg-white border border-slate-200 p-1 shrink-0"
                  />
                  <div className="flex-1 space-y-2 w-full">
                    <p className="text-xs font-bold text-slate-700">
                      Base64 Data URI: {dataUri.length.toLocaleString()} chars
                      {svgUtf8Uri ? ` • URL-Encoded SVG: ${svgUtf8Uri.length.toLocaleString()} chars` : ''}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => copyVal(dataUri, 'uri')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                      >
                        {copiedKey === 'uri' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'uri' ? 'Copied URI' : 'Copy Data URI'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyVal(rawB64, 'raw')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                      >
                        {copiedKey === 'raw' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'raw' ? 'Copied Raw' : 'Copy Raw Base64'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyVal(htmlTag, 'html')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                      >
                        {copiedKey === 'html' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'html' ? 'Copied <img>' : 'Copy <img> Tag'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyVal(cssRule, 'css')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                      >
                        {copiedKey === 'css' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'css' ? 'Copied CSS' : 'Copy CSS Rule'}</span>
                      </button>
                    </div>
                  </div>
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
              value={decodeInput}
              onChange={(e) => setDecodeInput(e.target.value)}
              placeholder="Paste iVBORw0KGgo... or data:image/png;base64,..."
              className="w-full p-3 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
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
              Decode Base64 to Image
            </button>

            {decodedUrl && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row items-center gap-4">
                <img
                  src={decodedUrl}
                  alt="Decoded preview"
                  className="w-28 h-28 object-contain rounded-xl bg-white border border-slate-200 p-1 shrink-0"
                />
                <div className="flex-1 w-full space-y-3">
                  <p className="text-xs font-bold text-emerald-800">
                    Detected Format: {decodedMime} (.{decodedExt})
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <FilenameInput
                        value={customFilename}
                        onChange={setCustomFilename}
                        extension={decodedExt}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadDecoded}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .{decodedExt}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>100% browser FileReader encoding • Zero uploads</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />
    </div>
  );
}
