'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Upload, 
  PenTool, 
  Download, 
  Trash2, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  RefreshCw, 
  FileText,
  Calendar,
  User,
  RotateCcw,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Move,
  Layers,
  Image as ImageIcon,
  Type,
  Eye,
  Sliders,
  Archive,
  FileStack,
  CheckCheck,
  AlertCircle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  Undo2
} from 'lucide-react';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFImage } from 'pdf-lib';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';

// Global declaration for dynamically loaded libraries
declare global {
  interface Window {
    pdfjsLib?: any;
    JSZip?: any;
  }
}

interface UploadedPdfItem {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
}

interface SignedResultItem {
  id: string;
  originalName: string;
  signedName: string;
  url: string;
  size: number;
}

interface SigBoxCoords {
  xPct: number; // 0 - 100 percentage of page width
  yPct: number; // 0 - 100 percentage of page height
  wPct: number; // width as percentage of page width
  hPct: number; // height as percentage of page height
}

const CURSIVE_FONTS = [
  { id: 'caveat', name: 'Caveat (Casual)', fontFamily: "'Caveat', cursive", weight: '700' },
  { id: 'dancing', name: 'Dancing Script (Fluid)', fontFamily: "'Dancing Script', cursive", weight: '700' },
  { id: 'sacramento', name: 'Sacramento (Formal)', fontFamily: "'Sacramento', cursive", weight: '400' },
  { id: 'greatvibes', name: 'Great Vibes (Calligraphy)', fontFamily: "'Great Vibes', cursive", weight: '400' },
];

export default function SignPdfPage() {
  // Document State (Single or Multi-file)
  const [pdfFiles, setPdfFiles] = useState<UploadedPdfItem[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [activePageNum, setActivePageNum] = useState<number>(1);
  const [activeFileTotalPages, setActiveFileTotalPages] = useState<number>(1);

  // Signature Creation State
  const [creationMode, setCreationMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [penColor, setPenColor] = useState<string>('#0f172a');
  const [penWidth, setPenWidth] = useState<number>(3);
  const [typedName, setTypedName] = useState<string>('');
  const [selectedFont, setSelectedFont] = useState<string>('caveat');
  const [uploadedSigUrl, setUploadedSigUrl] = useState<string | null>(null);
  const [strokeHistory, setStrokeHistory] = useState<ImageData[]>([]);

  // Metadata Stamping State
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [includeName, setIncludeName] = useState<boolean>(false);
  const [signerNameLabel, setSignerNameLabel] = useState<string>('');

  // Signature Placement on Document
  const [sigPositionPreset, setSigPositionPreset] = useState<'bottom-right' | 'bottom-left' | 'bottom-center' | 'top-right' | 'center'>('bottom-right');
  const [signatureScale, setSignatureScale] = useState<'small' | 'medium' | 'large'>('medium');
  const [sigBox, setSigBox] = useState<SigBoxCoords>({
    xPct: 62,
    yPct: 82,
    wPct: 28,
    hPct: 12,
  });

  // Scope & Signing State
  const [signScope, setSignScope] = useState<'current' | 'all'>('current');
  const [pageScope, setPageScope] = useState<'current' | 'first' | 'last' | 'all'>('current');
  const [isSigning, setIsSigning] = useState<boolean>(false);
  const [signingProgress, setSigningProgress] = useState<string>('');
  const [signedResults, setSignedResults] = useState<SignedResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState<boolean>(false);

  // Visual Page Viewer & Fullscreen State
  const [pageCanvasUrl, setPageCanvasUrl] = useState<string | null>(null);
  const [isRenderingPage, setIsRenderingPage] = useState<boolean>(false);
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState<boolean>(false);
  const [showLivePlacement, setShowLivePlacement] = useState<boolean>(false);

  // Dragging State
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    startBox: SigBoxCoords;
    isModal: boolean;
  } | null>(null);

  // Refs
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const extraFileInputRef = useRef<HTMLInputElement>(null);
  const sigUploadInputRef = useRef<HTMLInputElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const modalPageContainerRef = useRef<HTMLDivElement>(null);

  // Active File Reference
  const activePdfItem = pdfFiles.find((f) => f.id === activeFileId) || pdfFiles[0] || null;

  // Dynamically load PDF.js
  const ensurePdfJs = async () => {
    if (typeof window === 'undefined') return null;
    if (window.pdfjsLib) return window.pdfjsLib;

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF.js failed to initialize'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load PDF.js engine'));
      document.head.appendChild(script);
    });
  };

  // Dynamically load JSZip
  const ensureJsZip = async () => {
    if (typeof window === 'undefined') return null;
    if (window.JSZip) return window.JSZip;

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      script.onload = () => resolve(window.JSZip);
      script.onerror = () => reject(new Error('Failed to load JSZip library'));
      document.head.appendChild(script);
    });
  };

  // Render current PDF page to canvas image
  const renderCurrentPdfPage = useCallback(async () => {
    if (!activePdfItem) {
      setPageCanvasUrl(null);
      return;
    }

    setIsRenderingPage(true);
    try {
      const pdfjs = await ensurePdfJs();
      const arrayBuffer = await activePdfItem.file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;
      setActiveFileTotalPages(pdfDoc.numPages);

      const page = await pdfDoc.getPage(activePageNum);
      const viewport = page.getViewport({ scale: 1.5 });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        setPageCanvasUrl(canvas.toDataURL('image/png'));
      }
    } catch (err) {
      console.error('Page render error:', err);
    } finally {
      setIsRenderingPage(false);
    }
  }, [activePdfItem, activePageNum]);

  useEffect(() => {
    if (activePdfItem) {
      renderCurrentPdfPage();
    } else {
      setPageCanvasUrl(null);
    }
  }, [activePdfItem, activePageNum, renderCurrentPdfPage]);

  // Handle PDF Uploads (Single or Multiple)
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setError(null);
    setSignedResults([]);

    const newFiles: UploadedPdfItem[] = [];
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) continue;

      try {
        const buffer = await file.arrayBuffer();
        const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        newFiles.push({
          id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          file,
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount(),
        });
      } catch (err) {
        console.warn(`Could not read ${file.name}:`, err);
      }
    }

    if (newFiles.length === 0) {
      setError('Please select valid, unencrypted PDF documents.');
      return;
    }

    setPdfFiles((prev) => {
      const combined = [...prev, ...newFiles];
      if (!activeFileId && combined.length > 0) {
        setActiveFileId(combined[0].id);
        setActivePageNum(1);
        setActiveFileTotalPages(combined[0].pageCount);
      }
      return combined;
    });

    if (e.target) e.target.value = '';
  };

  const handleRemoveFile = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPdfFiles((prev) => {
      const filtered = prev.filter((f) => f.id !== id);
      if (activeFileId === id) {
        const next = filtered[0];
        setActiveFileId(next ? next.id : null);
        setActivePageNum(1);
        setActiveFileTotalPages(next ? next.pageCount : 1);
      }
      return filtered;
    });
  };

  // Drawing Canvas Functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Save snapshot for undo
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setStrokeHistory((prev) => [...prev.slice(-15), snapshot]);

    isDrawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const undoLastStroke = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas || strokeHistory.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const last = strokeHistory[strokeHistory.length - 1];
    ctx.putImageData(last, 0, 0);
    setStrokeHistory((prev) => prev.slice(0, -1));
  };

  const clearDrawCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeHistory([]);
  };

  // Upload Signature Image with auto-transparency for white paper
  const handleSignatureImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // Auto-remove light/white paper background
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const brightness = (r + g + b) / 3;
          if (brightness > 220) {
            data[i + 3] = 0; // Transparent
          }
        }

        ctx.putImageData(imgData, 0, 0);
        setUploadedSigUrl(canvas.toDataURL('image/png'));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    if (e.target) e.target.value = '';
  };

  // Generate PNG Bytes from Active Signature Mode
  const getSignaturePngBytes = async (): Promise<Uint8Array | null> => {
    if (creationMode === 'draw') {
      const canvas = drawCanvasRef.current;
      if (!canvas) return null;

      // Check if canvas has strokes
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const hasDrawn = data.some((_, i) => i % 4 === 3 && data[i] > 10);
      if (!hasDrawn) return null;

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
          reader.readAsArrayBuffer(blob);
        }, 'image/png');
      });
    }

    if (creationMode === 'type') {
      if (!typedName.trim()) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 700;
      canvas.height = 200;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const fontObj = CURSIVE_FONTS.find((f) => f.id === selectedFont) || CURSIVE_FONTS[0];
      ctx.font = `${fontObj.weight} 72px ${fontObj.fontFamily}`;
      ctx.fillStyle = penColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(typedName.trim(), canvas.width / 2, canvas.height / 2);

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          const reader = new FileReader();
          reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
          reader.readAsArrayBuffer(blob);
        }, 'image/png');
      });
    }

    if (creationMode === 'upload') {
      if (!uploadedSigUrl) return null;
      const res = await fetch(uploadedSigUrl);
      const blob = await res.blob();
      const buffer = await blob.arrayBuffer();
      return new Uint8Array(buffer);
    }

    return null;
  };

  // Position Presets
  const applyPositionPreset = (preset: 'bottom-right' | 'bottom-left' | 'bottom-center' | 'top-right' | 'center') => {
    setSigPositionPreset(preset);
    let w = 28;
    let h = 12;
    if (signatureScale === 'small') { w = 22; h = 9; }
    if (signatureScale === 'large') { w = 36; h = 16; }

    switch (preset) {
      case 'bottom-right':
        setSigBox({ xPct: 100 - w - 6, yPct: 100 - h - 6, wPct: w, hPct: h });
        break;
      case 'bottom-left':
        setSigBox({ xPct: 6, yPct: 100 - h - 6, wPct: w, hPct: h });
        break;
      case 'bottom-center':
        setSigBox({ xPct: (100 - w) / 2, yPct: 100 - h - 6, wPct: w, hPct: h });
        break;
      case 'top-right':
        setSigBox({ xPct: 100 - w - 6, yPct: 6, wPct: w, hPct: h });
        break;
      case 'center':
        setSigBox({ xPct: (100 - w) / 2, yPct: (100 - h) / 2, wPct: w, hPct: h });
        break;
    }
  };

  const handleScaleChange = (scale: 'small' | 'medium' | 'large') => {
    setSignatureScale(scale);
    let w = 28;
    let h = 12;
    if (scale === 'small') { w = 22; h = 9; }
    if (scale === 'large') { w = 36; h = 16; }

    setSigBox((prev) => ({
      ...prev,
      wPct: w,
      hPct: h,
      xPct: Math.min(prev.xPct, 100 - w),
      yPct: Math.min(prev.yPct, 100 - h),
    }));
  };

  // Interactive Click on Document Page to Jump Signature Position
  const handlePageClickToPlace = (e: React.MouseEvent<HTMLDivElement>, isModal = false) => {
    if (dragState) return;
    const container = isModal ? modalPageContainerRef.current : pageContainerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPct = Math.max(0, Math.min(100 - sigBox.wPct, (clickX / rect.width) * 100 - (sigBox.wPct / 2)));
    const yPct = Math.max(0, Math.min(100 - sigBox.hPct, (clickY / rect.height) * 100 - (sigBox.hPct / 2)));

    setSigBox((prev) => ({
      ...prev,
      xPct: parseFloat(xPct.toFixed(1)),
      yPct: parseFloat(yPct.toFixed(1)),
    }));
  };

  // Dragging and Resizing Handlers
  const handleSigPointerDown = (e: React.PointerEvent, mode: 'move' | 'resize', isModal = false) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);

    setDragState({
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startBox: { ...sigBox },
      isModal,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const container = dragState.isModal ? modalPageContainerRef.current : pageContainerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const deltaXPct = ((e.clientX - dragState.startX) / rect.width) * 100;
    const deltaYPct = ((e.clientY - dragState.startY) / rect.height) * 100;

    if (dragState.mode === 'move') {
      const newX = Math.max(0, Math.min(100 - dragState.startBox.wPct, dragState.startBox.xPct + deltaXPct));
      const newY = Math.max(0, Math.min(100 - dragState.startBox.hPct, dragState.startBox.yPct + deltaYPct));
      setSigBox((prev) => ({
        ...prev,
        xPct: parseFloat(newX.toFixed(1)),
        yPct: parseFloat(newY.toFixed(1)),
      }));
    } else if (dragState.mode === 'resize') {
      const newW = Math.max(10, Math.min(80, dragState.startBox.wPct + deltaXPct));
      const newH = Math.max(4, Math.min(50, dragState.startBox.hPct + deltaYPct));
      setSigBox((prev) => ({
        ...prev,
        wPct: parseFloat(newW.toFixed(1)),
        hPct: parseFloat(newH.toFixed(1)),
      }));
    }
  };

  const handlePointerUp = () => {
    setDragState(null);
  };

  // Stamp Page Helper
  const stampPageWithSignature = (page: PDFPage, sigImage: PDFImage, box: SigBoxCoords) => {
    const { width: pWidth, height: pHeight } = page.getSize();
    const sigW = (box.wPct / 100) * pWidth;
    const sigH = (box.hPct / 100) * pHeight;
    const x = (box.xPct / 100) * pWidth;
    // PDF coordinate origin is bottom-left, box.yPct is top-relative
    const y = pHeight - ((box.yPct / 100) * pHeight) - sigH;

    page.drawImage(sigImage, {
      x,
      y,
      width: sigW,
      height: sigH,
    });
  };

  // Master Sign Execution
  const handleExecuteSign = async () => {
    if (pdfFiles.length === 0) {
      setError('Please upload at least one PDF document to sign.');
      return;
    }

    const signatureBytes = await getSignaturePngBytes();
    if (!signatureBytes) {
      setError('Please draw, type, or upload your signature before signing.');
      return;
    }

    setIsSigning(true);
    setError(null);
    setSignedResults([]);

    try {
      const filesToProcess = signScope === 'all' 
        ? pdfFiles 
        : pdfFiles.filter((f) => f.id === (activeFileId || pdfFiles[0]?.id));

      const results: SignedResultItem[] = [];

      for (let i = 0; i < filesToProcess.length; i++) {
        const item = filesToProcess[i];
        setSigningProgress(`Signing document ${i + 1} of ${filesToProcess.length}: ${item.name}...`);

        const buffer = await item.file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const totalPages = pdfDoc.getPageCount();
        const sigImage = await pdfDoc.embedPng(signatureBytes);

        let targetPages: number[] = [];
        if (pageScope === 'current') {
          targetPages = [Math.min(activePageNum - 1, totalPages - 1)];
        } else if (pageScope === 'first') {
          targetPages = [0];
        } else if (pageScope === 'last') {
          targetPages = [totalPages - 1];
        } else if (pageScope === 'all') {
          targetPages = Array.from({ length: totalPages }, (_, idx) => idx);
        }

        for (const pageIdx of targetPages) {
          const page = pdfDoc.getPage(pageIdx);
          stampPageWithSignature(page, sigImage, sigBox);

          // Add metadata text if checked
          if (includeDate || (includeName && signerNameLabel.trim())) {
            const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const { width: pWidth, height: pHeight } = page.getSize();
            const sigH = (sigBox.hPct / 100) * pHeight;
            const x = (sigBox.xPct / 100) * pWidth;
            let textY = pHeight - ((sigBox.yPct / 100) * pHeight) - sigH - 12;

            if (includeName && signerNameLabel.trim()) {
              page.drawText(`Digitally Signed by: ${signerNameLabel.trim()}`, {
                x,
                y: textY,
                size: 8,
                font,
                color: rgb(0.2, 0.25, 0.3),
              });
              textY -= 11;
            }

            if (includeDate) {
              const dateStr = new Date().toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
              page.drawText(`Date: ${dateStr}`, {
                x,
                y: textY,
                size: 8,
                font,
                color: rgb(0.3, 0.35, 0.4),
              });
            }
          }
        }

        const signedBytes = await pdfDoc.save();
        const blob = new Blob([signedBytes as any], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        results.push({
          id: item.id,
          originalName: item.name,
          signedName: `Signed-${item.name}`,
          url,
          size: blob.size,
        });
      }

      setSignedResults(results);
      if (isFullscreenOpen) setIsFullscreenOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to sign documents. Please try again.');
    } finally {
      setIsSigning(false);
      setSigningProgress('');
    }
  };

  // Download All as ZIP
  const handleDownloadAllZip = async () => {
    if (signedResults.length === 0) return;
    setIsZipping(true);

    try {
      const JSZip = await ensureJsZip();
      const zip = new JSZip();

      for (const item of signedResults) {
        const res = await fetch(item.url);
        const blob = await res.blob();
        zip.file(item.signedName, blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = zipUrl;
      a.download = `Signed-Documents-${Date.now()}.zip`;
      a.click();
      URL.revokeObjectURL(zipUrl);
    } catch (err) {
      console.error('Failed to create ZIP:', err);
      alert('Failed to generate ZIP archive. You can still download individual files below.');
    } finally {
      setIsZipping(false);
    }
  };

  // Reset Everything
  const handleResetAll = () => {
    setPdfFiles([]);
    setActiveFileId(null);
    setActivePageNum(1);
    clearDrawCanvas();
    setTypedName('');
    setUploadedSigUrl(null);
    setSignedResults([]);
    setError(null);
    setPageCanvasUrl(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Dynamic Font Preloads for Cursive Signatures */}
      <link 
        rel="stylesheet" 
        href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Dancing+Script:wght@600;700&family=Great+Vibes&family=Sacramento&display=swap" 
      />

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
          {(pdfFiles.length > 0 || strokeHistory.length > 0 || typedName || uploadedSigUrl) && (
            <button
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 text-xs font-bold transition-colors shadow-2xs"
              title="Clear all documents and signature"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          )}
          <ShareToolButton toolName="Sign PDF Document Free" slug="sign-pdf" />
        </div>
      </div>

      {/* Hero Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>DocuSign Free Alternative • 100% In-Browser Privacy • Zero Server Uploads</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Sign PDF Document Free
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-3xl">
          Draw, type, or upload your signature to sign contracts, agreements, and forms. Process single files or batch sign multiple documents in seconds with complete privacy.
        </p>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Step 1 Document Upload & Step 2 Signature Pad */}
        <div className="lg:col-span-7 space-y-6">
          {/* STEP 1: UPLOAD PDF DOCUMENT(S) */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs">
                  1
                </span>
                <h2 className="text-sm font-bold text-slate-900">Upload PDF Document(s)</h2>
              </div>
              {pdfFiles.length > 0 && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <Check className="w-3.5 h-3.5" />
                  <span>{pdfFiles.length} {pdfFiles.length === 1 ? 'file ready' : 'files ready'}</span>
                </span>
              )}
            </div>

            {pdfFiles.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/50 rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePdfUpload}
                  accept="application/pdf"
                  multiple
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-2xl bg-indigo-100/70 group-hover:bg-indigo-100 flex items-center justify-center text-indigo-600 transition-colors">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">Choose PDF Document or Drag & Drop</p>
                  <p className="text-xs text-slate-400 mt-0.5">Select single or multiple PDF contracts, forms, or lease agreements</p>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-indigo-600 shadow-2xs group-hover:border-indigo-300">
                  Browse Files
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {pdfFiles.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => {
                        setActiveFileId(doc.id);
                        setActivePageNum(1);
                      }}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                        doc.id === activePdfItem?.id
                          ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-400 shadow-xs'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 truncate min-w-0">
                        <FileText className={`w-5 h-5 shrink-0 ${doc.id === activePdfItem?.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-800 truncate">{doc.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {Math.round(doc.size / 1024)} KB • {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleRemoveFile(doc.id, e)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-white transition-colors"
                        title="Remove file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => extraFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 p-1 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add More PDF Files</span>
                  </button>
                  <input
                    type="file"
                    ref={extraFileInputRef}
                    onChange={handlePdfUpload}
                    accept="application/pdf"
                    multiple
                    className="hidden"
                  />
                  <span className="text-[11px] text-slate-400">
                    Active: {activePdfItem?.name || ''}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: CREATE YOUR SIGNATURE */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs shrink-0">
                  2
                </span>
                <h2 className="text-sm font-bold text-slate-900">Create Your Signature</h2>
              </div>

              {/* Mode Switcher */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold max-w-full">
                <button
                  type="button"
                  onClick={() => setCreationMode('draw')}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg flex items-center gap-1 transition-all ${
                    creationMode === 'draw'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Draw</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreationMode('type')}
                  className={`px-3 py-1 rounded-lg flex items-center gap-1 transition-all ${
                    creationMode === 'type'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Type</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreationMode('upload')}
                  className={`px-3 py-1 rounded-lg flex items-center gap-1 transition-all ${
                    creationMode === 'upload'
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              </div>
            </div>

            {/* DRAW MODE */}
            {creationMode === 'draw' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Ink:</span>
                    <button
                      type="button"
                      onClick={() => setPenColor('#0f172a')}
                      className={`w-5 h-5 rounded-full bg-slate-900 border-2 transition-transform ${penColor === '#0f172a' ? 'scale-125 border-indigo-500 ring-2 ring-indigo-200' : 'border-transparent'}`}
                      title="Black Ink"
                    />
                    <button
                      type="button"
                      onClick={() => setPenColor('#1d4ed8')}
                      className={`w-5 h-5 rounded-full bg-blue-700 border-2 transition-transform ${penColor === '#1d4ed8' ? 'scale-125 border-indigo-500 ring-2 ring-indigo-200' : 'border-transparent'}`}
                      title="Blue Ink"
                    />
                    <button
                      type="button"
                      onClick={() => setPenColor('#dc2626')}
                      className={`w-5 h-5 rounded-full bg-red-600 border-2 transition-transform ${penColor === '#dc2626' ? 'scale-125 border-indigo-500 ring-2 ring-indigo-200' : 'border-transparent'}`}
                      title="Red Ink"
                    />
                    <button
                      type="button"
                      onClick={() => setPenColor('#059669')}
                      className={`w-5 h-5 rounded-full bg-emerald-600 border-2 transition-transform ${penColor === '#059669' ? 'scale-125 border-indigo-500 ring-2 ring-indigo-200' : 'border-transparent'}`}
                      title="Emerald Ink"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={undoLastStroke}
                      disabled={strokeHistory.length === 0}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 disabled:opacity-30"
                      title="Undo last stroke"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearDrawCanvas}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear Pad</span>
                    </button>
                  </div>
                </div>

                <div className="border border-slate-300 rounded-2xl bg-slate-50/80 overflow-hidden relative cursor-crosshair shadow-inner">
                  <canvas
                    ref={drawCanvasRef}
                    width={640}
                    height={180}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-44 touch-none block"
                  />
                  <div className="absolute bottom-2 right-3 pointer-events-none text-[11px] text-slate-400 font-mono">
                    Sign inside the box with mouse or finger
                  </div>
                </div>
              </div>
            )}

            {/* TYPE MODE */}
            {creationMode === 'type' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Type your full name:
                  </label>
                  <input
                    type="text"
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="e.g. Johnathan Doe"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">Choose Font Style:</label>
                  <div className="grid grid-cols-2 gap-2">
                    {CURSIVE_FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFont(f.id)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          selectedFont === f.id
                            ? 'border-indigo-600 bg-indigo-50/50 shadow-2xs'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{f.name}</p>
                        <p
                          style={{ fontFamily: f.fontFamily, color: penColor }}
                          className="text-2xl pt-1 truncate"
                        >
                          {typedName || 'Signature'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* UPLOAD MODE */}
            {creationMode === 'upload' && (
              <div className="space-y-3">
                {!uploadedSigUrl ? (
                  <div
                    onClick={() => sigUploadInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/60 hover:bg-indigo-50/20 transition-all flex flex-col items-center justify-center gap-2"
                  >
                    <input
                      type="file"
                      ref={sigUploadInputRef}
                      onChange={handleSignatureImageUpload}
                      accept="image/png, image/jpeg, image/webp"
                      className="hidden"
                    />
                    <ImageIcon className="w-8 h-8 text-indigo-500" />
                    <p className="text-xs font-bold text-slate-700">Upload signature photo or scan</p>
                    <p className="text-[11px] text-slate-400">White background is automatically removed for clean stamping</p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-2xs">
                      <img src={uploadedSigUrl} alt="Uploaded signature" className="h-12 w-auto object-contain" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedSigUrl(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
                    >
                      Replace Signature
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Document Page Placement & Live Viewer */}
          {activePdfItem && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Move className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Live Document Placement Preview
                  </h3>
                </div>

                {/* Page Navigation */}
                {activeFileTotalPages > 1 && (
                  <div className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-xl text-xs font-bold text-slate-700">
                    <button
                      type="button"
                      disabled={activePageNum <= 1}
                      onClick={() => setActivePageNum((p) => Math.max(1, p - 1))}
                      className="p-1 rounded hover:bg-white disabled:opacity-30"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span>Page {activePageNum} of {activeFileTotalPages}</span>
                    <button
                      type="button"
                      disabled={activePageNum >= activeFileTotalPages}
                      onClick={() => setActivePageNum((p) => Math.min(activeFileTotalPages, p + 1))}
                      className="p-1 rounded hover:bg-white disabled:opacity-30"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-500">
                Click anywhere on the document below to jump signature position, or drag the blue signature box directly.
              </p>

              {/* Document Canvas Preview with Signature Stamp Box */}
              <div
                ref={pageContainerRef}
                onClick={(e) => handlePageClickToPlace(e, false)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="relative border border-slate-300 rounded-2xl overflow-hidden bg-slate-100 select-none touch-none shadow-inner max-h-[500px] flex items-center justify-center cursor-crosshair"
              >
                {pageCanvasUrl ? (
                  <div className="relative w-full flex items-center justify-center p-2">
                    <img
                      src={pageCanvasUrl}
                      alt="PDF Page Preview"
                      draggable={false}
                      className="max-h-[460px] w-auto h-auto object-contain shadow-md rounded pointer-events-none select-none"
                    />

                    {/* Interactive Draggable Signature Stamp */}
                    <div
                      style={{
                        left: `${sigBox.xPct}%`,
                        top: `${sigBox.yPct}%`,
                        width: `${sigBox.wPct}%`,
                        height: `${sigBox.hPct}%`,
                      }}
                      onPointerDown={(e) => handleSigPointerDown(e, 'move', false)}
                      className="absolute border-2 border-indigo-600 bg-indigo-500/25 rounded-md cursor-grab active:cursor-grabbing select-none touch-none flex items-center justify-center shadow-lg ring-2 ring-indigo-400/50"
                    >
                      <div className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-bold pointer-events-none shadow-2xs">
                        ✍️ Signature
                      </div>

                      {/* Corner Resize Handle */}
                      <div
                        onPointerDown={(e) => handleSigPointerDown(e, 'resize', false)}
                        className="absolute bottom-0 right-0 w-6 h-6 bg-indigo-600 border border-white rounded-tl cursor-se-resize flex items-center justify-center text-white shadow-xs touch-none"
                        title="Drag to resize signature"
                      >
                        <div className="w-1.5 h-1.5 border-r-2 border-b-2 border-white" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    {isRenderingPage ? 'Rendering document page...' : 'Document preview loading...'}
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Placement Options & Master Sign Action */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Placement & Options</span>
            </h2>

            {/* Quick Stamp Position Presets */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Quick Stamp Position:
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'bottom-right', label: 'Bottom Right' },
                  { id: 'bottom-center', label: 'Center' },
                  { id: 'bottom-left', label: 'Bottom Left' },
                ].map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => applyPositionPreset(pos.id as any)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                      sigPositionPreset === pos.id
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Signature Size */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Signature Size:
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['small', 'medium', 'large'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleScaleChange(s)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs capitalize font-bold border transition-all ${
                      signatureScale === s
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Page Scope */}
            {activeFileTotalPages > 1 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Sign On Page(s):
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPageScope('current')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border text-left transition-all ${
                      pageScope === 'current'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Current (Page {activePageNum})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageScope('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border text-left transition-all ${
                      pageScope === 'all'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    All {activeFileTotalPages} Pages
                  </button>
                </div>
              </div>
            )}

            {/* Multi-File Scope */}
            {pdfFiles.length > 1 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700 block">
                  Batch Scope:
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSignScope('current')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-all ${
                      signScope === 'current'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Current File Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignScope('all')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-all ${
                      signScope === 'all'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    All {pdfFiles.length} Files (Batch)
                  </button>
                </div>
              </div>
            )}

            {/* Additional Metadata Checkboxes */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeDate}
                  onChange={(e) => setIncludeDate(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span>Add Timestamp Date Stamp</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeName}
                  onChange={(e) => setIncludeName(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <span>Add Signer Name Label</span>
              </label>

              {includeName && (
                <input
                  type="text"
                  placeholder="Enter signer legal name"
                  value={signerNameLabel}
                  onChange={(e) => setSignerNameLabel(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              )}
            </div>

            {/* Primary Action Button */}
            <div className="pt-3">
              <button
                type="button"
                onClick={handleExecuteSign}
                disabled={isSigning || pdfFiles.length === 0}
                className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all active:scale-98"
              >
                {isSigning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{signingProgress || 'Signing Document...'}</span>
                  </>
                ) : (
                  <>
                    <PenTool className="w-4 h-4" />
                    <span>
                      {signScope === 'all' && pdfFiles.length > 1
                        ? `Sign & Save All (${pdfFiles.length}) PDFs`
                        : 'Sign & Save PDF'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Download Results Card */}
            {signedResults.length > 0 && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-900">
                      Successfully Signed ({signedResults.length})
                    </span>
                  </div>
                  {signedResults.length > 1 && (
                    <button
                      type="button"
                      onClick={handleDownloadAllZip}
                      disabled={isZipping}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{isZipping ? 'Zipping...' : 'Download All (ZIP)'}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {signedResults.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-emerald-200 text-xs shadow-2xs"
                    >
                      <span className="truncate font-semibold text-slate-800 max-w-[180px]">
                        {item.signedName}
                      </span>
                      <a
                        href={item.url}
                        download={item.signedName}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </div>
                  ))}
                </div>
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
