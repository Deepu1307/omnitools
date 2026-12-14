'use client';

import React, { useState, useMemo } from 'react';
import {
  Sigma,
  Download,
  Eye,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import { renderLatexToSvg } from '@/lib/texToSvg';

const FORMULA_PRESETS = [
  { label: 'Quadratic Formula', tex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Mass-Energy (Physics)', tex: 'E = \\frac{mc^2}{\\sqrt{1 - v^2/c^2}}' },
  { label: 'Gaussian Integral', tex: '\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}' },
  { label: 'Compound Interest', tex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt}' },
  { label: '2×2 Matrix', tex: 'M = \\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Fourier Sum', tex: 'f(x) = \\sum_{n=1}^{\\infty} a_n \\cos(nx)' },
];

const QUICK_SYMBOLS = [
  { label: 'Fraction', insert: '\\frac{a}{b}' },
  { label: 'Sqrt', insert: '\\sqrt{x}' },
  { label: 'Sum Σ', insert: '\\sum_{i=1}^{n}' },
  { label: 'Integral ∫', insert: '\\int_{a}^{b}' },
  { label: 'Matrix', insert: '\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}' },
  { label: '±', insert: ' \\pm ' },
  { label: 'α β θ π', insert: '\\alpha + \\beta + \\theta = \\pi' },
  { label: '→ ∞', insert: ' \\to \\infty ' },
];

const FAQS = [
  {
    q: 'Are external math servers or APIs called when rendering?',
    a: 'No. LocalKit.online parses and renders TeX math straight to SVG inside your browser using zero external servers or fonts.',
  },
  {
    q: 'Can I copy the raw SVG markup as well?',
    a: 'Yes. Click Copy SVG to paste vector equation code directly into HTML, Markdown, Figma, or React.',
  },
];

export default function LatexToImagePage() {
  const [tex, setTex] = useState<string>('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');
  const [fontSize, setFontSize] = useState<number>(44);
  const [textColor, setTextColor] = useState<string>('#0f172a');
  const [bgMode, setBgMode] = useState<'transparent' | '#ffffff' | '#0f172a'>('transparent');
  const [scaleMult, setScaleMult] = useState<number>(3);
  const [customFilename, setCustomFilename] = useState<string>('latex-equation');
  const [copiedSvg, setCopiedSvg] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const effectiveTextColor =
    bgMode === '#0f172a' && textColor === '#0f172a' ? '#ffffff' : textColor;

  const rendered = useMemo(
    () =>
      renderLatexToSvg({
        tex,
        fontSize,
        color: effectiveTextColor,
        background: bgMode,
        padding: 24,
      }),
    [tex, fontSize, effectiveTextColor, bgMode]
  );

  const buildPngBlob = (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const svgBlob = new Blob([rendered.svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(rendered.width * scaleMult));
        canvas.height = Math.max(1, Math.round(rendered.height * scaleMult));
        const ctx = canvas.getContext('2d')!;
        if (bgMode !== 'transparent') {
          ctx.fillStyle = bgMode;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('PNG export failed'))),
          'image/png'
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('SVG rasterize failed'));
      };
      img.src = url;
    });
  };

  const handleDownloadPng = async () => {
    const blob = await buildPngBlob();
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${(customFilename || 'latex-equation').trim()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([rendered.svg], { type: 'image/svg+xml;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${(customFilename || 'latex-equation').trim()}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  const handlePreviewPng = async () => {
    const blob = await buildPngBlob();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
    setPreviewOpen(true);
  };

  const handleCopySvg = async () => {
    try {
      await navigator.clipboard.writeText(rendered.svg);
      setCopiedSvg(true);
      setTimeout(() => setCopiedSvg(false), 1800);
    } catch (_) {}
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <BackToToolsLink />
        <ShareToolButton toolName="LaTeX Equation to PNG & SVG" slug="latex-to-image" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-3">
          <Sigma className="w-3.5 h-3.5" />
          <span>Instant Vector SVG • High-DPI Transparent PNG • Offline</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          LaTeX Math Equation to PNG &amp; SVG
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Write fractions, square roots, integrals, summations, and matrices and export transparent retina PNGs or crisp SVG vectors in one click.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
        {/* Formula Presets */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">Example Formula Presets</label>
          <div className="flex flex-wrap gap-2">
            {FORMULA_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setTex(p.tex)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Symbol Inserts */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <span className="text-[11px] font-bold text-slate-500 px-1.5">Insert:</span>
          {QUICK_SYMBOLS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setTex((prev) => `${prev}${prev ? ' ' : ''}${s.insert}`)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700"
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">LaTeX Expression</label>
          <textarea
            rows={3}
            value={tex}
            onChange={(e) => setTex(e.target.value)}
            placeholder="Type LaTeX like \frac{a}{b} + \sqrt{c^2}"
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Live Equation Render Box */}
        <div className="rounded-2xl border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#ffffff_0%_50%)] [background-size:18px_18px] p-6 flex items-center justify-center min-h-[150px] overflow-x-auto">
          <div
            className="max-w-full"
            dangerouslySetInnerHTML={{ __html: rendered.svg }}
          />
        </div>

        {/* Styling Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200">
          <div>
            <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
              <span>Font Size</span>
              <span>{fontSize}px</span>
            </div>
            <input
              type="range"
              min={22}
              max={76}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Ink Color</label>
            <div className="flex items-center gap-2">
              {['#0f172a', '#1d4ed8', '#b91c1c', '#ffffff'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTextColor(c)}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                  className={`w-6 h-6 rounded-full border ${
                    textColor === c ? 'ring-2 ring-indigo-600 ring-offset-1' : 'border-slate-300'
                  }`}
                />
              ))}
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                aria-label="Custom ink color"
                className="w-8 h-6 rounded border border-slate-300 cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Background</label>
            <select
              value={bgMode}
              onChange={(e) => setBgMode(e.target.value as 'transparent' | '#ffffff' | '#0f172a')}
              aria-label="Equation background"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value="transparent">Transparent</option>
              <option value="#ffffff">Solid White</option>
              <option value="#0f172a">Dark Slate</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">PNG Scale (DPI)</label>
            <select
              value={scaleMult}
              onChange={(e) => setScaleMult(Number(e.target.value))}
              aria-label="PNG resolution multiplier"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
            >
              <option value={1}>1× ({rendered.width}×{rendered.height}px)</option>
              <option value={2}>2× Retina ({rendered.width * 2}×{rendered.height * 2}px)</option>
              <option value={3}>3× High Print ({rendered.width * 3}×{rendered.height * 3}px)</option>
              <option value={4}>4× Ultra ({rendered.width * 4}×{rendered.height * 4}px)</option>
            </select>
          </div>
        </div>

        {/* Export Row */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1">
          <div className="flex-1">
            <FilenameInput
              value={customFilename}
              onChange={setCustomFilename}
              extension="png"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              {copiedSvg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSvg ? 'Copied SVG' : 'Copy SVG'}</span>
            </button>
            <button
              type="button"
              onClick={handlePreviewPng}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save SVG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save PNG ({scaleMult}×)</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Pure client-side SVG/PNG engine • Zero watermarks</span>
        </div>
      </div>

      <div className="my-8">
        <AdBanner slot="in-tool" />
      </div>

      <ToolFaqSection faqs={FAQS} />

      <OutputPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Rendered Equation PNG Preview"
        mediaType="image"
        previewUrl={previewUrl}
        filename={customFilename}
        extension="png"
        transparentGrid={bgMode === 'transparent'}
        details={`${rendered.width * scaleMult}×${rendered.height * scaleMult}px`}
        onFilenameChange={setCustomFilename}
        onDownload={handleDownloadPng}
      />
    </div>
  );
}
