'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import {
  Link2,
  Upload,
  Download,
  Copy,
  Check,
  QrCode,
  Code2,
  FileCode,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

const FAQS = [
  {
    q: 'Why can’t raw JPG/PNG files redirect by themselves on WhatsApp or Instagram?',
    a: 'JPG and PNG are static bitmap formats—every social app opens them inside its own viewer and strips custom metadata. Stamping a QR + short-link banner lets anyone tap/scan directly via iOS Photos or Google Lens, while Clickable SVG (<a href>) and Open Graph HTML cards make the photo clickable on the web and link previews.',
  },
  {
    q: 'Are my photos uploaded to a server?',
    a: 'No. Image compositing, QR code generation, and SVG/HTML export happen 100% locally inside your browser.',
  },
];

function buildSamplePhoto(): string {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 600;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 900, 600);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#4f46e5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 600);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px Inter, system-ui, sans-serif';
  ctx.fillText('Featured Product Launch', 64, 240);
  ctx.fillStyle = '#c7d2fe';
  ctx.font = '600 24px Inter, system-ui, sans-serif';
  ctx.fillText('Scan or tap the embedded link below to visit', 64, 295);
  return c.toDataURL('image/png');
}

export default function ClickablePhotoLinkMakerPage() {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [targetUrl, setTargetUrl] = useState<string>('https://localkit.online');
  const [ctaLabel, setCtaLabel] = useState<string>('Tap / Scan to Open Link');
  const [cardTitle, setCardTitle] = useState<string>('Check Out Our New Launch');
  const [badgePos, setBadgePos] = useState<'bottom-bar' | 'bottom-right' | 'bottom-left'>('bottom-bar');
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setImageSrc(buildSamplePhoto());
  }, []);

  const drawComposite = useCallback(async () => {
    const img = loadedImgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;

    const w = img.naturalWidth || img.width || 900;
    const h = img.naturalHeight || img.height || 600;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const safeUrl = targetUrl.trim() || 'https://localkit.online';
    const qrSize = Math.max(84, Math.round(Math.min(w, h) * 0.16));
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, safeUrl, {
      width: qrSize,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    const pad = Math.max(14, Math.round(w * 0.025));

    if (badgePos === 'bottom-bar') {
      const barH = qrSize + pad * 1.4;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(0, h - barH, w, barH);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(w - qrSize - pad, h - barH + (barH - qrSize) / 2, qrSize, qrSize, 10);
      ctx.fill();
      ctx.drawImage(qrCanvas, w - qrSize - pad, h - barH + (barH - qrSize) / 2, qrSize, qrSize);

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(16, Math.round(w * 0.026))}px Inter, system-ui, sans-serif`;
      ctx.fillText(ctaLabel.trim() || 'Scan to Open Link', pad, h - barH / 2 - 4);

      ctx.fillStyle = '#93c5fd';
      ctx.font = `600 ${Math.max(12, Math.round(w * 0.018))}px Inter, system-ui, sans-serif`;
      ctx.fillText(safeUrl.replace(/^https?:\/\//, '').slice(0, 52), pad, h - barH / 2 + Math.max(18, Math.round(w * 0.024)));
    } else {
      const boxW = Math.min(w - pad * 2, qrSize + Math.max(170, Math.round(w * 0.28)));
      const boxH = qrSize + 20;
      const bx = badgePos === 'bottom-right' ? w - boxW - pad : pad;
      const by = h - boxH - pad;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 16);
      ctx.fill();

      ctx.drawImage(qrCanvas, bx + 10, by + 10, qrSize, qrSize);

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(12, Math.round(w * 0.018))}px Inter, system-ui, sans-serif`;
      ctx.fillText((ctaLabel.trim() || 'Scan Link').slice(0, 24), bx + qrSize + 20, by + boxH / 2 - 4);

      ctx.fillStyle = '#93c5fd';
      ctx.font = `600 ${Math.max(10, Math.round(w * 0.014))}px Inter, system-ui, sans-serif`;
      ctx.fillText(safeUrl.replace(/^https?:\/\//, '').slice(0, 28), bx + qrSize + 20, by + boxH / 2 + 16);
    }
  }, [targetUrl, ctaLabel, badgePos]);

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      loadedImgRef.current = img;
      drawComposite();
    };
    img.src = imageSrc;
  }, [imageSrc, drawComposite]);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageSrc(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'photo-with-qr-link.png';
    a.click();
  };

  const copyCompositePng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopiedImg(true);
          setTimeout(() => setCopiedImg(false), 2000);
        }
      } catch {
        // ignore clipboard blocks
      }
    }, 'image/png');
  };

  const downloadClickableSvg = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pngDataUrl = canvas.toDataURL('image/png');
    const safeUrl = (targetUrl.trim() || 'https://localkit.online').replace(/"/g, '&quot;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${canvas.width} ${canvas.height}" width="${canvas.width}" height="${canvas.height}">
  <a xlink:href="${safeUrl}" href="${safeUrl}" target="_blank">
    <image width="${canvas.width}" height="${canvas.height}" xlink:href="${pngDataUrl}" href="${pngDataUrl}" />
  </a>
</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clickable-photo-link.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const ogHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${cardTitle}</title>
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${cardTitle}" />
  <meta property="og:description" content="${ctaLabel} — ${targetUrl}" />
  <meta property="og:image" content="YOUR_HOSTED_IMAGE_URL.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta http-equiv="refresh" content="0; url=${targetUrl}" />
</head>
<body>
  <p>Redirecting to <a href="${targetUrl}">${targetUrl}</a>...</p>
</body>
</html>`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Clickable Photo Link & QR Overlay Maker" slug="clickable-photo-link-maker" />
      </div>

      <div className="mb-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-3">
          <Link2 className="w-3.5 h-3.5" />
          <span>Social Media • QR Overlay + Clickable SVG + OG Redirect Card</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Clickable Photo Link &amp; QR Overlay Maker
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Stamp a scannable QR + link pill onto any social photo, export a clickable SVG (&lt;a href&gt;), or generate an Open Graph social redirect card.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50 cursor-pointer text-xs font-bold text-slate-700">
            <Upload className="w-4 h-4 text-indigo-600" />
            <span>Upload Photo (JPG / PNG / WebP)</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </label>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Destination URL (Redirect Link)</label>
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Call-to-Action Text on Photo</label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">QR + Link Overlay Style</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['bottom-bar', 'Full Bar'],
                  ['bottom-right', 'Bottom Right'],
                  ['bottom-left', 'Bottom Left'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBadgePos(id)}
                  className={`py-2 px-2 rounded-xl border text-xs font-bold ${
                    badgePos === id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 space-y-2 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={downloadPng}
                className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
              <button
                type="button"
                onClick={copyCompositePng}
                className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                {copiedImg ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedImg ? 'Copied PNG!' : 'Copy Photo'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={downloadClickableSvg}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <FileCode className="w-4 h-4" />
              <span>Download Clickable SVG (&lt;a href&gt; Redirect)</span>
            </button>
          </div>

          {/* Open Graph Social Redirect HTML Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1">
                <Code2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Social Preview Card HTML (X / FB / WhatsApp)</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(ogHtml);
                  setCopiedHtml(true);
                  setTimeout(() => setCopiedHtml(false), 2000);
                }}
                className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
              >
                {copiedHtml ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedHtml ? 'Copied!' : 'Copy HTML'}</span>
              </button>
            </div>
            <input
              type="text"
              value={cardTitle}
              onChange={(e) => setCardTitle(e.target.value)}
              placeholder="Social Link Card Title"
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
            />
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Upload this tiny HTML file anywhere (Vercel, Netlify, GitHub Pages) to get a rich clickable social card that opens <strong>{targetUrl}</strong> on tap!
            </p>
          </div>
        </div>

        {/* Right Preview */}
        <div className="lg:col-span-7 bg-slate-100 rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-col items-center space-y-4">
          <div className="w-full flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-indigo-600" />
              Live Photo + Embedded QR Link Preview
            </span>
            <a
              href={targetUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
            >
              <span>Test Link</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <canvas ref={canvasRef} className="max-w-full max-h-[540px] rounded-xl shadow-md bg-white" />
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Note: JPG/PNG photos use the embedded QR code (scannable via iPhone Photos/Lens); Clickable SVG &amp; OG HTML redirect directly on tap.</span>
          </p>
        </div>
      </div>

      <ToolFaqSection faqs={FAQS} />
      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
