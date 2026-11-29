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
  Undo2,
  SlidersHorizontal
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

interface SignatureBox {
  xPct: number; // 0 to 100%
  yPct: number; // 0 to 100%
  wPct: number; // 5 to 70%
  hPct: number; // 3 to 45%
}

interface StrokePoint {
  x: number;
  y: number;
}

type Stroke = StrokePoint[];

export default function SignPdfPage() {
  // Document Queue (Single or Multi-Files)
  const [pdfFiles, setPdfFiles] = useState<UploadedPdfItem[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [activePageNum, setActivePageNum] = useState<number>(1);
  const [isRenderingPdf, setIsRenderingPdf] = useState<boolean>(false);
  const [pageAspect, setPageAspect] = useState<number>(0.707); // Default A4 aspect ratio (595 / 842)

  // Scope: Sign Current or All Files
  const [signScope, setSignScope] = useState<'current' | 'all'>('current');
  const [pageScope, setPageScope] = useState<'current' | 'first' | 'last' | 'all'>('current');

  // Signature Creation Mode: Draw, Type, Upload
  const [signatureMode, setSignatureMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedName, setTypedName] = useState<string>('');
  const [typedFont, setTypedFont] = useState<string>('Caveat');
  const [penColor, setPenColor] = useState<string>('#0f172a'); // Black default
  const [penWidth, setPenWidth] = useState<number>(2.5);
  const [uploadedSigUrl, setUploadedSigUrl] = useState<string | null>(null);
  const [isRemovingBg, setIsRemovingBg] = useState<boolean>(true);

  // Stroke history for Draw mode (Undo capability)
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const currentStrokeRef = useRef<Stroke>([]);

  // Metadata toggles
  const [includeDate, setIncludeDate] = useState<boolean>(false);
  const [includeName, setIncludeName] = useState<boolean>(false);
  const [signerNameLabel, setSignerNameLabel] = useState<string>('');

  // Interactive Signature Placement Box (Percentage coordinates of document page)
  const [sigBox, setSigBox] = useState<SignatureBox>({
    xPct: 62,
    yPct: 82,
    wPct: 28,
    hPct: 11,
  });

  // Zoom Level for Document Viewer (75% to 200%)
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'controls' | 'preview'>('controls');

  // Generated Signature Image data URL (for live WYSIWYG overlay)
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  // Processing & Export State
  const [isSigning, setIsSigning] = useState<boolean>(false);
  const [signingProgress, setSigningProgress] = useState<string>('');
  const [signedResults, setSignedResults] = useState<SignedResultItem[]>([]);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Active Left Sidebar Tab (Documents, Signature Studio, Placement & Export)
  const [activeTab, setActiveTab] = useState<'docs' | 'signature' | 'options'>('signature');

  // Refs
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sigImageInputRef = useRef<HTMLInputElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const pageCanvasRef = useRef<HTMLCanvasElement>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement>(null);
  const modalPageContainerRef = useRef<HTMLDivElement>(null);

  // Dragging & Resizing State for Interactive Overlay
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize' | null;
    startX: number;
    startY: number;
    startBox: SignatureBox;
    isModal?: boolean;
  } | null>(null);

  // Dynamically load PDF.js from CDN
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

  // Dynamically load JSZip for batch downloads
  const ensureJsZip = async (): Promise<any> => {
    if (typeof window !== 'undefined' && window.JSZip) {
      return window.JSZip;
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      script.onload = () => resolve(window.JSZip);
      script.onerror = () => reject(new Error('Failed to load JSZip from CDN'));
      document.head.appendChild(script);
    });
  };

  // Redraw strokes on the drawing canvas
  const redrawStrokes = useCallback((strokesList: Stroke[], ctx: CanvasRenderingContext2D) => {
    const canvas = ctx.canvas;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;

    for (const stroke of strokesList) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      ctx.stroke();
    }
  }, [penColor, penWidth]);

  // Handle Draw Pad Events with smooth stroke tracking
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    isDrawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    currentStrokeRef.current = [{ x, y }];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    currentStrokeRef.current.push({ x, y });
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      if (currentStrokeRef.current.length > 0) {
        setStrokes((prev) => [...prev, [...currentStrokeRef.current]]);
        currentStrokeRef.current = [];
      }
    }
  };

  // Undo last stroke
  const undoLastStroke = () => {
    if (strokes.length === 0) return;
    const updated = strokes.slice(0, -1);
    setStrokes(updated);
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) redrawStrokes(updated, ctx);
    }
  };

  // Clear draw pad completely
  const clearDrawPad = () => {
    setStrokes([]);
    currentStrokeRef.current = [];
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Redraw when pen color or width changes
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) redrawStrokes(strokes, ctx);
  }, [penColor, penWidth, strokes, redrawStrokes]);

  // Upload signature image with optional white paper transparency filter
  const handleSignatureImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);

        if (isRemovingBg) {
          const imgData = ctx.getImageData(0, 0, c.width, c.height);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            // Filter white/light paper background
            if (r > 200 && g > 200 && b > 200) {
              d[i + 3] = 0;
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }
        setUploadedSigUrl(c.toDataURL('image/png'));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Generate Composite Signature PNG Data URL
  const generateCompositeSignatureDataUrl = useCallback(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 600;
    offscreen.height = 240;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, offscreen.width, offscreen.height);
    const sigHeight = includeDate || includeName ? 160 : 220;

    if (signatureMode === 'type') {
      if (!typedName.trim()) {
        setSignatureDataUrl(null);
        return;
      }
      ctx.fillStyle = penColor;
      ctx.font = `italic 64px "${typedFont}", "Caveat", "Dancing Script", cursive, serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(typedName.trim(), offscreen.width / 2, sigHeight / 2);
    } else if (signatureMode === 'draw') {
      if (strokes.length === 0) {
        setSignatureDataUrl(null);
        return;
      }
      const drawCanvas = drawCanvasRef.current;
      if (drawCanvas) {
        ctx.drawImage(drawCanvas, 0, 0, offscreen.width, sigHeight);
      }
    } else if (signatureMode === 'upload') {
      if (!uploadedSigUrl) {
        setSignatureDataUrl(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 40, 10, offscreen.width - 80, sigHeight - 20);
        renderMetaText(ctx, offscreen.width);
        setSignatureDataUrl(offscreen.toDataURL('image/png'));
      };
      img.src = uploadedSigUrl;
      return;
    }

    renderMetaText(ctx, offscreen.width);
    setSignatureDataUrl(offscreen.toDataURL('image/png'));
  }, [signatureMode, typedName, typedFont, penColor, uploadedSigUrl, includeDate, includeName, signerNameLabel, strokes]);

  const renderMetaText = (ctx: CanvasRenderingContext2D, width: number) => {
    if (!includeDate && !includeName) return;

    const parts: string[] = [];
    if (includeName && (signerNameLabel || typedName)) {
      parts.push(`Digitally Signed by: ${signerNameLabel || typedName}`);
    }
    if (includeDate) {
      const dateStr = new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      parts.push(`Date: ${dateStr}`);
    }

    ctx.fillStyle = '#475569'; // Slate 600
    ctx.font = 'bold 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(parts.join('  •  '), width / 2, 230);
  };

  useEffect(() => {
    generateCompositeSignatureDataUrl();
  }, [generateCompositeSignatureDataUrl]);

  // Handle Multi-PDF Upload
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setError(null);
    setSignedResults([]);

    try {
      const newItems: UploadedPdfItem[] = [];
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        newItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          file,
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount(),
        });
      }

      setPdfFiles((prev) => [...prev, ...newItems]);
      if (!activeFileId && newItems.length > 0) {
        setActiveFileId(newItems[0].id);
        setActivePageNum(1);
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not open one or more PDF files. Please verify files are not corrupted or encrypted.');
    }
  };

  const removeFile = (id: string) => {
    setPdfFiles((prev) => {
      const filtered = prev.filter((f) => f.id !== id);
      if (activeFileId === id) {
        setActiveFileId(filtered.length > 0 ? filtered[0].id : null);
        setActivePageNum(1);
      }
      return filtered;
    });
  };

  // Reset Everything
  const handleResetAll = () => {
    setPdfFiles([]);
    setActiveFileId(null);
    setActivePageNum(1);
    clearDrawPad();
    setTypedName('');
    setUploadedSigUrl(null);
    setIncludeDate(false);
    setIncludeName(false);
    setSignerNameLabel('');
    setSignedResults([]);
    setError(null);
    setZoomLevel(100);
    setSigBox({ xPct: 62, yPct: 82, wPct: 28, hPct: 11 });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (sigImageInputRef.current) sigImageInputRef.current.value = '';
  };

  // Reset Signature Position to Default
  const handleResetPosition = () => {
    setSigBox({ xPct: 62, yPct: 82, wPct: 28, hPct: 11 });
  };

  const activePdfItem = pdfFiles.find((f) => f.id === activeFileId) || null;

  // Render Page on Canvas
  const renderPdfPageToCanvas = useCallback(async (canvas: HTMLCanvasElement | null) => {
    if (!canvas || !activePdfItem) return;
    setIsRenderingPdf(true);

    try {
      const pdfjs = await ensurePdfJs();
      const buffer = await activePdfItem.file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: buffer });
      const pdf = await loadingTask.promise;

      const safePageNum = Math.min(Math.max(activePageNum, 1), pdf.numPages);
      const page = await pdf.getPage(safePageNum);

      const viewport = page.getViewport({ scale: 2.0 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      setPageAspect(viewport.width / viewport.height);
    } catch (err) {
      console.error('Error rendering page:', err);
    } finally {
      setIsRenderingPdf(false);
    }
  }, [activePdfItem, activePageNum]);

  useEffect(() => {
    renderPdfPageToCanvas(pageCanvasRef.current);
    if (isFullscreenModalOpen) {
      renderPdfPageToCanvas(modalCanvasRef.current);
    }
  }, [renderPdfPageToCanvas, isFullscreenModalOpen]);

  // Click on Page to Jump Signature Position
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

  // Direct Drag & Resize Handlers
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
      const newW = Math.max(8, Math.min(75, dragState.startBox.wPct + deltaXPct));
      const newH = Math.max(3, Math.min(45, dragState.startBox.hPct + deltaYPct));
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

  // Placement Presets
  const applyPlacementPreset = (pos: 'bottom-right' | 'bottom-center' | 'bottom-left' | 'top-right' | 'center') => {
    switch (pos) {
      case 'bottom-right':
        setSigBox((prev) => ({ ...prev, xPct: 62, yPct: 82 }));
        break;
      case 'bottom-center':
        setSigBox((prev) => ({ ...prev, xPct: 36, yPct: 82 }));
        break;
      case 'bottom-left':
        setSigBox((prev) => ({ ...prev, xPct: 8, yPct: 82 }));
        break;
      case 'top-right':
        setSigBox((prev) => ({ ...prev, xPct: 62, yPct: 8 }));
        break;
      case 'center':
        setSigBox((prev) => ({ ...prev, xPct: 36, yPct: 45 }));
        break;
    }
  };

  // Convert composite signature data URL to PNG Uint8Array for pdf-lib
  const getSignaturePngBytes = async (): Promise<Uint8Array | null> => {
    if (!signatureDataUrl) return null;
    const res = await fetch(signatureDataUrl);
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  };

  // Stamp page in pdf-lib using WYSIWYG proportional coordinates
  const stampPageWithSignature = (
    page: PDFPage,
    sigImage: PDFImage,
    box: SignatureBox
  ) => {
    const { width: pWidth, height: pHeight } = page.getSize();
    const pdfW = (box.wPct / 100) * pWidth;
    const pdfH = (box.hPct / 100) * pHeight;
    const pdfX = (box.xPct / 100) * pWidth;
    // PDF origin (0, 0) is at bottom-left: Invert Y coordinate
    const pdfY = pHeight - ((box.yPct / 100) * pHeight) - pdfH;

    page.drawImage(sigImage, {
      x: Math.max(0, pdfX),
      y: Math.max(0, pdfY),
      width: pdfW,
      height: pdfH,
    });
  };

  // Sign Single or Multiple Files
  const handleSignDocuments = async () => {
    if (pdfFiles.length === 0) {
      setError('Please upload at least one PDF file to sign.');
      return;
    }

    const signatureBytes = await getSignaturePngBytes();
    if (!signatureBytes) {
      setError('Please create your signature first by drawing, typing, or uploading.');
      return;
    }

    setIsSigning(true);
    setError(null);
    setSignedResults([]);

    try {
      const filesToProcess = signScope === 'all' 
        ? pdfFiles 
        : pdfFiles.filter((f) => f.id === activeFileId);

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
      if (isFullscreenModalOpen) setIsFullscreenModalOpen(false);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Dynamic Font Preloads for Cursive Signatures */}
      <link 
        rel="stylesheet" 
        href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Dancing+Script:wght@600;700&family=Great+Vibes&family=Sacramento&display=swap" 
      />

      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-6">
        <Link 
          href="/#tools" 
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <div className="flex items-center gap-2">
          {(pdfFiles.length > 0 || signatureDataUrl) && (
            <button
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 text-xs font-bold transition-colors shadow-2xs"
              title="Clear all files and reset signature"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          )}
          <ShareToolButton toolName="Sign PDF Document Free" slug="sign-pdf" />
        </div>
      </div>

      {/* Hero Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>100% In-Browser Privacy • Multi-File Support • Zero Server Uploads</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Sign PDF Document Free
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-3xl">
          Full freedom to sign single or multiple documents. Click anywhere to place, drag to align, resize freely, or batch sign all files in one click.
        </p>
      </div>

      {/* Mobile-Only Segmented Switcher (Controls vs Document View) */}
      <div className="lg:hidden flex items-center p-1 bg-slate-100 rounded-2xl mb-6 border border-slate-200/80 text-xs font-bold shadow-2xs">
        <button
          onClick={() => setMobileView('controls')}
          className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            mobileView === 'controls'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <PenTool className="w-3.5 h-3.5" />
          <span>1. Signature & Files</span>
        </button>
        <button
          onClick={() => setMobileView('preview')}
          className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
            mobileView === 'preview'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Move className="w-3.5 h-3.5" />
          <span>2. Place on Document</span>
        </button>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-20 lg:pb-0">
        {/* Left Column (5 Cols): Clean Tabbed Control Center */}
        <div className={`lg:col-span-5 space-y-6 ${mobileView === 'controls' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-5">
            {/* Navigation Tabs (Documents, Signature, Scope) */}
            <div className="flex items-center gap-1 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80 text-xs font-bold">
              <button
                onClick={() => setActiveTab('docs')}
                className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'docs'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileStack className="w-3.5 h-3.5" />
                <span>Files ({pdfFiles.length})</span>
              </button>
              <button
                onClick={() => setActiveTab('signature')}
                className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'signature'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Signature</span>
              </button>
              <button
                onClick={() => setActiveTab('options')}
                className={`flex-1 py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === 'options'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Scope & Export</span>
              </button>
            </div>

            {/* TAB 1: DOCUMENTS (Single or Multi-file) */}
            {activeTab === 'docs' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Uploaded PDF Documents
                  </h3>
                  {pdfFiles.length > 0 && (
                    <button
                      onClick={() => setPdfFiles([])}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Remove All
                    </button>
                  )}
                </div>

                {/* Upload Box */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/50 rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5 group"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handlePdfUpload} 
                    accept="application/pdf" 
                    multiple
                    className="hidden" 
                  />
                  <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    {pdfFiles.length === 0 ? 'Click or Drag & Drop PDF(s)' : '+ Add More PDF Documents'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Select 1 file or multiple files to batch sign
                  </p>
                </div>

                {/* File List */}
                {pdfFiles.length > 0 ? (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {pdfFiles.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          setActiveFileId(item.id);
                          setActivePageNum(1);
                        }}
                        className={`flex items-center justify-between p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                          item.id === activeFileId
                            ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold shadow-2xs'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3 truncate">
                          <FileText className={`w-5 h-5 shrink-0 ${item.id === activeFileId ? 'text-indigo-600' : 'text-slate-400'}`} />
                          <div className="truncate">
                            <p className="truncate font-bold">{item.name}</p>
                            <p className="text-[10px] text-slate-400 font-normal">
                              {Math.round(item.size / 1024)} KB • {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.id === activeFileId && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-indigo-600 text-white">
                              Previewing
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(item.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-center text-slate-400 py-3">
                    No documents uploaded yet. Add a PDF to begin signing.
                  </p>
                )}

                {pdfFiles.length > 0 && (
                  <div className="pt-2">
                    <button
                      onClick={() => setActiveTab('signature')}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>Proceed to Signature</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SIGNATURE STUDIO (Draw, Type, Upload) */}
            {activeTab === 'signature' && (
              <div className="space-y-4 animate-fade-in">
                {/* Mode Selector */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Signature Creation
                  </h3>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                    <button
                      onClick={() => setSignatureMode('draw')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        signatureMode === 'draw' ? 'bg-white text-indigo-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ✍️ Draw
                    </button>
                    <button
                      onClick={() => setSignatureMode('type')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        signatureMode === 'type' ? 'bg-white text-indigo-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ⌨️ Type
                    </button>
                    <button
                      onClick={() => setSignatureMode('upload')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        signatureMode === 'upload' ? 'bg-white text-indigo-700 shadow-2xs font-extrabold' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🖼️ Upload
                    </button>
                  </div>
                </div>

                {/* MODE 1: DRAW */}
                {signatureMode === 'draw' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-500">Ink Color:</span>
                        {[
                          { hex: '#0f172a', name: 'Black' },
                          { hex: '#1d4ed8', name: 'Navy Blue' },
                          { hex: '#2563eb', name: 'Royal Blue' },
                          { hex: '#dc2626', name: 'Red' },
                          { hex: '#059669', name: 'Green' },
                        ].map((c) => (
                          <button
                            key={c.hex}
                            onClick={() => setPenColor(c.hex)}
                            style={{ backgroundColor: c.hex }}
                            className={`w-5 h-5 rounded-full border-2 transition-transform ${
                              penColor === c.hex ? 'scale-125 border-indigo-500 shadow-xs' : 'border-transparent'
                            }`}
                            title={c.name}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={undoLastStroke}
                          disabled={strokes.length === 0}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800 disabled:opacity-30 transition-colors"
                          title="Undo last stroke"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Undo</span>
                        </button>
                        <button
                          onClick={clearDrawPad}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-rose-600 transition-colors"
                          title="Clear drawing canvas"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Clear</span>
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-300 rounded-2xl bg-slate-50/70 overflow-hidden relative cursor-crosshair shadow-inner">
                      <canvas
                        ref={drawCanvasRef}
                        width={600}
                        height={180}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-40 touch-none block"
                      />
                      <div className="absolute bottom-2 right-3 pointer-events-none text-[10px] text-slate-400 font-mono">
                        Sign inside the pad
                      </div>
                    </div>
                  </div>
                )}

                {/* MODE 2: TYPE */}
                {signatureMode === 'type' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Type Your Legal Name:
                      </label>
                      <input
                        type="text"
                        value={typedName}
                        onChange={(e) => setTypedName(e.target.value)}
                        placeholder="e.g. Deepu Kumar"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Select Calligraphy Font:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { name: 'Caveat', label: 'Casual Script' },
                          { name: 'Dancing Script', label: 'Formal Calligraphy' },
                          { name: 'Great Vibes', label: 'Elegant Flourish' },
                          { name: 'Sacramento', label: 'Classic Signature' },
                        ].map((font) => (
                          <button
                            key={font.name}
                            onClick={() => setTypedFont(font.name)}
                            className={`p-2 rounded-xl border text-xs text-left transition-all ${
                              typedFont === font.name 
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold shadow-2xs' 
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <p className="text-[10px] text-slate-400">{font.label}</p>
                            <p style={{ fontFamily: font.name, fontStyle: 'italic' }} className="text-base truncate">
                              {typedName || 'Deepu Kumar'}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] font-bold text-slate-500">Color:</span>
                      {[
                        { hex: '#0f172a', name: 'Black' },
                        { hex: '#1d4ed8', name: 'Navy Blue' },
                        { hex: '#2563eb', name: 'Royal Blue' },
                        { hex: '#dc2626', name: 'Red' },
                        { hex: '#059669', name: 'Green' },
                      ].map((c) => (
                        <button
                          key={c.hex}
                          onClick={() => setPenColor(c.hex)}
                          style={{ backgroundColor: c.hex }}
                          className={`w-5 h-5 rounded-full border-2 transition-transform ${
                            penColor === c.hex ? 'scale-125 border-indigo-500 shadow-xs' : 'border-transparent'
                          }`}
                          title={c.name}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* MODE 3: UPLOAD */}
                {signatureMode === 'upload' && (
                  <div className="space-y-3">
                    <div
                      onClick={() => sigImageInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl p-4 text-center cursor-pointer bg-slate-50/60 hover:bg-indigo-50/20 transition-all"
                    >
                      <input
                        type="file"
                        ref={sigImageInputRef}
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleSignatureImageUpload}
                        className="hidden"
                      />
                      <ImageIcon className="w-7 h-7 text-indigo-600 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-slate-800">
                        {uploadedSigUrl ? 'Change Signature Image' : 'Upload Signature Photo / Scan'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        PNG or JPG • Automatic paper transparency applied
                      </p>
                    </div>

                    {uploadedSigUrl && (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <img src={uploadedSigUrl} alt="Signature Preview" className="max-h-12 max-w-[180px] object-contain" />
                        <button
                          onClick={() => setUploadedSigUrl(null)}
                          className="text-xs text-rose-600 font-bold hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Metadata Toggles */}
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <label className="flex items-center justify-between cursor-pointer py-1">
                    <span className="text-slate-700 font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Add Timestamp Date Stamp</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={includeDate}
                      onChange={(e) => setIncludeDate(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer py-1">
                    <span className="text-slate-700 font-medium flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Add Signer Name Label</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={includeName}
                      onChange={(e) => setIncludeName(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  {includeName && (
                    <input
                      type="text"
                      placeholder="Signer Legal Name (e.g. Deepu Kumar)"
                      value={signerNameLabel}
                      onChange={(e) => setSignerNameLabel(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium bg-slate-50 focus:bg-white"
                    />
                  )}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setActiveTab('options')}
                    className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-600/20"
                  >
                    <span>Next: Select Scope & Sign</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: SCOPE & EXPORT */}
            {activeTab === 'options' && (
              <div className="space-y-4 animate-fade-in">
                <div className="pb-2 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Signing Scope & Execution
                  </h3>
                </div>

                {/* Scope Selection */}
                {pdfFiles.length > 1 && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600">Apply Signature To:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSignScope('current')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition-all ${
                          signScope === 'current'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        Current Document Only
                      </button>
                      <button
                        onClick={() => setSignScope('all')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition-all ${
                          signScope === 'all'
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        All {pdfFiles.length} Documents (Batch)
                      </button>
                    </div>
                  </div>
                )}

                {/* Page Target Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">Target Page(s):</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'current', label: 'Current' },
                      { id: 'first', label: 'First' },
                      { id: 'last', label: 'Last Page' },
                      { id: 'all', label: 'All Pages' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setPageScope(p.id as any)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold border text-center transition-all ${
                          pageScope === p.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-2xs'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Execute Button */}
                <button
                  disabled={pdfFiles.length === 0 || !signatureDataUrl || isSigning}
                  onClick={handleSignDocuments}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 shadow-md shadow-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {isSigning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{signingProgress || 'Signing Documents...'}</span>
                    </>
                  ) : (
                    <>
                      <PenTool className="w-4 h-4" />
                      <span>
                        {signScope === 'all' && pdfFiles.length > 1
                          ? `Sign All ${pdfFiles.length} Documents`
                          : 'Sign & Download PDF'}
                      </span>
                    </>
                  )}
                </button>

                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Signed Results & Downloads */}
                {signedResults.length > 0 && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>{signedResults.length} Document(s) Signed!</span>
                      </span>
                      {signedResults.length > 1 && (
                        <button
                          onClick={handleDownloadAllZip}
                          disabled={isZipping}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          <span>{isZipping ? 'Zipping...' : 'Download ZIP'}</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {signedResults.map((res) => (
                        <div
                          key={res.id}
                          className="flex items-center justify-between p-2 rounded-xl bg-white border border-emerald-200 text-xs"
                        >
                          <span className="truncate font-semibold text-slate-800 max-w-[200px]">
                            {res.signedName}
                          </span>
                          <a
                            href={res.url}
                            download={res.signedName}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition-colors"
                          >
                            <Download className="w-3 h-3" />
                            <span>Download</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (7 Cols): Interactive Visual PDF Workspace */}
        <div className={`lg:col-span-7 space-y-4 ${mobileView === 'preview' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-md">
            {/* Top Workspace Toolbar (Page Navigator, Zoom Controls, Reset Position, Fullscreen) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Move className="w-4 h-4 text-indigo-600" />
                  <span>Document Preview</span>
                </span>
                {activePdfItem && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 max-w-[150px] truncate">
                    {activePdfItem.name}
                  </span>
                )}
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Page Selector */}
                {activePdfItem && activePdfItem.pageCount > 1 && (
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                    <button
                      disabled={activePageNum <= 1}
                      onClick={() => setActivePageNum((p) => Math.max(1, p - 1))}
                      className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 transition-colors"
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-[11px] px-1.5 text-slate-700">
                      {activePageNum} / {activePdfItem.pageCount}
                    </span>
                    <button
                      disabled={activePageNum >= activePdfItem.pageCount}
                      onClick={() => setActivePageNum((p) => Math.min(activePdfItem.pageCount, p + 1))}
                      className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 transition-colors"
                      title="Next Page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Zoom Controls */}
                <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl text-xs">
                  <button
                    disabled={zoomLevel <= 75}
                    onClick={() => setZoomLevel((z) => Math.max(75, z - 15))}
                    className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 transition-colors"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setZoomLevel(100)}
                    className="font-mono text-[10px] font-bold px-1.5 text-slate-600 hover:text-indigo-600"
                    title="Reset Zoom to 100%"
                  >
                    {zoomLevel}%
                  </button>
                  <button
                    disabled={zoomLevel >= 180}
                    onClick={() => setZoomLevel((z) => Math.min(180, z + 15))}
                    className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30 transition-colors"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Reset Position Button */}
                <button
                  onClick={handleResetPosition}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs"
                  title="Reset signature position to bottom right"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset Pos</span>
                </button>

                {/* Fullscreen Modal Toggle */}
                {activePdfItem && (
                  <button
                    onClick={() => setIsFullscreenModalOpen(true)}
                    className="p-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors shadow-2xs"
                    title="Open Fullscreen Workspace"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Snap Positioning Bar */}
            <div className="flex items-center gap-1.5 mb-3 flex-wrap text-xs">
              <span className="text-slate-400 font-semibold mr-1">Snap To:</span>
              {[
                { id: 'bottom-right', label: 'Bottom Right' },
                { id: 'bottom-center', label: 'Center Bottom' },
                { id: 'bottom-left', label: 'Bottom Left' },
                { id: 'center', label: 'Page Center' },
              ].map((pos) => (
                <button
                  key={pos.id}
                  onClick={() => applyPlacementPreset(pos.id as any)}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 text-[11px] font-bold transition-colors"
                >
                  {pos.label}
                </button>
              ))}

              <div className="ml-auto flex items-center gap-1.5 text-xs text-slate-500">
                <span>Stamp Size:</span>
                <input
                  type="range"
                  min="12"
                  max="45"
                  value={sigBox.wPct}
                  onChange={(e) => {
                    const w = parseInt(e.target.value);
                    const h = Math.round(w * 0.4);
                    setSigBox((prev) => ({ ...prev, wPct: w, hPct: h }));
                  }}
                  className="w-20 accent-indigo-600"
                />
              </div>
            </div>

            {/* Interactive Document Stage */}
            <div className="relative bg-slate-100/90 rounded-2xl p-4 flex justify-center items-center min-h-[540px] max-h-[700px] overflow-auto border border-slate-200/80 shadow-inner">
              {activePdfItem ? (
                <div
                  ref={pageContainerRef}
                  onClick={(e) => handlePageClickToPlace(e, false)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  className="relative select-none rounded-lg shadow-xl bg-white overflow-hidden cursor-crosshair border border-slate-200 transition-all duration-150 origin-top"
                  style={{
                    width: `${zoomLevel}%`,
                    maxWidth: zoomLevel <= 100 ? '560px' : `${560 * (zoomLevel / 100)}px`,
                    aspectRatio: `${pageAspect}`,
                  }}
                >
                  <canvas 
                    ref={pageCanvasRef} 
                    className="w-full h-full block pointer-events-none select-none" 
                  />

                  {isRenderingPdf && (
                    <div className="absolute inset-0 bg-white/70 backdrop-blur-2xs flex items-center justify-center z-10">
                      <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                    </div>
                  )}

                  {/* Interactive Draggable / Resizable Signature Box */}
                  {signatureDataUrl && (
                    <div
                      style={{
                        left: `${sigBox.xPct}%`,
                        top: `${sigBox.yPct}%`,
                        width: `${sigBox.wPct}%`,
                        height: `${sigBox.hPct}%`,
                      }}
                      onPointerDown={(e) => handleSigPointerDown(e, 'move', false)}
                      className="absolute border-2 border-indigo-600 bg-indigo-500/15 hover:bg-indigo-500/25 rounded-lg select-none touch-none cursor-grab active:cursor-grabbing shadow-md z-20 group transition-[box-shadow,background-color]"
                    >
                      <img
                        src={signatureDataUrl}
                        alt="Signature Overlay"
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none select-none"
                      />

                      <div className="absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-600 text-white shadow-xs pointer-events-none whitespace-nowrap">
                        <span>✍️ Signature • Drag to move</span>
                      </div>

                      <div
                        onPointerDown={(e) => handleSigPointerDown(e, 'resize', false)}
                        className="absolute -bottom-2 -right-2 w-5 h-5 bg-indigo-600 border-2 border-white rounded-full cursor-se-resize shadow-md flex items-center justify-center text-white hover:scale-125 transition-transform"
                        title="Drag to resize signature"
                      >
                        <div className="w-1.5 h-1.5 border-r border-b border-white" />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-16 px-4 max-w-sm">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3 stroke-[1.5]" />
                  <p className="text-sm font-bold text-slate-700">No Document Selected</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload your PDF document(s) on the left to see the live page preview and click or drag your signature anywhere.
                  </p>
                </div>
              )}
            </div>

            {/* Instruction Guidance */}
            <div className="mt-3.5 p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-2.5 text-xs text-indigo-950">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Simple 3-Way Control:</p>
                <p className="text-indigo-900/80 text-[11px] leading-relaxed mt-0.5">
                  • <strong>Click anywhere</strong> on the page to instantly drop the signature there.<br />
                  • <strong>Drag the blue box</strong> with your mouse or finger to align with any line.<br />
                  • <strong>Pull the bottom-right circle</strong> to shrink or enlarge to fit any document box.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Floating Action Bar */}
      {pdfFiles.length > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-40 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-2.5 shadow-2xl flex items-center justify-between gap-3 animate-slide-up">
          <button
            onClick={() => setMobileView(mobileView === 'controls' ? 'preview' : 'controls')}
            className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            {mobileView === 'controls' ? (
              <>
                <Move className="w-3.5 h-3.5 text-indigo-600" />
                <span>View Document ({activePageNum}/{activePdfItem?.pageCount || 1})</span>
              </>
            ) : (
              <>
                <PenTool className="w-3.5 h-3.5 text-indigo-600" />
                <span>Edit Signature</span>
              </>
            )}
          </button>

          <button
            disabled={!signatureDataUrl || isSigning}
            onClick={handleSignDocuments}
            className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 truncate"
          >
            <PenTool className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isSigning ? 'Signing...' : 'Sign & Save'}</span>
          </button>
        </div>
      )}

      {/* FULLSCREEN PREVIEW & SIGNING MODAL */}
      {isFullscreenModalOpen && activePdfItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/85 backdrop-blur-xs flex flex-col p-4 sm:p-6 animate-fade-in">
          {/* Modal Header */}
          <div className="bg-white rounded-2xl px-5 py-3.5 mb-4 shadow-xl flex items-center justify-between border border-slate-200">
            <div className="flex items-center gap-3 truncate">
              <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
              <div className="truncate">
                <h3 className="text-sm font-bold text-slate-900 truncate">{activePdfItem.name}</h3>
                <p className="text-xs text-slate-400">
                  Page {activePageNum} of {activePdfItem.pageCount} • Fullscreen Signing Canvas
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activePdfItem.pageCount > 1 && (
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                  <button
                    disabled={activePageNum <= 1}
                    onClick={() => setActivePageNum((p) => Math.max(1, p - 1))}
                    className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-bold px-2 text-slate-700">
                    {activePageNum} / {activePdfItem.pageCount}
                  </span>
                  <button
                    disabled={activePageNum >= activePdfItem.pageCount}
                    onClick={() => setActivePageNum((p) => Math.min(activePdfItem.pageCount, p + 1))}
                    className="p-1 rounded-lg hover:bg-white text-slate-700 disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                onClick={handleSignDocuments}
                disabled={!signatureDataUrl || isSigning}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-colors flex items-center gap-1.5"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>{isSigning ? 'Signing...' : 'Sign & Download'}</span>
              </button>

              <button
                onClick={() => setIsFullscreenModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                title="Close Fullscreen (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Document Canvas */}
          <div className="flex-1 overflow-auto rounded-2xl bg-slate-800/60 p-4 flex justify-center items-center shadow-inner">
            <div
              ref={modalPageContainerRef}
              onClick={(e) => handlePageClickToPlace(e, true)}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="relative select-none rounded-xl shadow-2xl bg-white overflow-hidden cursor-crosshair border border-slate-300 max-h-[82vh]"
              style={{
                aspectRatio: `${pageAspect}`,
                height: '82vh',
                width: 'auto',
              }}
            >
              <canvas 
                ref={modalCanvasRef} 
                className="w-full h-full block pointer-events-none select-none" 
              />

              {signatureDataUrl && (
                <div
                  style={{
                    left: `${sigBox.xPct}%`,
                    top: `${sigBox.yPct}%`,
                    width: `${sigBox.wPct}%`,
                    height: `${sigBox.hPct}%`,
                  }}
                  onPointerDown={(e) => handleSigPointerDown(e, 'move', true)}
                  className="absolute border-2 border-indigo-600 bg-indigo-500/15 hover:bg-indigo-500/25 rounded-lg select-none touch-none cursor-grab active:cursor-grabbing shadow-lg z-20 group"
                >
                  <img
                    src={signatureDataUrl}
                    alt="Signature"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />

                  <div className="absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-600 text-white shadow-xs pointer-events-none whitespace-nowrap">
                    <span>✍️ Drag to place</span>
                  </div>

                  <div
                    onPointerDown={(e) => handleSigPointerDown(e, 'resize', true)}
                    className="absolute -bottom-2 -right-2 w-5 h-5 bg-indigo-600 border-2 border-white rounded-full cursor-se-resize shadow-md flex items-center justify-center text-white"
                  >
                    <div className="w-1.5 h-1.5 border-r border-b border-white" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
