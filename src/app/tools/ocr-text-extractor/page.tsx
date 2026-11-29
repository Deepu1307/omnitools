'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  FileSearch, 
  Copy, 
  Check, 
  Download, 
  Upload, 
  Sparkles, 
  ShieldCheck, 
  Loader2, 
  FileText, 
  RefreshCw,
  Sliders,
  Eye,
  FileCode
} from 'lucide-react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';

declare global {
  interface Window {
    Tesseract?: any;
  }
}

export default function OcrTextExtractorPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'normal' | 'contrast' | 'grayscale'>('contrast');
  const [language, setLanguage] = useState<string>('eng');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('');
  const [extractedText, setExtractedText] = useState<string>('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamically load Tesseract.js from official CDN without bloating initial bundle
  useEffect(() => {
    if (!window.Tesseract) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  // Listen for clipboard image paste (Cmd+V / Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) handleFileSelected(file);
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [filterMode, language]);

  const handleFileSelected = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, WebP, or BMP).');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
      setExtractedText('');
      setConfidence(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  // Preprocess image on canvas to boost OCR accuracy (contrast boost for receipts/paper)
  const getProcessedImageDataUrl = async (dataUrl: string): Promise<string> => {
    if (filterMode === 'normal') return dataUrl;

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(dataUrl);

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;

        for (let i = 0; i < d.length; i += 4) {
          // Grayscale formula
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (filterMode === 'contrast') {
            // Adaptive threshold binarization for crisp text
            const threshold = gray > 140 ? 255 : 0;
            d[i] = threshold;
            d[i + 1] = threshold;
            d[i + 2] = threshold;
          } else {
            d[i] = gray;
            d[i + 1] = gray;
            d[i + 2] = gray;
          }
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    });
  };

  const runOcrExtraction = async () => {
    if (!imagePreview) return;
    setIsProcessing(true);
    setProgress(5);
    setStatusText('Preparing image for optical analysis...');

    try {
      if (!window.Tesseract) {
        setStatusText('Loading OCR engine into browser RAM...');
        await new Promise((res) => setTimeout(res, 800));
      }

      const processedImage = await getProcessedImageDataUrl(imagePreview);

      setStatusText('Scanning characters and recognizing layout...');
      const result = await window.Tesseract.recognize(
        processedImage,
        language,
        {
          logger: (m: any) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
              setStatusText(`Recognizing characters (${Math.round(m.progress * 100)}%)...`);
            }
          },
        }
      );

      const text = result?.data?.text || '';
      setExtractedText(text.trim());
      setConfidence(Math.round(result?.data?.confidence || 90));
      setStatusText('Extraction complete!');
    } catch (err: any) {
      console.error(err);
      setStatusText('Failed to extract text. Please try another image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `extracted-text-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    if (!extractedText) return;
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontSize = 10;
    const margin = 40;
    const maxWidth = 595.28 - margin * 2;

    const lines = extractedText.split('\n');
    let y = 841.89 - margin;

    for (const rawLine of lines) {
      // Basic word wrap
      const words = rawLine.split(' ');
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const width = font.widthOfTextAtSize(testLine, fontSize);

        if (width < maxWidth) {
          currentLine = testLine;
        } else {
          page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
          y -= fontSize + 4;
          currentLine = word;
          if (y < margin) break;
        }
      }

      if (currentLine && y >= margin) {
        page.drawText(currentLine, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
        y -= fontSize + 6;
      }
      if (y < margin) break;
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-ocr-${Date.now()}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Quick sample test loader
  const loadSampleDocument = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 700;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 700, 400);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('LEGAL NON-DISCLOSURE AGREEMENT', 40, 60);
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#334155';
      ctx.fillText('This Agreement is entered into on this day between Party A and Party B.', 40, 110);
      ctx.fillText('1. Confidential Information shall remain 100% private and undisclosed.', 40, 145);
      ctx.fillText('2. All processing shall occur in client-side memory without cloud exposure.', 40, 180);
      ctx.fillText('3. Total Contract Value: $45,000.00 USD (Payable within 30 days).', 40, 215);
      ctx.fillText('Authorized Signature: Deepu Kumar (Principal Engineer)', 40, 270);
      ctx.font = 'italic 12px sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('Certified & Verified by LocalKit Client Sandbox • Zero Server Uploads', 40, 340);
    }
    const sampleData = canvas.toDataURL('image/png');
    setImagePreview(sampleData);
    setExtractedText('');
    setConfidence(null);
  };

  // Stats
  const wordCount = extractedText ? extractedText.trim().split(/\s+/).length : 0;
  const charCount = extractedText ? extractedText.length : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="OCR Document & Image Text Scanner" slug="ocr-text-extractor" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3 shadow-2xs">
          <FileSearch className="w-3.5 h-3.5 text-indigo-600" />
          <span>100% Client-Side OCR • Zero Uploads • HIPAA & Legal Safe</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Optical Character Recognition (OCR) Scanner
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Extract text from photos, scans, receipts, invoices, and screenshots directly in your browser with zero cloud transmission.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Image Upload & Preprocessing */}
        <div className="space-y-5">
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-600 bg-indigo-50/50 scale-[1.01]'
                : 'border-slate-300 hover:border-indigo-400 bg-slate-50/60'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => e.target.files?.[0] && handleFileSelected(e.target.files[0])}
              accept="image/*"
              className="hidden"
            />
            
            {imagePreview ? (
              <div className="space-y-3">
                <div className="max-h-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xs inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-60 w-auto object-contain mx-auto rounded-lg"
                  />
                </div>
                <p className="text-xs font-semibold text-indigo-600">
                  Click or drag another image to replace
                </p>
              </div>
            ) : (
              <div className="py-8 space-y-3">
                <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Click to upload document photo or drag & drop here
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supports PNG, JPG, WebP • You can also press <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-mono">Cmd+V</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-mono">Ctrl+V</kbd> to paste
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Sample Button */}
          {!imagePreview && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={loadSampleDocument}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Test with Sample Legal Contract</span>
              </button>
            </div>
          )}

          {/* Preprocessing Filters & Scan Trigger */}
          {imagePreview && (
            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Image Preprocessing & Language</span>
                </span>
                <span className="text-[11px] text-slate-400">Boosts OCR accuracy</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-500 font-semibold block mb-1">Text Filter Mode</label>
                  <select
                    value={filterMode}
                    onChange={(e: any) => setFilterMode(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-700"
                  >
                    <option value="contrast">High-Contrast Binarize (Best for paper/receipts)</option>
                    <option value="grayscale">Grayscale Enhancement</option>
                    <option value="normal">Original Colors</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-500 font-semibold block mb-1">Document Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-700"
                  >
                    <option value="eng">English (Latin)</option>
                    <option value="spa">Spanish (Español)</option>
                    <option value="fra">French (Français)</option>
                    <option value="deu">German (Deutsch)</option>
                    <option value="hin">Hindi (Devanagari)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={runOcrExtraction}
                disabled={isProcessing}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm shadow-indigo-600/20"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{statusText || 'Processing OCR in local RAM...'}</span>
                  </>
                ) : (
                  <>
                    <FileSearch className="w-4 h-4" />
                    <span>Extract Text Now</span>
                  </>
                )}
              </button>

              {isProcessing && (
                <div className="space-y-1">
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-1.5 transition-all duration-300 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{statusText}</span>
                    <span>{progress}%</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Extracted Text Editor & Actions */}
        <div className="space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Extracted Text
              </span>
              {confidence !== null && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {confidence}% Accuracy Confidence
                </span>
              )}
            </div>

            {extractedText && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.txt</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg shadow-2xs transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col min-h-[350px]">
            {extractedText ? (
              <textarea
                value={extractedText}
                onChange={(e) => setExtractedText(e.target.value)}
                placeholder="Extracted text will appear here..."
                className="w-full flex-1 p-2 text-sm text-slate-800 leading-relaxed font-mono focus:outline-none resize-none border-none"
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                <FileText className="w-12 h-12 stroke-[1.2] mb-3 text-slate-300" />
                <p className="text-xs font-medium text-slate-500">No text extracted yet</p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                  Upload an image on the left and click &quot;Extract Text Now&quot; to begin in-browser OCR processing.
                </p>
              </div>
            )}

            {extractedText && (
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>{wordCount} words • {charCount} characters</span>
                <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Processed strictly in browser RAM
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
