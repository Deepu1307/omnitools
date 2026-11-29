'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  PenTool, 
  Highlighter, 
  Eraser, 
  Square, 
  Circle, 
  Minus, 
  RotateCcw, 
  RotateCw, 
  Trash2, 
  Download, 
  FileText, 
  Grid, 
  Moon, 
  Sun,
  ShieldCheck,
  Sparkles,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';

type ToolType = 'pen' | 'highlighter' | 'eraser' | 'line' | 'rectangle' | 'circle';
type CanvasBg = 'white' | 'dots' | 'grid' | 'dark';

const COLORS = [
  { name: 'Slate', value: '#0f172a' },
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Sky', value: '#0284c7' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Purple', value: '#9333ea' },
  { name: 'White', value: '#ffffff' },
];

export default function WhiteboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [currentTool, setCurrentTool] = useState<ToolType>('pen');
  const [currentColor, setCurrentColor] = useState<string>('#4f46e5');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [canvasBg, setCanvasBg] = useState<CanvasBg>('white');
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [startPos, setStartPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  const isMaximizedRef = useRef(isMaximized);
  isMaximizedRef.current = isMaximized;
  const canvasBgRef = useRef(canvasBg);
  canvasBgRef.current = canvasBg;

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const newWidth = container.clientWidth || 900;
    const newHeight = isMaximizedRef.current 
      ? (container.clientHeight || (typeof window !== 'undefined' ? window.innerHeight - 110 : 700))
      : 600;

    if (canvas.width === newWidth && canvas.height === newHeight) return;

    // Snapshot existing content before resizing
    let tempCanvas: HTMLCanvasElement | null = null;
    if (canvas.width > 0 && canvas.height > 0) {
      tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.drawImage(canvas, 0, 0);
      }
    }

    canvas.width = newWidth;
    canvas.height = newHeight;

    drawBackground(ctx, canvas.width, canvas.height, canvasBgRef.current);
    if (tempCanvas) {
      ctx.drawImage(tempCanvas, 0, 0);
    }
  };

  // Initialize and resize canvas
  useEffect(() => {
    resizeCanvas();
    saveState();

    const handleResize = () => {
      resizeCanvas();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle maximize state changes and Esc key
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isMaximized ? 'hidden' : '';
    }

    const timer = setTimeout(() => {
      resizeCanvas();
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMaximized) {
        setIsMaximized(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [isMaximized]);

  const drawBackground = (ctx: CanvasRenderingContext2D, width: number, height: number, bg: CanvasBg) => {
    ctx.fillStyle = bg === 'dark' ? '#090d16' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (bg === 'dots') {
      ctx.fillStyle = '#cbd5e1';
      for (let x = 20; x < width; x += 25) {
        for (let y = 20; y < height; y += 25) {
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (bg === 'grid') {
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }
  };

  const handleBgChange = (newBg: CanvasBg) => {
    setCanvasBg(newBg);
    canvasBgRef.current = newBg;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      // Re-apply drawing on top of new background
      const currentDrawing = ctx.getImageData(0, 0, canvas.width, canvas.height);
      drawBackground(ctx, canvas.width, canvas.height, newBg);
      ctx.putImageData(currentDrawing, 0, 0);
    }
  };

  const saveState = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      return [...next, imageData].slice(-25); // retain last 25 undos
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 24));
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const targetIndex = historyIndex - 1;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && history[targetIndex]) {
        ctx.putImageData(history[targetIndex], 0, 0);
        setHistoryIndex(targetIndex);
      }
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const targetIndex = historyIndex + 1;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && history[targetIndex]) {
        ctx.putImageData(history[targetIndex], 0, 0);
        setHistoryIndex(targetIndex);
      }
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawBackground(ctx, canvas.width, canvas.height, canvasBg);
    saveState();
  };

  // Canvas pointer events
  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pos = getCoordinates(e);
    setIsDrawing(true);
    setStartPos(pos);

    // Save snapshot for shapes preview
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);

    if (currentTool === 'eraser') {
      ctx.strokeStyle = canvasBg === 'dark' ? '#090d16' : '#ffffff';
      ctx.lineWidth = strokeWidth * 4;
      ctx.globalAlpha = 1;
    } else if (currentTool === 'highlighter') {
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = strokeWidth * 4;
      ctx.globalAlpha = 0.35;
    } else {
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = strokeWidth;
      ctx.globalAlpha = 1;
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const currentPos = getCoordinates(e);

    if (currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser') {
      ctx.lineTo(currentPos.x, currentPos.y);
      ctx.stroke();
    } else if (snapshotRef.current) {
      // Restore snapshot to preview live geometric shape without trail
      ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = strokeWidth;
      ctx.globalAlpha = 1;
      ctx.beginPath();

      if (currentTool === 'line') {
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(currentPos.x, currentPos.y);
        ctx.stroke();
      } else if (currentTool === 'rectangle') {
        ctx.strokeRect(
          startPos.x,
          startPos.y,
          currentPos.x - startPos.x,
          currentPos.y - startPos.y
        );
      } else if (currentTool === 'circle') {
        const radius = Math.sqrt(
          Math.pow(currentPos.x - startPos.x, 2) + Math.pow(currentPos.y - startPos.y, 2)
        );
        ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    canvas?.releasePointerCapture(e.pointerId);
    saveState();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `localkit-whiteboard-${Date.now()}.png`;
    a.click();
  };

  const handleExportPdf = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const pngBytes = await fetch(dataUrl).then((res) => res.arrayBuffer());

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([canvas.width, canvas.height]);
    const embeddedImage = await pdfDoc.embedPng(pngBytes);
    page.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height,
    });

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-whiteboard-${Date.now()}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Quick Whiteboard & Sketch Canvas" slug="whiteboard" />
      </div>

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-2 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Interactive Visual Scratchpad • 100% In-Browser • Zero Lag</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Quick Whiteboard & Sketch Canvas
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Freeform drawing, wireframing, lesson notes, and concept diagrams with high-resolution PNG & PDF export.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsMaximized(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-sm transition-colors"
            title="Maximize Canvas (Full Screen Mode)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Maximize Canvas</span>
          </button>
          <button
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export PNG</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-600/20 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Workspace */}
      <div 
        className={
          isMaximized
            ? "fixed inset-0 z-50 bg-white flex flex-col h-screen w-screen overflow-hidden select-none"
            : "bg-white rounded-3xl border border-slate-200/90 shadow-md overflow-hidden"
        }
      >
        {/* Floating Top Toolbar - Mobile-optimized single-row horizontal scroll */}
        <div className="p-2 sm:p-3 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2 sm:gap-3 shrink-0 overflow-x-auto no-scrollbar">
          {/* Drawing Tools */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80 shadow-2xs">
            <button
              onClick={() => setCurrentTool('pen')}
              title="Pen (P)"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'pen' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <PenTool className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('highlighter')}
              title="Highlighter"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'highlighter' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Highlighter className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('eraser')}
              title="Eraser"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'eraser' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-slate-200 mx-1" />
            <button
              onClick={() => setCurrentTool('line')}
              title="Straight Line"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'line' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('rectangle')}
              title="Rectangle"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'rectangle' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentTool('circle')}
              title="Circle"
              className={`p-2 rounded-lg transition-colors ${
                currentTool === 'circle' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Circle className="w-4 h-4" />
            </button>
          </div>

          {/* Color Palette */}
          <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-xl border border-slate-200/80 shadow-2xs">
            {COLORS.map((c) => (
              <button
                key={c.name}
                onClick={() => {
                  setCurrentColor(c.value);
                  if (currentTool === 'eraser') setCurrentTool('pen');
                }}
                title={c.name}
                style={{ backgroundColor: c.value }}
                className={`w-6 h-6 rounded-full border transition-transform ${
                  currentColor === c.value && currentTool !== 'eraser'
                    ? 'scale-125 border-indigo-600 ring-2 ring-indigo-200 shadow-2xs'
                    : 'border-slate-300 hover:scale-110'
                }`}
              />
            ))}
          </div>

          {/* Stroke Width Slider */}
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs text-xs font-semibold text-slate-600">
            <span>Size:</span>
            <input
              type="range"
              min="1"
              max="20"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(parseInt(e.target.value))}
              className="w-20 accent-indigo-600"
            />
            <span className="font-mono text-slate-800 w-5">{strokeWidth}px</span>
          </div>

          {/* Canvas Background & Utilities */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80 shadow-2xs">
            <button
              onClick={() => handleBgChange('white')}
              title="Blank White Canvas"
              className={`p-2 rounded-lg transition-colors ${canvasBg === 'white' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleBgChange('dots')}
              title="Dot Grid Canvas"
              className={`p-2 rounded-lg transition-colors ${canvasBg === 'dots' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleBgChange('dark')}
              title="Obsidian Dark Canvas"
              className={`p-2 rounded-lg transition-colors ${canvasBg === 'dark' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Moon className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-slate-200 mx-1" />
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Undo (Ctrl+Z)"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleClear}
              title="Clear Whiteboard"
              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-slate-200 mx-1" />
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              title={isMaximized ? "Exit Fullscreen (Esc)" : "Maximize Whiteboard"}
              className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 ${
                isMaximized 
                  ? 'bg-indigo-600 text-white shadow-2xs font-bold hover:bg-indigo-700' 
                  : 'text-slate-700 hover:bg-slate-100 hover:text-indigo-600'
              }`}
            >
              {isMaximized ? (
                <>
                  <Minimize2 className="w-4 h-4" />
                  <span className="text-xs font-semibold hidden md:inline">Exit Fullscreen (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4" />
                  <span className="text-xs font-semibold hidden md:inline">Maximize</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Exports in Fullscreen mode */}
          {isMaximized && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportPng}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>PNG</span>
              </button>
              <button
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          )}
        </div>

        {/* Canvas Screen */}
        <div 
          ref={containerRef}
          className={`relative w-full ${isMaximized ? 'flex-1 h-full min-h-0' : 'h-[600px]'} overflow-hidden cursor-crosshair touch-none select-none`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="w-full h-full block"
          />
        </div>

        {/* Bottom Status Bar */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            100% In-Browser Vector Graphics • Zero Server Storage
          </span>
          <div className="flex items-center gap-3">
            {isMaximized && (
              <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                Press <kbd className="font-mono bg-white px-1.5 py-0.5 rounded border border-indigo-200 text-indigo-800 shadow-2xs">Esc</kbd> or click Minimize to return
              </span>
            )}
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Tip: Touch & stylus enabled for iPad and touchscreen displays
            </span>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
