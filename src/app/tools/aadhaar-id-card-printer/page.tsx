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
  RotateCcw,
  Scissors, 
  Copy, 
  Check, 
  FileText, 
  Layers, 
  Lock, 
  Sliders, 
  AlertCircle,
  Eye,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  X,
  Maximize2
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import ToolFaqSection from '@/components/ToolFaqSection';

const AADHAAR_FAQS = [
  {
    q: 'What is the password to open a downloaded e-Aadhaar PDF?',
    a: 'The standard e-Aadhaar password is 8 characters: the first 4 letters of your name in CAPITAL letters followed by your 4-digit Year of Birth (e.g., RAVI1995).',
  },
  {
    q: 'Does this print exact wallet / PVC card dimensions on A4 paper?',
    a: 'Yes. Both Front and Back sides are auto-calibrated to ISO CR80 card size (85.6 × 54 mm) at high DPI on an A4 canvas for accurate cutting and lamination.',
  },
  {
    q: 'Are Aadhaar documents uploaded or stored online?',
    a: 'Zero uploads. Unlocking, cropping, and A4 layout export run 100% privately inside your browser.',
  },
];

// Global declaration for dynamically loaded PDF.js
declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

type InputMode = 'single-doc' | 'two-photos';
type PrintLayout = 'side-by-side' | 'stacked' | 'double-set';
type VerticalPlacement = 'top' | 'center' | 'custom';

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

  // Calibrated UIDAI e-Aadhaar crop boxes (percentage of rendered document, strictly inside boundaries)
  const [frontCrop, setFrontCrop] = useState<CropBox>({ x: 4.8, y: 70.8, width: 44.0, height: 27.2 });
  const [backCrop, setBackCrop] = useState<CropBox>({ x: 50.8, y: 70.8, width: 44.0, height: 27.2 });
  const [activeCropSelect, setActiveCropSelect] = useState<'front' | 'back'>('front');

  // Two photos mode
  const [frontPhotoUrl, setFrontPhotoUrl] = useState<string | null>(null);
  const [backPhotoUrl, setBackPhotoUrl] = useState<string | null>(null);
  const [frontRotation, setFrontRotation] = useState<number>(0);
  const [backRotation, setBackRotation] = useState<number>(0);

  // Layout & Margin Controls (Addressing user feedback for margins, padding, size)
  const [verticalPlacement, setVerticalPlacement] = useState<VerticalPlacement>('top');
  const [topMarginMm, setTopMarginMm] = useState<number>(15); // Reduced 15mm default margin
  const [cardGapMm, setCardGapMm] = useState<number>(0); // 0mm - 40mm
  const [cardScalePct, setCardScalePct] = useState<number>(100); // 85% - 130%

  // Clean Print Options (Zero watermarks, zero useless lines)
  const [showCutMarks, setShowCutMarks] = useState<boolean>(false); // 100% borderless clean print by default
  const [roundedCorners, setRoundedCorners] = useState<boolean>(false);

  // Generated printable preview
  const [previewSheetUrl, setPreviewSheetUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // High-Res Zoom / Preview Modal
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);
  const [modalZoom, setModalZoom] = useState<number>(1);
  const [mobileTab, setMobileTab] = useState<'adjust' | 'preview'>('adjust');

  // Direct Interactive Drag & Drop Box State
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const [dragInfo, setDragInfo] = useState<{
    target: 'front' | 'back';
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    initialBox: CropBox;
  } | null>(null);
  const [showAdvancedSliders, setShowAdvancedSliders] = useState<boolean>(false);

  const singleFileInputRef = useRef<HTMLInputElement>(null);
  const frontPhotoInputRef = useRef<HTMLInputElement>(null);
  const backPhotoInputRef = useRef<HTMLInputElement>(null);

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
          
          // Render page to high-res canvas (scale 2.2 = crisp text for editing)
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
    // Calibrated strictly within official UIDAI e-Aadhaar card boundaries (excluding UIDAI's central dotted cut line)
    setFrontCrop({ x: 4.8, y: 70.8, width: 44.0, height: 27.2 });
    setBackCrop({ x: 50.8, y: 70.8, width: 44.0, height: 27.2 });
  };

  const applyTopBottomPreset = () => {
    setFrontCrop({ x: 10, y: 15, width: 80, height: 35 });
    setBackCrop({ x: 10, y: 55, width: 80, height: 35 });
  };

  const handleResetLayout = () => {
    setPrintLayout('side-by-side');
    setVerticalPlacement('top');
    setTopMarginMm(15);
    setCardGapMm(0);
    setCardScalePct(100);
    setShowCutMarks(false);
    setRoundedCorners(false);
    applyAadhaarPreset();
  };

  const handleResetAll = () => {
    setDocFile(null);
    setDocCanvasUrl(null);
    setPdfPassword('');
    setIsPasswordRequired(false);
    setPdfError(null);
    setFrontPhotoUrl(null);
    setBackPhotoUrl(null);
    setFrontRotation(0);
    setBackRotation(0);
    setPreviewSheetUrl(null);
    if (singleFileInputRef.current) singleFileInputRef.current.value = '';
    if (frontPhotoInputRef.current) frontPhotoInputRef.current.value = '';
    if (backPhotoInputRef.current) backPhotoInputRef.current.value = '';
    handleResetLayout();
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

  // Direct Interactive Pointer Dragging & Resizing for Boxes
  const handleBoxPointerDown = (
    e: React.PointerEvent,
    target: 'front' | 'back',
    mode: 'move' | 'resize' = 'move'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const container = cropContainerRef.current;
    if (!container) return;

    setActiveCropSelect(target);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (_) {}

    const initialBox = target === 'front' ? { ...frontCrop } : { ...backCrop };
    setDragInfo({
      target,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      initialBox,
    });
  };

  const handleCropPointerMove = (e: React.PointerEvent) => {
    if (!dragInfo) return;
    const container = cropContainerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const deltaXPercent = ((e.clientX - dragInfo.startX) / rect.width) * 100;
    const deltaYPercent = ((e.clientY - dragInfo.startY) / rect.height) * 100;
    const initial = dragInfo.initialBox;

    if (dragInfo.mode === 'move') {
      const newX = Math.max(0, Math.min(100 - initial.width, Math.round((initial.x + deltaXPercent) * 10) / 10));
      const newY = Math.max(0, Math.min(100 - initial.height, Math.round((initial.y + deltaYPercent) * 10) / 10));

      if (dragInfo.target === 'front') {
        setFrontCrop((prev) => ({ ...prev, x: newX, y: newY }));
      } else {
        setBackCrop((prev) => ({ ...prev, x: newX, y: newY }));
      }
    } else if (dragInfo.mode === 'resize') {
      const newW = Math.max(15, Math.min(100 - initial.x, Math.round((initial.width + deltaXPercent) * 10) / 10));
      const newH = Math.max(10, Math.min(100 - initial.y, Math.round((initial.height + deltaYPercent) * 10) / 10));

      if (dragInfo.target === 'front') {
        setFrontCrop((prev) => ({ ...prev, width: newW, height: newH }));
      } else {
        setBackCrop((prev) => ({ ...prev, width: newW, height: newH }));
      }
    }
  };

  const handleCropPointerUp = (e: React.PointerEvent) => {
    if (dragInfo) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (_) {}
      setDragInfo(null);
    }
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

      // Standard A4 Canvas Dimensions at 300 DPI: 210mm x 297mm => 2480 x 3508 pixels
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

      // Card Dimensions in 300 DPI pixels (1 mm = 11.811 pixels at 300 DPI)
      // Standard CR-80 ID card: 85.6mm x 54.0mm
      const scaleMultiplier = cardScalePct / 100;
      const cardWidth = Math.round(85.6 * 11.811 * scaleMultiplier);
      const cardHeight = Math.round(54.0 * 11.811 * scaleMultiplier);
      const gapPx = Math.round(cardGapMm * 11.811);

      // Helper to draw a single card
      const drawCard = (cardCanvas: HTMLCanvasElement | null, x: number, y: number, label: string) => {
        if (!cardCanvas) return;

        ctx.save();
        if (roundedCorners) {
          const radius = Math.round(35 * scaleMultiplier); // ~3mm rounded corners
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

        // Optional clean hairline border for cutting guidance (no crosshairs or messy lines)
        if (showCutMarks) {
          ctx.strokeStyle = '#cbd5e1'; // Very clean subtle light slate
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cardWidth, cardHeight);
        }
      };

      // Safe boundary margins from edges of A4 (min 8mm from page edges to guarantee zero printer clipping)
      const minSafeEdgePx = Math.round(8 * 11.811); // ~8mm safe edge

      // Determine Starting Vertical Position based on user placement preference
      let startY: number;
      if (verticalPlacement === 'center') {
        if (printLayout === 'stacked') {
          const totalContentHeight = cardHeight * 2 + gapPx;
          startY = Math.round((sheetHeight - totalContentHeight) / 2);
        } else {
          startY = Math.round((sheetHeight - cardHeight) / 2);
        }
      } else {
        // 'top' or 'custom': Use topMarginMm (reduced 15mm default margin)
        startY = Math.round(topMarginMm * 11.811);
      }

      // Anti-clip boundary enforcement: Guarantee cards never clip beyond A4 printable borders
      const contentHeight = printLayout === 'stacked' ? (cardHeight * 2 + gapPx) : cardHeight;
      startY = Math.max(minSafeEdgePx, Math.min(startY, sheetHeight - contentHeight - minSafeEdgePx));

      // Layout Placement logic - Clean print with ZERO distracting text or watermark lines
      if (printLayout === 'side-by-side') {
        // Front and Back placed horizontally side by side for folding & lamination
        const totalWidth = (cardWidth * 2) + gapPx;
        // Anti-clip boundary enforcement: Ensure cards stay within printable horizontal margins
        const startX = Math.max(minSafeEdgePx, Math.round((sheetWidth - totalWidth) / 2));

        drawCard(frontCanvas, startX, startY, 'FRONT');
        drawCard(backCanvas, startX + cardWidth + gapPx, startY, 'BACK');
      } else if (printLayout === 'stacked') {
        // Standard Xerox / Document submission format (Front on top, Back on bottom centered)
        const startX = Math.round((sheetWidth - cardWidth) / 2);
        const effectiveGap = gapPx > 0 ? gapPx : Math.round(15 * 11.811); // default 15mm gap
        const startY1 = startY;
        const startY2 = startY1 + cardHeight + effectiveGap;

        drawCard(frontCanvas, startX, startY1, 'FRONT');
        drawCard(backCanvas, startX, startY2, 'BACK');
      } else if (printLayout === 'double-set') {
        // Two complete sets on one sheet to save paper
        const totalWidth = (cardWidth * 2) + gapPx;
        const startX = Math.round((sheetWidth - totalWidth) / 2);
        const set1Y = Math.round(sheetHeight * 0.08);
        const set2Y = Math.round(sheetHeight * 0.50);

        // Set 1
        drawCard(frontCanvas, startX, set1Y, 'FRONT 1');
        drawCard(backCanvas, startX + cardWidth + gapPx, set1Y, 'BACK 1');

        // Set 2
        drawCard(frontCanvas, startX, set2Y, 'FRONT 2');
        drawCard(backCanvas, startX + cardWidth + gapPx, set2Y, 'BACK 2');
      }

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
  }, [
    docCanvasUrl, 
    frontCrop, 
    backCrop, 
    frontPhotoUrl, 
    backPhotoUrl, 
    frontRotation, 
    backRotation, 
    printLayout, 
    showCutMarks, 
    roundedCorners,
    verticalPlacement,
    topMarginMm,
    cardGapMm,
    cardScalePct
  ]);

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

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPreviewModalOpen) {
        setIsPreviewModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewModalOpen]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <div className="flex items-center gap-2">
          {(docFile || docCanvasUrl || frontPhotoUrl || backPhotoUrl) && (
            <button
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/80 text-xs font-bold transition-colors shadow-2xs"
              title="Reset and start over with a new file"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          )}
          <ShareToolButton toolName="Aadhaar & ID Card Print Maker" slug="aadhaar-id-card-printer" />
        </div>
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
          Upload your e-Aadhaar PDF or ID photos. Automatically crops, aligns, and adjusts margins on an A4 sheet for physical lamination or clean official document Xerox submission.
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

      {/* Mobile-Only Segmented Switcher (Adjust Cards vs A4 Sheet) */}
      <div className="lg:hidden flex items-center p-1 bg-slate-100 rounded-2xl mb-6 border border-slate-200/80 text-xs font-bold shadow-2xs">
        <button
          onClick={() => setMobileTab('adjust')}
          className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'adjust'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>1. Card Cutout & Sizing</span>
        </button>
        <button
          onClick={() => setMobileTab('preview')}
          className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            mobileTab === 'preview'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Printer className="w-3.5 h-3.5" />
          <span>2. Live A4 Sheet Preview</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start pb-20 lg:pb-0 w-full">
        {/* Left Column: Upload & Card Adjustments */}
        <div className={`w-full lg:w-1/2 space-y-6 ${mobileTab === 'adjust' ? 'block' : 'hidden lg:block'}`}>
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
                  Supports UIDAI PDF, JPEG, PNG • Password Protected PDFs handled locally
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
                    <div>
                      <label className="text-xs font-bold text-slate-800">Card Cutout Selection</label>
                      <p className="text-[11px] text-slate-400">Click & drag the boxes directly on the document</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        onClick={applyAadhaarPreset}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold border border-indigo-200 transition-colors shadow-2xs"
                      >
                        ⚡ Snap to e-Aadhaar
                      </button>
                      <button
                        onClick={applyTopBottomPreset}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                      >
                        Top / Bottom
                      </button>
                      <button
                        onClick={applyAadhaarPreset}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 text-[11px] font-bold transition-colors flex items-center gap-1"
                        title="Reset box positions to default e-Aadhaar coordinates"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Boxes</span>
                      </button>
                    </div>
                  </div>

                  {/* Direct Drag & Drop Document Inspector (Bigger & Clearer Display) */}
                  <div 
                    ref={cropContainerRef}
                    onPointerMove={handleCropPointerMove}
                    onPointerUp={handleCropPointerUp}
                    className="relative border-2 border-slate-200/90 rounded-2xl overflow-hidden bg-slate-100 select-none touch-none shadow-inner"
                  >
                    <img 
                      src={docCanvasUrl} 
                      alt="Uploaded Document" 
                      draggable={false}
                      className="w-full h-auto block max-h-[520px] sm:max-h-[580px] object-contain mx-auto select-none pointer-events-none" 
                    />

                    {/* Front Card Overlay Box (Green) - Direct Drag to Move */}
                    <div
                      style={{
                        left: `${frontCrop.x}%`,
                        top: `${frontCrop.y}%`,
                        width: `${frontCrop.width}%`,
                        height: `${frontCrop.height}%`,
                      }}
                      onPointerDown={(e) => handleBoxPointerDown(e, 'front', 'move')}
                      className={`absolute border-2 cursor-grab active:cursor-grabbing select-none touch-none transition-[box-shadow,border-color] ${
                        activeCropSelect === 'front' 
                          ? 'border-emerald-500 bg-emerald-500/25 ring-2 ring-emerald-400 shadow-xl z-20' 
                          : 'border-emerald-400/80 bg-emerald-500/15 hover:bg-emerald-500/20 z-10'
                      }`}
                    >
                      <div className="absolute top-1 left-1 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white shadow-2xs pointer-events-none">
                        <span>🟢 FRONT</span>
                        <span className="text-[9px] font-normal opacity-90 hidden sm:inline">• Drag to move</span>
                      </div>

                      {/* Corner Resize Handle */}
                      <div
                        onPointerDown={(e) => handleBoxPointerDown(e, 'front', 'resize')}
                        className="absolute bottom-0 right-0 w-7 h-7 sm:w-5 sm:h-5 bg-emerald-600 border border-white rounded-tl-md cursor-se-resize flex items-center justify-center text-white shadow-md touch-none"
                        title="Drag to resize front card"
                      >
                        <div className="w-2 h-2 sm:w-1.5 sm:h-1.5 border-r-2 border-b-2 border-white" />
                      </div>
                    </div>

                    {/* Back Card Overlay Box (Blue) - Direct Drag to Move */}
                    <div
                      style={{
                        left: `${backCrop.x}%`,
                        top: `${backCrop.y}%`,
                        width: `${backCrop.width}%`,
                        height: `${backCrop.height}%`,
                      }}
                      onPointerDown={(e) => handleBoxPointerDown(e, 'back', 'move')}
                      className={`absolute border-2 cursor-grab active:cursor-grabbing select-none touch-none transition-[box-shadow,border-color] ${
                        activeCropSelect === 'back' 
                          ? 'border-sky-500 bg-sky-500/25 ring-2 ring-sky-400 shadow-xl z-20' 
                          : 'border-sky-400/80 bg-sky-500/15 hover:bg-sky-500/20 z-10'
                      }`}
                    >
                      <div className="absolute top-1 left-1 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-600 text-white shadow-2xs pointer-events-none">
                        <span>🔵 BACK</span>
                        <span className="text-[9px] font-normal opacity-90 hidden sm:inline">• Drag to move</span>
                      </div>

                      {/* Corner Resize Handle */}
                      <div
                        onPointerDown={(e) => handleBoxPointerDown(e, 'back', 'resize')}
                        className="absolute bottom-0 right-0 w-7 h-7 sm:w-5 sm:h-5 bg-sky-600 border border-white rounded-tl-md cursor-se-resize flex items-center justify-center text-white shadow-md touch-none"
                        title="Drag to resize back card"
                      >
                        <div className="w-2 h-2 sm:w-1.5 sm:h-1.5 border-r-2 border-b-2 border-white" />
                      </div>
                    </div>
                  </div>

                  {/* Super intuitive drag guidance note */}
                  <div className="p-2.5 rounded-xl bg-indigo-50/90 border border-indigo-100 flex items-center gap-2 text-xs text-indigo-900">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span><strong>Direct Move:</strong> Simply click & drag the green or blue box with your mouse or finger. Pull the corner square to resize!</span>
                  </div>

                  {/* Collapsible Fine Pixel Sliders (Tucked away so it stays super simple) */}
                  <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/70">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedSliders(!showAdvancedSliders)}
                      className="w-full px-4 py-2 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-slate-500" />
                        <span>Optional: Pixel Sliders & Nudge</span>
                      </span>
                      <span className="text-[11px] text-indigo-600 font-semibold">
                        {showAdvancedSliders ? 'Hide ▲' : 'Show ▼'}
                      </span>
                    </button>

                    {showAdvancedSliders && (
                      <div className="p-3.5 border-t border-slate-200 bg-white space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">
                            Adjusting: {activeCropSelect === 'front' ? '🟢 Front Side Card' : '🔵 Back Side Card'}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => setActiveCropSelect('front')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                activeCropSelect === 'front' 
                                  ? 'bg-emerald-600 text-white shadow-2xs' 
                                  : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              Front
                            </button>
                            <button
                              onClick={() => setActiveCropSelect('back')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                activeCropSelect === 'back' 
                                  ? 'bg-sky-600 text-white shadow-2xs' 
                                  : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              Back
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-600">
                          {/* Vertical Y */}
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>Vertical (Y):</span>
                              <span className="font-mono text-slate-800">
                                {activeCropSelect === 'front' ? frontCrop.y : backCrop.y}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="85"
                              step="0.5"
                              value={activeCropSelect === 'front' ? frontCrop.y : backCrop.y}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, y: val });
                                else setBackCrop({ ...backCrop, y: val });
                              }}
                              className="w-full accent-indigo-600"
                            />
                          </div>

                          {/* Horizontal X */}
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>Horizontal (X):</span>
                              <span className="font-mono text-slate-800">
                                {activeCropSelect === 'front' ? frontCrop.x : backCrop.x}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="70"
                              step="0.5"
                              value={activeCropSelect === 'front' ? frontCrop.x : backCrop.x}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, x: val });
                                else setBackCrop({ ...backCrop, x: val });
                              }}
                              className="w-full accent-indigo-600"
                            />
                          </div>

                          {/* Width */}
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>Width:</span>
                              <span className="font-mono text-slate-800">
                                {activeCropSelect === 'front' ? frontCrop.width : backCrop.width}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="20"
                              max="60"
                              step="0.5"
                              value={activeCropSelect === 'front' ? frontCrop.width : backCrop.width}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, width: val });
                                else setBackCrop({ ...backCrop, width: val });
                              }}
                              className="w-full accent-indigo-600"
                            />
                          </div>

                          {/* Height */}
                          <div>
                            <div className="flex justify-between mb-1">
                              <span>Height:</span>
                              <span className="font-mono text-slate-800">
                                {activeCropSelect === 'front' ? frontCrop.height : backCrop.height}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="15"
                              max="45"
                              step="0.5"
                              value={activeCropSelect === 'front' ? frontCrop.height : backCrop.height}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                if (activeCropSelect === 'front') setFrontCrop({ ...frontCrop, height: val });
                                else setBackCrop({ ...backCrop, height: val });
                              }}
                              className="w-full accent-indigo-600"
                            />
                          </div>
                        </div>
                      </div>
                    )}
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

          {/* User Controls: Margins, Padding, Sizing & Alignment */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                A4 Margin, Spacing & Size Controls
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetLayout}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-rose-600 transition-colors"
                  title="Reset margins, spacing, and sizing to default"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Margins</span>
                </button>
                <button
                  onClick={generatePrintSheet}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Update Preview</span>
                </button>
              </div>
            </div>

            {/* Layout Mode Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600">Print Format:</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    setPrintLayout('side-by-side');
                    setCardGapMm(0);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'side-by-side'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">Fold & Laminate</p>
                  <p className="text-[10px] text-slate-500 font-normal">Side-by-side</p>
                </button>

                <button
                  onClick={() => {
                    setPrintLayout('stacked');
                    if (cardGapMm === 0) setCardGapMm(15);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'stacked'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">Stacked Xerox</p>
                  <p className="text-[10px] text-slate-500 font-normal">Vertical format</p>
                </button>

                <button
                  onClick={() => setPrintLayout('double-set')}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    printLayout === 'double-set'
                      ? 'border-indigo-600 bg-indigo-50/60 text-indigo-900 font-bold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <p className="text-xs">2 Sets</p>
                  <p className="text-[10px] text-slate-500 font-normal">Save paper</p>
                </button>
              </div>
            </div>

            {/* Vertical Margin & Position on A4 Sheet */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Vertical Margin on Page:</label>
                <span className="text-[11px] text-emerald-600 font-medium">Reduced Top Margin (Compact)</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                <button
                  onClick={() => {
                    setVerticalPlacement('top');
                    setTopMarginMm(15);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    verticalPlacement === 'top' && topMarginMm === 15
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Compact Top (15mm)
                </button>
                <button
                  onClick={() => {
                    setVerticalPlacement('top');
                    setTopMarginMm(25);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    verticalPlacement === 'top' && topMarginMm === 25
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Normal (25mm)
                </button>
                <button
                  onClick={() => setVerticalPlacement('center')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    verticalPlacement === 'center'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Center of Page
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="w-24 shrink-0 font-medium">Fine Margin:</span>
                <input
                  type="range"
                  min="8"
                  max="140"
                  step="2"
                  value={topMarginMm}
                  onChange={(e) => {
                    setVerticalPlacement('custom');
                    setTopMarginMm(parseInt(e.target.value));
                  }}
                  className="flex-1 accent-indigo-600"
                />
                <span className="font-mono font-bold text-slate-800 w-14 text-right">{topMarginMm} mm</span>
              </div>
            </div>

            {/* Card Spacing & Gap Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Card Separation Gap:</span>
                <span className="font-mono font-bold text-slate-800">
                  {cardGapMm === 0 ? '0 mm (Seamless Fold)' : `${cardGapMm} mm`}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="35"
                step="2"
                value={cardGapMm}
                onChange={(e) => setCardGapMm(parseInt(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Card Scale Slider & Presets */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Card Print Size & Scale:</span>
                <span className="font-mono font-bold text-slate-800">
                  {cardScalePct}% ({Math.round(85.6 * (cardScalePct / 100))} × {Math.round(54.0 * (cardScalePct / 100))} mm)
                </span>
              </div>

              {/* Quick Scale Presets */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setCardScalePct(100)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    cardScalePct === 100
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  🪪 100% Standard
                </button>
                <button
                  type="button"
                  onClick={() => setCardScalePct(110)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    cardScalePct === 110
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Enlarged size that fits A4 paper without any clipping"
                >
                  📄 110% Bigger
                </button>
                <button
                  type="button"
                  onClick={() => setCardScalePct(120)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                    cardScalePct === 120
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  title="Maximum safe size for Xerox copies"
                >
                  🔍 120% Max Xerox
                </button>
              </div>

              <input
                type="range"
                min="85"
                max="135"
                step="2"
                value={cardScalePct}
                onChange={(e) => setCardScalePct(parseInt(e.target.value))}
                className="w-full accent-indigo-600"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>85% (Compact)</span>
                <span className="text-emerald-600 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Anti-Clipping Protected
                </span>
                <span>135% (Max)</span>
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <span className="text-slate-800 font-semibold block">Scissor Cutting Border (Thin Hairline)</span>
                  <span className="text-[11px] text-slate-400">Subtle 1px border around card for cutting</span>
                </div>
                <input
                  type="checkbox"
                  checked={showCutMarks}
                  onChange={(e) => setShowCutMarks(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1">
                <div>
                  <span className="text-slate-800 font-semibold block">PVC Rounded Corners</span>
                  <span className="text-[11px] text-slate-400">Smooth rounded corners for ID card pouch</span>
                </div>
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
        <div className={`w-full lg:w-1/2 space-y-4 ${mobileTab === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-md p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Printer className="w-4 h-4 text-indigo-600" />
                  Print-Ready A4 Sheet Preview
                </h2>
                <p className="text-xs text-slate-500">
                  Scaled size: <strong>{Math.round(85.6 * (cardScalePct / 100))} mm × {Math.round(54.0 * (cardScalePct / 100))} mm</strong>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <button
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 text-xs font-bold transition-colors"
                  title="Reset document and start fresh"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={() => setIsPreviewModalOpen(true)}
                  disabled={!previewSheetUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold shadow-2xs disabled:opacity-40 transition-colors"
                  title="Open high-resolution full page preview modal"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Preview</span>
                </button>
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
            <div className="relative bg-slate-100 p-4 rounded-2xl flex justify-center items-center min-h-[500px] overflow-hidden border border-slate-200/80 group">
              {previewSheetUrl ? (
                <>
                  <div className="bg-white shadow-2xl rounded border border-slate-200 max-w-full overflow-hidden transition-all duration-300">
                    <img
                      src={previewSheetUrl}
                      alt="A4 ID Card Print Preview"
                      className="max-h-[660px] sm:max-h-[720px] w-auto h-auto object-contain block mx-auto cursor-zoom-in"
                      onClick={() => setIsPreviewModalOpen(true)}
                    />
                  </div>
                  {/* Floating Zoom Button */}
                  <button
                    onClick={() => setIsPreviewModalOpen(true)}
                    className="absolute top-6 right-6 p-2 rounded-xl bg-white/90 hover:bg-white text-slate-700 shadow-md border border-slate-200/80 hover:text-indigo-600 transition-all z-10"
                    title="Click to Zoom / Full Preview"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </>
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
                  3. Fold in half to make front and back sides.<br />
                  4. Slide into a standard ID card lamination pouch and run through the lamination machine.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Floating Sticky Bottom Action Bar */}
      {previewSheetUrl && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-2.5 shadow-2xl flex items-center justify-between gap-2.5">
          <button
            onClick={() => setMobileTab(mobileTab === 'adjust' ? 'preview' : 'adjust')}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-98"
          >
            {mobileTab === 'adjust' ? <Printer className="w-4 h-4 text-indigo-600" /> : <CreditCard className="w-4 h-4 text-indigo-600" />}
            <span>{mobileTab === 'adjust' ? 'View A4 Sheet' : 'Adjust Cutout'}</span>
          </button>
          <button
            onClick={handleDirectPrint}
            className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-colors active:scale-98"
          >
            <Printer className="w-4 h-4" />
            <span>Print</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-colors active:scale-98"
          >
            <Download className="w-4 h-4" />
            <span>PDF</span>
          </button>
        </div>
      )}

      {/* High-Resolution Full-Screen Preview Modal */}
      {isPreviewModalOpen && previewSheetUrl && (
        <div 
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-fadeIn"
          onClick={() => setIsPreviewModalOpen(false)}
        >
          {/* Modal Top Bar */}
          <div 
            className="flex items-center justify-between bg-white rounded-2xl px-5 py-3 shadow-xl max-w-5xl mx-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">A4 Document Print Preview (High Resolution)</h3>
                <p className="text-[11px] text-slate-500">Inspect exact text clarity, photo sharpness, and cutting borders</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl mr-2">
                <button
                  onClick={() => setModalZoom((z) => Math.max(0.6, z - 0.2))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-white transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold px-1.5 text-slate-700">{Math.round(modalZoom * 100)}%</span>
                <button
                  onClick={() => setModalZoom((z) => Math.min(2.5, z + 0.2))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-white transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setModalZoom(1)}
                  className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white rounded-lg transition-colors"
                >
                  Reset
                </button>
              </div>

              <button
                onClick={handleDirectPrint}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-black transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              <button
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>

              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors ml-2"
                title="Close (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Preview Area */}
          <div 
            className="flex-1 overflow-auto flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div 
              style={{ transform: `scale(${modalZoom})`, transformOrigin: 'center center' }} 
              className="bg-white shadow-2xl rounded-lg p-2 max-w-full transition-transform duration-200"
            >
              <img
                src={previewSheetUrl}
                alt="Full resolution print preview"
                className="max-h-[80vh] w-auto h-auto object-contain block mx-auto"
              />
            </div>
          </div>

          {/* Modal Bottom Footer */}
          <div className="text-center text-xs text-white/70">
            Press <kbd className="px-1.5 py-0.5 rounded bg-white/20 text-white font-mono">Esc</kbd> or click outside to exit preview
          </div>
        </div>
      )}

      <div className="mt-10 bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Cyber Cafe & Print Shop Workflow Tools</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Print Visa/PAN passport photo sheets or permanently unlock password PDFs locally too.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href="/tools/passport-photo-maker"
            className="px-3.5 py-2 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 text-xs font-bold text-indigo-700 transition-colors"
          >
            Passport Photo A4 Sheet →
          </Link>
          <Link
            href="/tools/unlock-pdf"
            className="px-3.5 py-2 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 text-xs font-bold text-indigo-700 transition-colors"
          >
            Unlock PDF Password →
          </Link>
        </div>
      </div>

      <ToolFaqSection faqs={AADHAAR_FAQS} />

      <div className="mt-12">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
