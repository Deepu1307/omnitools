'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  CreditCard, 
  Upload, 
  Download, 
  Printer, 
  Sparkles, 
  ShieldCheck, 
  RotateCw, 
  Scissors, 
  Copy, 
  Check, 
  FileText, 
  Layers, 
  Lock, 
  Sliders, 
  AlertCircle,
  Eye,
  RefreshCw
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';

// Global declaration for dynamically loaded PDF.js
declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

type InputMode = 'single-doc' | 'two-photos';
type PrintLayout = 'side-by-side' | 'stacked' | 'double-set';

interface CropBox {
  x: number; // percentage (0 - 100)
  y: number;
  width: number;
  height: number;
}

export default function AadhaarIdCardPrinterPage() {
  const [inputMode, setInputMode] = useState<InputMode>('single-doc');
  const [printLayout, setPrintLayout] = useState<PrintLayout>('side-by-side');
  
  // Single document state (PDF or full page image)
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docCanvasUrl, setDocCanvasUrl] = useState<string | null>(null);
  const [isPdfLoading, setIsPdfLoading] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [isPasswordRequired, setIsPasswordRequired] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Crop boxes for single doc mode (in percentage of rendered document)
  // Standard UIDAI e-Aadhaar has cards at the bottom: Left (Front), Right (Back)
  const [frontCrop, setFrontCrop] = useState<CropBox>({ x: 5, y: 70, width: 44, height: 27 });
  const [backCrop, setBackCrop] = useState<CropBox>({ x: 51, y: 70, width: 44, height: 27 });
  const [activeCropSelect, setActiveCropSelect] = useState<'front' | 'back'>('front');

  // Two photos mode
  const [frontPhotoUrl, setFrontPhotoUrl] = useState<string | null>(null);
  const [backPhotoUrl, setBackPhotoUrl] = useState<string | null>(null);
  const [frontRotation, setFrontRotation] = useState<number>(0);
  const [backRotation, setBackRotation] = useState<number>(0);

  // Enhancement options
  const [enhanceContrast, setEnhanceContrast] = useState<boolean>(true);
  const [showCutMarks, setShowCutMarks] = useState<boolean>(true);
  const [roundedCorners, setRoundedCorners] = useState<boolean>(false);

  // Generated printable preview
  const [previewSheetUrl, setPreviewSheetUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const frontPhotoInputRef = useRef<HTMLInputElement>(null);
  const backPhotoInputRef = useRef<HTMLInputElement>(null);
  const printSheetCanvasRef = useRef<HTMLCanvasElement>(null);

  // Load PDF.js dynamically
  const ensurePdfJs = async (): Promise<any> => {
    if (typeof window !== 'undefined' && window.pdfjsLib) {
      return window.pdfjsLib;
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF.js failed to load'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load PDF.js from CDN'));
      document.head.appendChild(script);
    });
  };

  // Handle single doc upload (PDF or Image)
  const handleSingleDocUpload = async (file: File, password?: string) => {
    setDocFile(file);
    setPdfError(null);
    setIsPasswordRequired(false);

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      setIsPdfLoading(true);
      try {
        const pdfjs = await ensurePdfJs();
        const arrayBuffer = await file.arrayBuffer();
        
        let loadingTask;
        try {
          loadingTask = pdfjs.getDocument({
            data: arrayBuffer,
            password: password || undefined,
          });
          const pdfDoc = await loadingTask.promise;
          const page = await pdfDoc.getPage(1);
          
          // Render page to high-res canvas (scale 2.0 = ~150-200 DPI for editing)
          const viewport = page.getViewport({ scale: 2.2 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport }).promise;
            const dataUrl = canvas.toDataURL('image/png');
            setDocCanvasUrl(dataUrl);
            setPdfPassword(password || '');
          }
        } catch (err: any) {
          if (err.name === 'PasswordException' || err.code === 1) {
            setIsPasswordRequired(true);
            setPdfError('This PDF is password-protected. (For e-Aadhaar, enter First 4 Letters of Name in CAPITAL + Birth Year, e.g. AMIT1995)');
          } else {
            throw err;
          }
        }
      } catch (err: any) {
        console.error('PDF Render Error:', err);
        setPdfError('Failed to load PDF. Please make sure the file is valid and password is correct.');
      } finally {
        setIsPdfLoading(false);
      }
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setDocCanvasUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Preset crop alignments for standard e-Aadhaar
  const applyAadhaarPreset = () => {
    // Standard UIDAI e-Aadhaar: Card section is in bottom 28% of page
    // Front card is on left (approx 5% to 48%), Back card is on right (approx 52% to 95%)
    setFrontCrop({ x: 4.8, y: 70.8, width: 44.2, height: 27.2 });
    setBackCrop({ x: 51.0, y: 70.8, width: 44.2, height: 27.2 });
  };

  const applyTopBottomPreset = () => {
    setFrontCrop({ x: 10, y: 15, width: 80, height: 35 });
    setBackCrop({ x: 10, y: 55, width: 80, height: 35 });
  };

  // Helper to extract a cropped image region from source canvas
  const cropImageFromSource = (
    srcUrl: string, 
    crop: CropBox, 
    rotation = 0
  ): Promise<HTMLCanvasElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const sx = (crop.x / 100) * img.width;
        const sy = (crop.y / 100) * img.height;
        const sWidth = (crop.width / 100) * img.width;
        const sHeight = (crop.height / 100) * img.height;

        const outCanvas = document.createElement('canvas');
        outCanvas.width = sWidth;
        outCanvas.height = sHeight;
        const ctx = outCanvas.getContext('2d');
        if (!ctx) return reject('No context');

        // Draw cropped section
        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);

        // Apply rotation if needed
        if (rotation % 360 !== 0) {
          const rotCanvas = document.createElement('canvas');
          if (rotation === 90 || rotation === 270) {
            rotCanvas.width = sHeight;
            rotCanvas.height = sWidth;
          } else {
            rotCanvas.width = sWidth;
            rotCanvas.height = sHeight;
          }
          const rotCtx = rotCanvas.getContext('2d');
          if (rotCtx) {
            rotCtx.translate(rotCanvas.width / 2, rotCanvas.height / 2);
            rotCtx.rotate((rotation * Math.PI) / 180);
            rotCtx.drawImage(outCanvas, -sWidth / 2, -sHeight / 2);
            resolve(rotCanvas);
            return;
          }
        }

        resolve(outCanvas);
      };
      img.onerror = reject;
      img.src = srcUrl;
    });
  };

  // Render the final A4 sheet
  const generatePrintSheet = async () => {
    setIsGenerating(true);
    try {
      let frontCanvas: HTMLCanvasElement | null = null;
      let backCanvas: HTMLCanvasElement | null = null;

      if (inputMode === 'single-doc') {
        if (!docCanvasUrl) {
          setIsGenerating(false);
          return;
        }
        frontCanvas = await cropImageFromSource(docCanvasUrl, frontCrop);
        backCanvas = await cropImageFromSource(docCanvasUrl, backCrop);
      } else {
        if (!frontPhotoUrl && !backPhotoUrl) {
          setIsGenerating(false);
          return;
        }
        if (frontPhotoUrl) {
          frontCanvas = await cropImageFromSource(frontPhotoUrl, { x: 0, y: 0, width: 100, height: 100 }, frontRotation);
        }
        if (backPhotoUrl) {
          backCanvas = await cropImageFromSource(backPhotoUrl, { x: 0, y: 0, width: 100, height: 100 }, backRotation);
        }
      }

      // Standard A4 Canvas Dimensions at 300 DPI
      // 210mm x 297mm => 2480 x 3508 pixels
      const sheetWidth = 2480;
      const sheetHeight = 3508;
      const sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = sheetWidth;
      sheetCanvas.height = sheetHeight;
      const ctx = sheetCanvas.getContext('2d');
      if (!ctx) return;

      // Pure White Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sheetWidth, sheetHeight);

      // Card Dimensions in 300 DPI pixels:
      // Standard CR-80 ID card: 85.6mm x 54.0mm
      // 1 mm = 11.811 pixels at 300 DPI
      const cardWidth = Math.round(85.6 * 11.811);  // ~1011 pixels
      const cardHeight = Math.round(54.0 * 11.811); // ~638 pixels

      // Helper to draw a single card
      const drawCard = (cardCanvas: HTMLCanvasElement | null, x: number, y: number, label: string) => {
        if (!cardCanvas) return;

        ctx.save();
        if (roundedCorners) {
          const radius = 35; // ~3mm rounded corners
          ctx.beginPath();
          ctx.moveTo(x + radius, y);
          ctx.lineTo(x + cardWidth - radius, y);
          ctx.quadraticCurveTo(x + cardWidth, y, x + cardWidth, y + radius);
          ctx.lineTo(x + cardWidth, y + cardHeight - radius);
          ctx.quadraticCurveTo(x + cardWidth, y + cardHeight, x + cardWidth - radius, y + cardHeight);
          ctx.lineTo(x + radius, y + cardHeight);
          ctx.quadraticCurveTo(x, y + cardHeight, x, y + cardHeight - radius);
          ctx.lineTo(x, y + radius);
          ctx.quadraticCurveTo(x, y, x + radius, y);
          ctx.closePath();
          ctx.clip();
        }

        // Draw card image scaled to exact card dimensions
        ctx.drawImage(cardCanvas, x, y, cardWidth, cardHeight);
        ctx.restore();

        // Optional outer border and cut marks
        if (showCutMarks) {
          ctx.strokeStyle = '#94a3b8'; // Slate 400
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cardWidth, cardHeight);

          // Corner guide marks (for easy cutting with ruler/scissors)
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 3;
          const markLen = 25;
          // Top-left
          ctx.beginPath();
          ctx.moveTo(x - markLen, y); ctx.lineTo(x, y); ctx.lineTo(x, y - markLen);
          ctx.stroke();
          // Top-right
          ctx.beginPath();
          ctx.moveTo(x + cardWidth + markLen, y); ctx.lineTo(x + cardWidth, y); ctx.lineTo(x + cardWidth, y - markLen);
          ctx.stroke();
          // Bottom-left
          ctx.beginPath();
          ctx.moveTo(x - markLen, y + cardHeight); ctx.lineTo(x, y + cardHeight); ctx.lineTo(x, y + cardHeight + markLen);
          ctx.stroke();
          // Bottom-right
          ctx.beginPath();
          ctx.moveTo(x + cardWidth + markLen, y + cardHeight); ctx.lineTo(x + cardWidth, y + cardHeight); ctx.lineTo(x + cardWidth, y + cardHeight + markLen);
          ctx.stroke();
        }
      };

      // Layout Placement logic
      if (printLayout === 'side-by-side') {
        // Front and Back placed horizontally side by side for folding & lamination
        // Total width = cardWidth * 2
        const startX = Math.round((sheetWidth - (cardWidth * 2)) / 2);
        const startY = Math.round(sheetHeight * 0.18); // placed nicely in top 1/3

        drawCard(frontCanvas, startX, startY, 'FRONT');
        drawCard(backCanvas, startX + cardWidth, startY, 'BACK');

        // Central vertical fold line (dashed)
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(startX + cardWidth, startY - 20);
        ctx.lineTo(startX + cardWidth, startY + cardHeight + 20);
        ctx.stroke();
        ctx.restore();

        // Print header & instructions
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Aadhaar / ID Card Printable Format (Standard 85.6 × 54.0 mm)', sheetWidth / 2, startY - 70);
        ctx.font = '24px sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Cut along outer solid border • Fold along center dotted line • Laminate for wallet card', sheetWidth / 2, startY + cardHeight + 80);
      } else if (printLayout === 'stacked') {
        // Standard Xerox / Document submission format (Front on top, Back on bottom centered)
        const startX = Math.round((sheetWidth - cardWidth) / 2);
        const startY1 = Math.round(sheetHeight * 0.15);
        const gap = 80;
        const startY2 = startY1 + cardHeight + gap;

        drawCard(frontCanvas, startX, startY1, 'FRONT');
        drawCard(backCanvas, startX, startY2, 'BACK');

        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OFFICIAL IDENTITY DOCUMENT COPY', sheetWidth / 2, startY1 - 60);
      } else if (printLayout === 'double-set') {
        // Two complete sets on one sheet to save paper
        const startX = Math.round((sheetWidth - (cardWidth * 2)) / 2);
        const set1Y = Math.round(sheetHeight * 0.12);
        const set2Y = Math.round(sheetHeight * 0.52);

        // Set 1
        drawCard(frontCanvas, startX, set1Y, 'FRONT 1');
        drawCard(backCanvas, startX + cardWidth, set1Y, 'BACK 1');

        // Set 2
        drawCard(frontCanvas, startX, set2Y, 'FRONT 2');
        drawCard(backCanvas, startX + cardWidth, set2Y, 'BACK 2');

        // Divider line between sets
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.setLineDash([20, 15]);
        ctx.beginPath();
        ctx.moveTo(100, Math.round(sheetHeight * 0.45));
        ctx.lineTo(sheetWidth - 100, Math.round(sheetHeight * 0.45));
        ctx.stroke();
        ctx.restore();
      }

      // Footer note
      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Generated privately in-browser by LocalKit.online • Zero Cloud Storage • Exact 1:1 Scale', sheetWidth / 2, sheetHeight - 80);

      const previewDataUrl = sheetCanvas.toDataURL('image/png', 0.95);
      setPreviewSheetUrl(previewDataUrl);
    } catch (err) {
      console.error('Failed to generate print sheet:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Trigger print sheet update when relevant state changes
  useEffect(() => {
    if (docCanvasUrl || (frontPhotoUrl || backPhotoUrl)) {
      generatePrintSheet();
    }
  }, [docCanvasUrl, frontCrop, backCrop, frontPhotoUrl, backPhotoUrl, frontRotation, backRotation, printLayout, showCutMarks, roundedCorners]);

  // Export to High-Res Print-Ready PDF
  const handleExportPdf = async () => {
    if (!previewSheetUrl) return;

    try {
      const pngBytes = await fetch(previewSheetUrl).then((r) => r.arrayBuffer());
      const pdfDoc = await PDFDocument.create();
      
      // Exact A4 dimensions in PDF points (72 DPI)
      // 210mm = 595.28 pt, 297mm = 841.89 pt
      const page = pdfDoc.addPage([595.28, 841.89]);
      const embeddedImage = await pdfDoc.embedPng(pngBytes);
      
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: 595.28,
        height: 841.89,
      });

      pdfDoc.setTitle('Aadhaar / ID Card Printable Copy');
      pdfDoc.setProducer('LocalKit Privacy Engine');
      pdfDoc.setCreator('LocalKit.online');

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `localkit-id-card-print-${Date.now()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF document.');
    }
  };

  // Direct Browser Print
  const handleDirectPrint = () => {
    if (!previewSheetUrl) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to open the print dialog.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Aadhaar / ID Card - LocalKit</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              display: flex;
              justify-content: center;
              align-items: center;
            }
            img {
              width: 100vw;
              height: 100vh;
              object-fit: contain;
            }
          </style>
        </head>
        <body>
          <img src="${previewSheetUrl}" onload="window.print(); window.close();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Aadhaar & ID Card Print Maker" slug="aadhaar-id-card-printer" />
      </div>

      {/* Hero Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% In-Browser Privacy • Safe for UIDAI e-Aadhaar • Zero Server Uploads</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Aadhaar & ID Card Print Maker
        </h1>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          Upload your e-Aadhaar PDF or ID photos. Automatically crops and aligns Front & Back to exact physical wallet card scale (85.6 × 54 mm) on an A4 sheet for instant lamination or Xerox submission.
        </p>
      </div>

      {/* Input Mode Selector */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl max-w-md mb-8 border border-slate-200/80">
        <button
          onClick={() => setInputMode('single-doc')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            inputMode === 'single-doc'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          e-Aadhaar PDF / Full Scan
        </button>
        <button
          onClick={() => setInputMode('two-photos')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
            inputMode === 'two-photos'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Separate Front & Back Photos
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload & Card Adjustments */}
        <div className="lg:col-span-5 space-y-6">
          {inputMode === 'single-doc' ? (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-5">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                Upload e-Aadhaar PDF or Image
              </h2>

              <div
                onClick={() => singleFileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/60 hover:bg-indigo-50/20 transition-all group"
              >
                <input
                  type="file"
                  ref={singleFileInputRef}
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleSingleDocUpload(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                  <CreditCard className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  {docFile ? docFile.name : 'Click or Drag & Drop e-Aadhaar PDF or Image'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Supports UIDAI PDF, JPEG, PNG • Password Protected PDFs handled
                </p>
              </div>

              {/* Password prompt if PDF is encrypted */}
              {isPasswordRequired && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Enter PDF Password</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    UIDAI e-Aadhaar password format: <strong>First 4 letters of Name (CAPITAL) + Birth Year</strong> (e.g. <code>DEEP1998</code>).
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      placeholder="e.g. SURE1990"
                      value={pdfPassword}
                      onChange={(e) => setPdfPassword(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-amber-300 text-xs font-mono uppercase bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      onClick={() => {
                        if (docFile) handleSingleDocUpload(docFile, pdfPassword);
                      }}
                      className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold transition-colors"
                    >
                      Unlock
                    </button>
                  </div>
                  {pdfError && <p className="text-[11px] text-rose-600 font-medium">{pdfError}</p>}
                </div>
              )}

              {/* Crop Box Presets for e-Aadhaar */}
              {docCanvasUrl && (
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">Quick Crop Presets</label>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={applyAadhaarPreset}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold border border-indigo-200 transition-colors"
                      >
                        ⚡ UIDAI Standard
                      </button>
                      <button
                        onClick={applyTopBottomPreset}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                      >
                        Top / Bottom
                      </button>
                    </div>
                  </div>

                  {/* Visual Document Inspector with Crop Boxes */}
                  <div className="relative border border-slate-200 rounded-2xl overflow-hidden bg-slate-100">
                    <img 
                      src={docCanvasUrl} 
                      alt="Uploaded Document" 
                      className="w-full h-auto block max-h-[340px] object-contain mx-auto" 
                    />
                    {/* Front Card Overlay Box (Green) */}
                    <div
                      style={{
                        left: `${frontCrop.x}%`,
                        top: `${frontCrop.y}%`,
                        width: `${frontCrop.width}%`,
                        height: `${frontCrop.height}%`,
                      }}
                      onClick={() => setActiveCropSelect('front')}
                      className={`absolute border-2 transition-all cursor-pointer ${
                        activeCropSelect === 'front' 
                          ? 'border-emerald-500 bg-emerald-500/20 ring-2 ring-emerald-300 shadow-md' 
                          : 'border-emerald-400/80 bg-emerald-500/10'
                      }`}
                    >
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white">
                        FRONT
                      </span>
                    </div>

                    {/* Back Card Overlay Box (Blue) */}
                    <div
                      style={{
                        left: `${backCrop.x}%`,
                        top: `${backCrop.y}%`,
                        width: `${backCrop.width}%`,
                        height: `${backCrop.height}%`,
                      }}
                      onClick={() => setActiveCropSelect('back')}
                      className={`absolute border-2 transition-all cursor-pointer ${
                        activeCropSelect === 'back' 
                          ? 'border-sky-500 bg-sky-500/20 ring-2 ring-sky-300 shadow-md' 
                          : 'border-sky-400/80 bg-sky-500/10'
                      }`}
                    >
                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-600 text-white">
                        BACK
                      </span>
                    </div>
                  </div>

                  {/* Fine Adjustment Sliders */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">
                        Adjusting: {activeCropSelect === 'front' ? '🟢 Front Card' : '🔵 Back Card'}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => setActiveCropSelect('front')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeCropSelect === 'front' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}
                        >
                          Front
                        </button>
                        <button
                          onClick={() => setActiveCropSelect('back')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeCropSelect === 'back' ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-600'}`}
                        >
                          Back
                        </button>
                      </div>
                    </div>

                    {/* Vertical position slider */}
                    <div className="flex items-center gap-2 text-[11px] text-slate-600">
                      <span className="w-12 shrink-0">Vertical:</span>
                      <input
                        type="range"
                        min="0"
                        max="80"
                        value={activeCropSelect === 'front' ? frontCrop.y : backCrop.y}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, y: val });
                          else setBackCrop({ ...backCrop, y: val });
                        }}
                        className="flex-1 accent-indigo-600"
                      />
                    </div>
                    {/* Horizontal position slider */}
                    <div className="flex items-center gap-2 text-[11px] text-slate-600">
                      <span className="w-12 shrink-0">Horiz:</span>
                      <input
                        type="range"
                        min="0"
                        max="70"
                        value={activeCropSelect === 'front' ? frontCrop.x : backCrop.x}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, x: val });
                          else setBackCrop({ ...backCrop, x: val });
                        }}
                        className="flex-1 accent-indigo-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Two Separate Photos Mode */
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-5">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-600" />
                Upload Front & Back Photos
              </h2>

              <div className="grid grid-cols-2 gap-4">
                {/* Front Photo Box */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700">1. Front Side Photo</label>
                  <div
                    onClick={() => frontPhotoInputRef.current?.click()}
                    className="h-36 border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl flex flex-col items-center justify-center p-3 text-center cursor-pointer bg-slate-50/60 hover:bg-emerald-50/20 overflow-hidden relative"
                  >
                    <input
                      type="file"
                      ref={frontPhotoInputRef}
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setFrontPhotoUrl(URL.createObjectURL(e.target.files[0]));
                        }
                      }}
                      className="hidden"
                    />
                    {frontPhotoUrl ? (
                      <img 
                        src={frontPhotoUrl} 
                        style={{ transform: `rotate(${frontRotation}deg)` }} 
                        className="w-full h-full object-contain" 
                        alt="Front card preview" 
                      />
                    ) : (
                      <>
                        <CreditCard className="w-6 h-6 text-emerald-600 mb-1" />
                        <span className="text-[11px] font-bold text-slate-700">Upload Front</span>
                      </>
                    )}
                  </div>
                  {frontPhotoUrl && (
                    <button
                      onClick={() => setFrontRotation((r) => (r + 90) % 360)}
                      className="w-full py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center gap-1 transition-colors"
                    >
                      <RotateCw className="w-3 h-3" /> Rotate 90°
                    </button>
                  )}
                </div>

                {/* Back Photo Box */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700">2. Back Side Photo</label>
                  <div
                    onClick={() => backPhotoInputRef.current?.click()}
                    className="h-36 border-2 border-dashed border-slate-300 hover:border-sky-500 rounded-2xl flex flex-col items-center justify-center p-3 text-center cursor-pointer bg-slate-50/60 hover:bg-sky-50/20 overflow-hidden relative"
                  >
                    <input
                      type="file"
                      ref={backPhotoInputRef}
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setBackPhotoUrl(URL.createObjectURL(e.target.files[0]));
                        }
                      }}
                      className="hidden"
                    />
                    {backPhotoUrl ? (
                      <img 
                        src={backPhotoUrl} 
                        style={{ transform: `rotate(${backRotation}deg)` }} 
                        className="w-full h-full object-contain" 
                        alt="Back card preview" 
                      />
                    ) : (
                      <>
                        <CreditCard className="w-6 h-6 text-sky-600 mb-1" />
                        <span className="text-[11px] font-bold text-slate-700">Upload Back</span>
                      </>
                    )}
                  </div>
                  {backPhotoUrl && (
                    <button
                      onClick={() => setBackRotation((r) => (r + 90) % 360)}
                      className="w-full py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center gap-1 transition-colors"
                    >
                      <RotateCw className="w-3 h-3" /> Rotate 90°
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Layout & Print Preferences */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              A4 Sheet Layout & Options
            </h3>

            {/* Layout Mode Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Print Alignment Format:</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  onClick={() => setPrintLayout('side-by-side')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'side-by-side'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">Fold & Laminate</p>
                  <p className="text-[10px] text-slate-500 font-normal">Side-by-side with fold line</p>
                </button>

                <button
                  onClick={() => setPrintLayout('stacked')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'stacked'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">Stacked Xerox</p>
                  <p className="text-[10px] text-slate-500 font-normal">Vertical document copy</p>
                </button>

                <button
                  onClick={() => setPrintLayout('double-set')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'double-set'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">2 Sets (Save Paper)</p>
                  <p className="text-[10px] text-slate-500 font-normal">Double copy on 1 page</p>
                </button>
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
              <label className="flex items-center justify-between cursor-pointer py-1">
                <span className="text-slate-700 font-medium">Show Scissor Cut Marks & Border</span>
                <input
                  type="checkbox"
                  checked={showCutMarks}
                  onChange={(e) => setShowCutMarks(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1">
                <span className="text-slate-700 font-medium">PVC Rounded Corner Cutout Style</span>
                <input
                  type="checkbox"
                  checked={roundedCorners}
                  onChange={(e) => setRoundedCorners(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 accent-indigo-600"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Live Printable Sheet Preview & Action Bar */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Printer className="w-4 h-4 text-indigo-600" />
                  Print-Ready A4 Sheet Preview
                </h2>
                <p className="text-xs text-slate-500">
                  Exact standard physical card scale: <strong>85.6 mm × 54.0 mm</strong>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDirectPrint}
                  disabled={!previewSheetUrl}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-sm disabled:opacity-40 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Now</span>
                </button>
                <button
                  onClick={handleExportPdf}
                  disabled={!previewSheetUrl}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-600/20 disabled:opacity-40 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>

            {/* A4 Sheet Container */}
            <div className="relative bg-slate-100 p-4 rounded-2xl flex justify-center items-center min-h-[460px] overflow-hidden border border-slate-200/80">
              {previewSheetUrl ? (
                <div className="bg-white shadow-2xl rounded border border-slate-200 max-w-full overflow-hidden transition-all duration-300">
                  <img
                    src={previewSheetUrl}
                    alt="A4 ID Card Print Preview"
                    className="max-h-[600px] w-auto h-auto object-contain block mx-auto"
                  />
                </div>
              ) : (
                <div className="text-center py-12 px-4 max-w-sm">
                  <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3 stroke-[1.5]" />
                  <p className="text-sm font-bold text-slate-700">No Document Uploaded Yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload your e-Aadhaar PDF or card photos on the left to see the instant scaled print preview.
                  </p>
                </div>
              )}
            </div>

            {/* Physical Print & Lamination Instructions */}
            <div className="mt-4 p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
              <Scissors className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-xs text-indigo-900 space-y-1">
                <p className="font-bold">How to make your physical card:</p>
                <p className="text-indigo-800/90 leading-relaxed text-[11px]">
                  1. Print directly on standard A4 paper at <strong>100% scale (Do not fit to printable area)</strong>.<br />
                  2. Cut along the outer solid border guide lines.<br />
                  3. Fold in half along the center dotted line.<br />
                  4. Slide into a standard ID card lamination pouch and run through the lamination machine.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
