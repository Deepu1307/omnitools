'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MousePointer2,
  Hand,
  PenTool,
  Highlighter,
  Eraser,
  Minus,
  ArrowRight,
  MoveHorizontal,
  Square,
  Circle,
  Diamond,
  Triangle,
  Database,
  Cloud,
  Hexagon,
  Star,
  MessageSquare,
  Frame,
  Type,
  StickyNote,
  Shapes,
  Smile,
  RotateCcw,
  RotateCw,
  Trash2,
  Download,
  FileText,
  FileCode2,
  Grid,
  Moon,
  Sun,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Maximize2,
  Minimize2,
  Magnet,
  ZoomIn,
  ZoomOut,
  Scan,
  Copy,
  ArrowUp,
  ArrowDown,
  Upload,
  Save,
  LayoutTemplate,
  ChevronDown,
  Pencil,
  ImagePlus,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Pointer,
  Lock,
  Unlock,
  Group,
  Ungroup,
  ChevronsUp,
  ChevronsDown,
  Code2,
  Presentation,
  ChevronLeft,
  ChevronRight,
  Search,
  EyeOff,
  X,
} from 'lucide-react';
import AdBanner from '@/components/AdBanner';
import ShareToolButton from '@/components/ShareToolButton';
import DiagramCodeModal from '@/components/whiteboard/DiagramCodeModal';
import ExportModal from '@/components/whiteboard/ExportModal';
import {
  ToolType,
  CanvasBg,
  StrokeStyle,
  FontFamilyChoice,
  TextAlignChoice,
  ConnectorRoute,
  RenderStyle,
  AnchorSide,
  Point,
  SceneElement,
  DIAGRAM_ICONS,
  STICKY_COLORS,
  FONT_FAMILY_MAP,
  normalizeBounds,
  getSceneContentBounds,
  getElementAnchors,
  findNearestAnchor,
  syncBoundConnectors,
  hitTestElement,
  moveElement,
  drawElement,
  drawSelectionOverlay,
  drawBoardBackground,
  createStarterTemplate,
} from '@/lib/whiteboardScene';

const STROKE_COLORS = [
  { name: 'Slate', value: '#0f172a' },
  { name: 'Indigo', value: '#4f46e5' },
  { name: 'Sky', value: '#0284c7' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Rose', value: '#e11d48' },
  { name: 'Purple', value: '#9333ea' },
  { name: 'Chalk Yellow', value: '#fde047' },
  { name: 'Chalk Pink', value: '#f9a8d4' },
  { name: 'White', value: '#ffffff' },
];

const FILL_SWATCHES = [
  { name: 'Transparent', value: 'transparent' },
  { name: 'Indigo Tint', value: '#eef2ff' },
  { name: 'Sky Tint', value: '#e0f2fe' },
  { name: 'Mint Tint', value: '#d1fae5' },
  { name: 'Amber Tint', value: '#fef3c7' },
  { name: 'Rose Tint', value: '#ffe4e6' },
  { name: 'Purple Tint', value: '#f3e8ff' },
  { name: 'Dark Slate', value: '#1e293b' },
];

const STORAGE_KEY = 'localkit_whiteboard_scene_v2';

type HandleCorner = 'nw' | 'ne' | 'sw' | 'se' | 'p1' | 'p2' | null;

interface LaserPoint {
  x: number;
  y: number;
  t: number;
}

export default function WhiteboardPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [storageHydrated, setStorageHydrated] = useState(false);

  // Workspace UI states
  const [isMaximized, setIsMaximized] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [canvasBg, setCanvasBg] = useState<CanvasBg>('white');
  const [boardRenderStyle, setBoardRenderStyle] = useState<RenderStyle>('clean');
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });

  // Active tool & style
  const [currentTool, setCurrentTool] = useState<ToolType>('pen');
  const [strokeColor, setStrokeColor] = useState('#4f46e5');
  const [fillColor, setFillColor] = useState('transparent');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [strokeStyle, setStrokeStyle] = useState<StrokeStyle>('solid');
  const [routeType, setRouteType] = useState<ConnectorRoute>('straight');
  const [opacity, setOpacity] = useState(1);
  const [fontFamily, setFontFamily] = useState<FontFamilyChoice>('sans');
  const [fontSize, setFontSize] = useState<number>(18);
  const [fontWeight, setFontWeight] = useState<'normal' | 'bold'>('bold');
  const [fontStyle, setFontStyle] = useState<'normal' | 'italic'>('normal');
  const [textAlign, setTextAlign] = useState<TextAlignChoice>('center');
  const [selectedIconName, setSelectedIconName] = useState('server');
  const [iconQuery, setIconQuery] = useState('');
  const iconSearchRef = useRef<HTMLInputElement>(null);

  // Popovers & Modals
  const [showMoreShapes, setShowMoreShapes] = useState(false);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Anchor hover indicator when drawing/dragging connector endpoints
  const [hoveredAnchor, setHoveredAnchor] = useState<{ elementId: string; anchor: AnchorSide; point: Point } | null>(null);

  // Scene graph + Undo/Redo history
  const [elements, setElements] = useState<SceneElement[]>([]);
  const [history, setHistory] = useState<SceneElement[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draftElement, setDraftElement] = useState<SceneElement | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Laser trail
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const [laserTick, setLaserTick] = useState(0);

  // Inline text editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Pointer interaction state
  const interactionRef = useRef<{
    mode: 'idle' | 'drawing' | 'moving' | 'resizing' | 'panning' | 'erasing' | 'marquee' | 'laser';
    startWorld: Point;
    startScreen: Point;
    startPan: Point;
    handle: HandleCorner;
    originalElements: SceneElement[];
    spaceHeld: boolean;
  }>({
    mode: 'idle',
    startWorld: { x: 0, y: 0 },
    startScreen: { x: 0, y: 0 },
    startPan: { x: 0, y: 0 },
    handle: null,
    originalElements: [],
    spaceHeld: false,
  });

  const isDarkBoard = canvasBg === 'dark' || canvasBg === 'chalkboard';
  const primarySelected = selectedIds.length === 1 ? elements.find((e) => e.id === selectedIds[0]) || null : null;

  // Load saved scene from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.elements)) {
          setElements(parsed.elements);
          setHistory([parsed.elements]);
          setHistoryIndex(0);
        }
        if (parsed.canvasBg) setCanvasBg(parsed.canvasBg);
        if (parsed.boardRenderStyle) setBoardRenderStyle(parsed.boardRenderStyle);
      }
    } catch {}
    setStorageHydrated(true);
  }, []);

  // Auto-save scene only after storageHydrated state commits with loaded elements
  useEffect(() => {
    if (!storageHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ elements, canvasBg, boardRenderStyle }));
    } catch {}
  }, [elements, canvasBg, boardRenderStyle, storageHydrated]);

  // Laser animation loop
  useEffect(() => {
    if (currentTool !== 'laser' && laserTrailRef.current.length === 0) return;
    let rafId = 0;
    const step = () => {
      const now = Date.now();
      const before = laserTrailRef.current.length;
      laserTrailRef.current = laserTrailRef.current.filter((p) => now - p.t < 850);
      if (laserTrailRef.current.length > 0 || before > 0) {
        setLaserTick((v) => (v + 1) % 10000);
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [currentTool, laserTick]);

  const commitHistory = useCallback(
    (nextElements: SceneElement[]) => {
      setElements(nextElements);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, nextElements].slice(-40);
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 39));
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setElements(history[nextIdx]);
      setHistoryIndex(nextIdx);
      setSelectedIds([]);
      setEditingId(null);
    }
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setElements(history[nextIdx]);
      setHistoryIndex(nextIdx);
      setSelectedIds([]);
      setEditingId(null);
    }
  }, [history, historyIndex]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const lockedSet = new Set(elements.filter((e) => e.locked).map((e) => e.id));
    const removable = new Set(selectedIds.filter((id) => !lockedSet.has(id)));
    if (removable.size === 0) return;
    commitHistory(elements.filter((e) => !removable.has(e.id)));
    setSelectedIds((prev) => prev.filter((id) => !removable.has(id)));
    setEditingId(null);
  }, [selectedIds, elements, commitHistory]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const copies = elements
      .filter((e) => idSet.has(e.id))
      .map((e) =>
        moveElement(
          { ...e, id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, locked: false, groupId: undefined },
          24,
          24
        )
      );
    commitHistory([...elements, ...copies]);
    setSelectedIds(copies.map((c) => c.id));
  }, [selectedIds, elements, commitHistory]);

  const handleBringForward = useCallback(() => {
    if (selectedIds.length !== 1) return;
    const idx = elements.findIndex((e) => e.id === selectedIds[0]);
    if (idx === -1 || idx === elements.length - 1) return;
    const next = [...elements];
    const [item] = next.splice(idx, 1);
    next.splice(idx + 1, 0, item);
    commitHistory(next);
  }, [selectedIds, elements, commitHistory]);

  const handleSendBackward = useCallback(() => {
    if (selectedIds.length !== 1) return;
    const idx = elements.findIndex((e) => e.id === selectedIds[0]);
    if (idx <= 0) return;
    const next = [...elements];
    const [item] = next.splice(idx, 1);
    next.splice(idx - 1, 0, item);
    commitHistory(next);
  }, [selectedIds, elements, commitHistory]);

  const handleBringToFront = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const rest = elements.filter((e) => !idSet.has(e.id));
    const chosen = elements.filter((e) => idSet.has(e.id));
    commitHistory([...rest, ...chosen]);
  }, [selectedIds, elements, commitHistory]);

  const handleSendToBack = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const chosen = elements.filter((e) => idSet.has(e.id));
    const rest = elements.filter((e) => !idSet.has(e.id));
    commitHistory([...chosen, ...rest]);
  }, [selectedIds, elements, commitHistory]);

  const handleToggleLockSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const allLocked = elements.filter((e) => idSet.has(e.id)).every((e) => e.locked);
    commitHistory(elements.map((e) => (idSet.has(e.id) ? { ...e, locked: !allLocked } : e)));
  }, [selectedIds, elements, commitHistory]);

  const handleGroupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    const idSet = new Set(selectedIds);
    const gid = `grp_${Date.now()}`;
    commitHistory(elements.map((e) => (idSet.has(e.id) ? { ...e, groupId: gid } : e)));
  }, [selectedIds, elements, commitHistory]);

  const handleUngroupSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    commitHistory(elements.map((e) => (idSet.has(e.id) ? { ...e, groupId: undefined } : e)));
  }, [selectedIds, elements, commitHistory]);

  const handleAlignSelected = (mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom') => {
    if (selectedIds.length < 2) return;
    const idSet = new Set(selectedIds);
    const targets = elements.filter((e) => idSet.has(e.id) && !e.locked);
    if (targets.length < 2) return;
    const boundsList = targets.map((t) => ({ id: t.id, b: normalizeBounds(t) }));
    const minX = Math.min(...boundsList.map((x) => x.b.x));
    const maxRight = Math.max(...boundsList.map((x) => x.b.x + x.b.width));
    const minY = Math.min(...boundsList.map((x) => x.b.y));
    const maxBottom = Math.max(...boundsList.map((x) => x.b.y + x.b.height));
    const centerX = (minX + maxRight) / 2;
    const centerY = (minY + maxBottom) / 2;

    const moved = elements.map((el) => {
      if (!idSet.has(el.id) || el.locked) return el;
      const b = normalizeBounds(el);
      if (mode === 'left') return moveElement(el, minX - b.x, 0);
      if (mode === 'centerX') return moveElement(el, centerX - (b.x + b.width / 2), 0);
      if (mode === 'right') return moveElement(el, maxRight - (b.x + b.width), 0);
      if (mode === 'top') return moveElement(el, 0, minY - b.y);
      if (mode === 'centerY') return moveElement(el, 0, centerY - (b.y + b.height / 2));
      return moveElement(el, 0, maxBottom - (b.y + b.height));
    });
    commitHistory(syncBoundConnectors(moved));
  };

  const slidesList = elements.filter((e) => e.type === 'slide');

  const focusSlide = useCallback((slideEl: SceneElement) => {
    const container = containerRef.current;
    if (!container) return;
    const b = normalizeBounds(slideEl);
    const cw = container.clientWidth || 960;
    const ch = container.clientHeight || 600;
    const pad = 28;
    const sc = Math.max(0.25, Math.min(2.2, Math.min((cw - pad * 2) / b.width, (ch - pad * 2) / b.height)));
    setZoom(sc);
    setPan({ x: cw / 2 - (b.x + b.width / 2) * sc, y: ch / 2 - (b.y + b.height / 2) * sc });
  }, []);

  const handleAddSlide = useCallback(() => {
    const existingCount = elements.filter((e) => e.type === 'slide').length;
    const lastSlide = elements.filter((e) => e.type === 'slide').slice(-1)[0];
    const x = lastSlide ? lastSlide.x + lastSlide.width + 64 : 60;
    const y = lastSlide ? lastSlide.y : 60;
    const slideEl: SceneElement = {
      id: `slide_${Date.now()}`,
      type: 'slide',
      x,
      y,
      width: 800,
      height: 450,
      strokeColor: '#4f46e5',
      fillColor: 'transparent',
      strokeWidth: 2,
      strokeStyle: 'dashed',
      opacity: 1,
      text: `Slide ${existingCount + 1}`,
      fontFamily: 'sans',
      fontWeight: 'bold',
    };
    const next = [...elements, slideEl];
    commitHistory(next);
    setSelectedIds([slideEl.id]);
    setCurrentTool('select');
    focusSlide(slideEl);
  }, [elements, commitHistory, focusSlide]);

  const handleStartPresentation = useCallback(() => {
    const slides = elements.filter((e) => e.type === 'slide');
    if (slides.length === 0) return;
    setIsPresenting(true);
    setIsMaximized(true);
    setActiveSlideIndex(0);
    setSelectedIds([]);
    setCurrentTool('laser');
    setTimeout(() => focusSlide(slides[0]), 60);
  }, [elements, focusSlide]);

  // Zoom helpers (centered on viewport center or cursor)
  const applyZoom = useCallback(
    (nextZoomRaw: number, focalScreen?: Point) => {
      const clamped = Math.max(0.25, Math.min(4, Math.round(nextZoomRaw * 100) / 100));
      const container = containerRef.current;
      const cx = focalScreen ? focalScreen.x : (container?.clientWidth || 900) / 2;
      const cy = focalScreen ? focalScreen.y : (container?.clientHeight || 600) / 2;

      const worldX = (cx - pan.x) / zoom;
      const worldY = (cy - pan.y) / zoom;
      setZoom(clamped);
      setPan({ x: cx - worldX * clamped, y: cy - worldY * clamped });
    },
    [pan, zoom]
  );

  const handleFitToScreen = useCallback(() => {
    const container = containerRef.current;
    const bounds = getSceneContentBounds(elements);
    if (!container || !bounds) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const cw = container.clientWidth || 900;
    const ch = container.clientHeight || 600;
    const pad = 48;
    const scaleX = (cw - pad * 2) / bounds.width;
    const scaleY = (ch - pad * 2) / bounds.height;
    const nextZoom = Math.max(0.25, Math.min(2, Math.min(scaleX, scaleY)));
    const nextPanX = cw / 2 - (bounds.x + bounds.width / 2) * nextZoom;
    const nextPanY = ch / 2 - (bounds.y + bounds.height / 2) * nextZoom;
    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  }, [elements]);

  // Add image element from DataURL
  const placeImageDataUrl = useCallback(
    (dataUrl: string) => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 380;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(60, Math.round(img.width * ratio));
        const h = Math.max(60, Math.round(img.height * ratio));
        const container = containerRef.current;
        const cw = container?.clientWidth || 800;
        const ch = container?.clientHeight || 540;
        const worldCx = (cw / 2 - pan.x) / zoom;
        const worldCy = (ch / 2 - pan.y) / zoom;
        const newImgEl: SceneElement = {
          id: `img_${Date.now()}`,
          type: 'image',
          x: worldCx - w / 2,
          y: worldCy - h / 2,
          width: w,
          height: h,
          strokeColor: 'transparent',
          fillColor: 'transparent',
          strokeWidth: 0,
          strokeStyle: 'solid',
          opacity: 1,
          imageDataUrl: dataUrl,
        };
        commitHistory([...elements, newImgEl]);
        setSelectedIds([newImgEl.id]);
        setCurrentTool('select');
      };
      img.src = dataUrl;
    },
    [elements, pan, zoom, commitHistory]
  );

  // Paste screenshot directly from clipboard (Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (!blob) continue;
          const reader = new FileReader();
          reader.onload = () => placeImageDataUrl(String(reader.result));
          reader.readAsDataURL(blob);
          e.preventDefault();
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [placeImageDataUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (editingId) {
        if (e.key === 'Escape') setEditingId(null);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (e.target instanceof HTMLElement && e.target.tagName === 'BUTTON') {
          e.target.blur();
        }
        interactionRef.current.spaceHeld = true;
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedIds(elements.map((el) => el.id));
        setCurrentTool('select');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        applyZoom(zoom + 0.15);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '-') {
        e.preventDefault();
        applyZoom(zoom - 0.15);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (showCodeModal) setShowCodeModal(false);
        else if (showExportModal) setShowExportModal(false);
        else if (isPresenting) {
          setIsPresenting(false);
          setIsMaximized(false);
        } else if (isZenMode) {
          setIsZenMode(false);
          setIsMaximized(false);
        } else if (selectedIds.length > 0) setSelectedIds([]);
        else if (isMaximized) setIsMaximized(false);
        setShowMoreShapes(false);
        setShowIconPicker(false);
        setShowTemplates(false);
        return;
      }

      if (isPresenting && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const slides = elements.filter((el) => el.type === 'slide');
        if (slides.length > 0) {
          e.preventDefault();
          const nextIdx =
            e.key === 'ArrowRight'
              ? Math.min(slides.length - 1, activeSlideIndex + 1)
              : Math.max(0, activeSlideIndex - 1);
          setActiveSlideIndex(nextIdx);
          focusSlide(slides[nextIdx]);
        }
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setIsZenMode((v) => {
          const next = !v;
          setIsMaximized(next);
          return next;
        });
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setShowCodeModal((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleToggleLockSelected();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ']') {
        e.preventDefault();
        if (e.shiftKey) handleBringToFront();
        else handleBringForward();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '[') {
        e.preventDefault();
        if (e.shiftKey) handleSendToBack();
        else handleSendBackward();
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        setShowIconPicker(true);
        setShowMoreShapes(false);
        setShowTemplates(false);
        setTimeout(() => iconSearchRef.current?.focus(), 40);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') setCurrentTool('select');
      else if (key === 'h') setCurrentTool('hand');
      else if (key === 'k') setCurrentTool('laser');
      else if (key === 'p') setCurrentTool('pen');
      else if (key === 'c') setCurrentTool('chalk');
      else if (key === 'm') setCurrentTool('highlighter');
      else if (key === 'e') setCurrentTool('eraser');
      else if (key === 'l') setCurrentTool('line');
      else if (key === 'a') setCurrentTool('arrow');
      else if (key === 'r') setCurrentTool('rectangle');
      else if (key === 'd') setCurrentTool('diamond');
      else if (key === 'o') setCurrentTool('circle');
      else if (key === 'f') setCurrentTool('frame');
      else if (key === 't') setCurrentTool('text');
      else if (key === 's') setCurrentTool('sticky');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        interactionRef.current.spaceHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [editingId, selectedIds, elements, isMaximized, isZenMode, isPresenting, activeSlideIndex, showCodeModal, showExportModal, zoom, handleUndo, handleRedo, handleDeleteSelected, handleDuplicateSelected, handleGroupSelected, handleUngroupSelected, handleToggleLockSelected, handleBringForward, handleSendBackward, handleBringToFront, handleSendToBack, focusSlide, applyZoom]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isMaximized ? 'hidden' : '';
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [isMaximized]);

  // Render canvas
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const cssWidth = container.clientWidth || 900;
    const cssHeight = container.clientHeight || 620;

    if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background
    drawBoardBackground(ctx, cssWidth, cssHeight, canvasBg, pan, zoom);

    // 2. World elements (render frames first so shapes sit inside cleanly)
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    const ordered = [
      ...elements.filter((e) => e.type === 'frame' || e.type === 'slide'),
      ...elements.filter((e) => e.type !== 'frame' && e.type !== 'slide'),
    ];
    for (const el of ordered) {
      drawElement(ctx, el, isDarkBoard, renderCanvas, boardRenderStyle);
    }
    if (draftElement) {
      drawElement(ctx, draftElement, isDarkBoard, renderCanvas, boardRenderStyle);
    }

    // Visual anchor ports when hovered by a connector tool or resizing connector
    if (hoveredAnchor) {
      const targetEl = elements.find((el) => el.id === hoveredAnchor.elementId);
      if (targetEl) {
        for (const a of getElementAnchors(targetEl)) {
          const isActive = a.anchor === hoveredAnchor.anchor;
          ctx.save();
          ctx.fillStyle = isActive ? '#4f46e5' : '#ffffff';
          ctx.strokeStyle = '#4f46e5';
          ctx.lineWidth = 2 / zoom;
          ctx.beginPath();
          ctx.arc(a.point.x, a.point.y, (isActive ? 6.5 : 4.5) / zoom, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Selection highlights
    const selSet = new Set(selectedIds);
    for (const el of elements) {
      if (selSet.has(el.id) && el.id !== editingId) {
        drawSelectionOverlay(ctx, el, selectedIds.length === 1);
      }
    }

    // Marquee drag box
    if (marqueeBox) {
      ctx.save();
      ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.5 / zoom;
      ctx.fillRect(marqueeBox.x, marqueeBox.y, marqueeBox.w, marqueeBox.h);
      ctx.strokeRect(marqueeBox.x, marqueeBox.y, marqueeBox.w, marqueeBox.h);
      ctx.restore();
    }

    // Laser pointer glowing trail
    const now = Date.now();
    const trail = laserTrailRef.current.filter((p) => now - p.t < 850);
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const age = (now - trail[i].t) / 850;
        const alpha = Math.max(0, 1 - age);
        ctx.save();
        ctx.strokeStyle = `rgba(244, 63, 94, ${alpha})`;
        ctx.shadowColor = 'rgba(244, 63, 94, 0.9)';
        ctx.shadowBlur = 12;
        ctx.lineWidth = Math.max(2, (1 - age) * 7) / zoom;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
        ctx.restore();
      }
      const head = trail[trail.length - 1];
      ctx.save();
      ctx.fillStyle = '#fb7185';
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 5 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }, [elements, draftElement, selectedIds, marqueeBox, editingId, canvasBg, boardRenderStyle, hoveredAnchor, pan, zoom, isDarkBoard, laserTick]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  useEffect(() => {
    const handleResize = () => renderCanvas();
    window.addEventListener('resize', handleResize);
    const t = setTimeout(renderCanvas, 60);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', handleResize);
    };
  }, [renderCanvas, isMaximized]);

  const screenToWorld = (clientX: number, clientY: number): { world: Point; screen: Point } => {
    const canvas = canvasRef.current;
    if (!canvas) return { world: { x: 0, y: 0 }, screen: { x: 0, y: 0 } };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      screen: { x: sx, y: sy },
      world: { x: (sx - pan.x) / zoom, y: (sy - pan.y) / zoom },
    };
  };

  const snap = (val: number) => (snapToGrid ? Math.round(val / 16) * 16 : val);

  const detectResizeHandle = (wx: number, wy: number, el: SceneElement): HandleCorner => {
    if (el.type === 'pen' || el.type === 'chalk' || el.type === 'highlighter') return null;
    const r = 11 / zoom;
    if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
      if (Math.hypot(wx - el.points[0].x, wy - el.points[0].y) <= r) return 'p1';
      if (Math.hypot(wx - el.points[1].x, wy - el.points[1].y) <= r) return 'p2';
      return null;
    }
    const b = normalizeBounds(el);
    const pad = 6;
    const corners: Array<{ id: HandleCorner; x: number; y: number }> = [
      { id: 'nw', x: b.x - pad, y: b.y - pad },
      { id: 'ne', x: b.x + b.width + pad, y: b.y - pad },
      { id: 'sw', x: b.x - pad, y: b.y + b.height + pad },
      { id: 'se', x: b.x + b.width + pad, y: b.y + b.height + pad },
    ];
    for (const c of corners) {
      if (Math.hypot(wx - c.x, wy - c.y) <= r) return c.id;
    }
    return null;
  };

  const handleBgChange = (newBg: CanvasBg) => {
    setCanvasBg(newBg);
    const nextIsDark = newBg === 'dark' || newBg === 'chalkboard';
    if (nextIsDark && strokeColor === '#0f172a') {
      setStrokeColor('#ffffff');
    } else if (!nextIsDark && strokeColor === '#ffffff') {
      setStrokeColor('#0f172a');
    }
    if (newBg === 'chalkboard') {
      if (currentTool === 'pen') setCurrentTool('chalk');
      setFontFamily('hand');
      if (strokeColor === '#0f172a' || strokeColor === '#4f46e5') setStrokeColor('#ffffff');
    } else if (canvasBg === 'chalkboard' && currentTool === 'chalk') {
      setCurrentTool('pen');
    }
  };

  const updateSelectedStyle = (patch: Partial<SceneElement>) => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const next = elements.map((e) => (idSet.has(e.id) ? { ...e, ...patch } : e));
    commitHistory(next);
  };

  const commitInlineText = () => {
    if (!editingId) return;
    const next = elements.map((el) => (el.id === editingId ? { ...el, text: editingText } : el));
    commitHistory(next);
    setEditingId(null);
  };

  const startEditingElement = (el: SceneElement) => {
    setSelectedIds([el.id]);
    setEditingId(el.id);
    setEditingText(el.text || '');
    setTimeout(() => {
      textAreaRef.current?.focus();
      textAreaRef.current?.select();
    }, 20);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setShowMoreShapes(false);
    setShowIconPicker(false);
    setShowTemplates(false);

    if (editingId) {
      commitInlineText();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const { world, screen } = screenToWorld(e.clientX, e.clientY);

    // Laser pointer mode
    if (currentTool === 'laser') {
      laserTrailRef.current.push({ x: world.x, y: world.y, t: Date.now() });
      setLaserTick((v) => v + 1);
      interactionRef.current = { ...interactionRef.current, mode: 'laser', startWorld: world, startScreen: screen };
      return;
    }

    // Pan with Hand tool, middle mouse, or Space+drag
    if (currentTool === 'hand' || e.button === 1 || interactionRef.current.spaceHeld) {
      interactionRef.current = {
        ...interactionRef.current,
        mode: 'panning',
        startWorld: world,
        startScreen: screen,
        startPan: { ...pan },
        handle: null,
        originalElements: [],
      };
      return;
    }

    // Object Eraser (skips locked objects)
    if (currentTool === 'eraser') {
      interactionRef.current = { ...interactionRef.current, mode: 'erasing', startWorld: world, startScreen: screen };
      const hit = [...elements].reverse().find((el) => !el.locked && hitTestElement(world.x, world.y, el));
      if (hit) {
        commitHistory(elements.filter((el) => el.id !== hit.id));
        setSelectedIds((prev) => prev.filter((id) => id !== hit.id));
      }
      return;
    }

    // Select Mode
    if (currentTool === 'select') {
      if (primarySelected && !primarySelected.locked) {
        const handle = detectResizeHandle(world.x, world.y, primarySelected);
        if (handle) {
          interactionRef.current = {
            ...interactionRef.current,
            mode: 'resizing',
            startWorld: world,
            startScreen: screen,
            startPan: pan,
            handle,
            originalElements: [primarySelected],
          };
          return;
        }
      }

      // Check non-frame elements first, then frames & slides
      const orderedHitList = [
        ...[...elements.filter((el) => el.type !== 'frame' && el.type !== 'slide')].reverse(),
        ...[...elements.filter((el) => el.type === 'frame' || el.type === 'slide')].reverse(),
      ];
      const hit = orderedHitList.find((el) => hitTestElement(world.x, world.y, el));

      if (hit) {
        let nextSel = selectedIds;
        if (e.shiftKey) {
          nextSel = selectedIds.includes(hit.id)
            ? selectedIds.filter((id) => id !== hit.id)
            : [...selectedIds, hit.id];
          setSelectedIds(nextSel);
        } else if (!selectedIds.includes(hit.id)) {
          if (hit.groupId) {
            nextSel = elements.filter((el) => el.groupId === hit.groupId).map((el) => el.id);
          } else {
            nextSel = [hit.id];
          }
          setSelectedIds(nextSel);
        }
        const selSet = new Set(nextSel);
        const movable = elements.filter((el) => selSet.has(el.id) && !el.locked);
        interactionRef.current = {
          ...interactionRef.current,
          mode: movable.length > 0 ? 'moving' : 'idle',
          startWorld: world,
          startScreen: screen,
          startPan: pan,
          handle: null,
          originalElements: movable,
        };
      } else {
        setSelectedIds([]);
        setMarqueeBox({ x: world.x, y: world.y, w: 0, h: 0 });
        interactionRef.current = {
          ...interactionRef.current,
          mode: 'marquee',
          startWorld: world,
          startScreen: screen,
          startPan: pan,
          handle: null,
          originalElements: [],
        };
      }
      return;
    }

    // Single-click Text & Sticky Note
    const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (currentTool === 'text') {
      const newTextEl: SceneElement = {
        id,
        type: 'text',
        x: snap(world.x - 90),
        y: snap(world.y - 24),
        width: 180,
        height: 48,
        strokeColor,
        fillColor: 'transparent',
        strokeWidth,
        strokeStyle,
        opacity,
        text: 'Type here',
        fontSize,
        fontFamily,
        fontWeight,
        fontStyle,
        textAlign,
      };
      commitHistory([...elements, newTextEl]);
      setCurrentTool('select');
      startEditingElement(newTextEl);
      return;
    }

    if (currentTool === 'sticky') {
      const matchedSticky = STICKY_COLORS.find((s) => s.bg === fillColor) || STICKY_COLORS[0];
      const newSticky: SceneElement = {
        id,
        type: 'sticky',
        x: snap(world.x - 80),
        y: snap(world.y - 65),
        width: 160,
        height: 130,
        strokeColor: matchedSticky.border,
        fillColor: matchedSticky.bg,
        strokeWidth: 1.5,
        strokeStyle: 'solid',
        opacity,
        text: 'Sticky Note',
        fontSize: Math.min(20, fontSize),
        fontFamily,
        fontWeight,
        fontStyle,
        textAlign,
      };
      commitHistory([...elements, newSticky]);
      setCurrentTool('select');
      startEditingElement(newSticky);
      return;
    }

    // Drag-to-draw tools
    const sx = snap(world.x);
    const sy = snap(world.y);
    let initialDraft: SceneElement;

    if (currentTool === 'pen' || currentTool === 'chalk' || currentTool === 'highlighter') {
      initialDraft = {
        id,
        type: currentTool,
        x: world.x,
        y: world.y,
        width: 0,
        height: 0,
        points: [{ x: world.x, y: world.y }],
        strokeColor,
        fillColor: 'transparent',
        strokeWidth: currentTool === 'highlighter' ? strokeWidth * 5 : strokeWidth,
        strokeStyle: 'solid',
        opacity: currentTool === 'highlighter' ? 0.35 : opacity,
      };
    } else if (currentTool === 'line' || currentTool === 'arrow' || currentTool === 'double_arrow') {
      const startSnap = findNearestAnchor(world.x, world.y, elements);
      const startPt = startSnap ? startSnap.point : { x: sx, y: sy };
      initialDraft = {
        id,
        type: currentTool,
        x: startPt.x,
        y: startPt.y,
        width: 0,
        height: 0,
        points: [startPt, startPt],
        strokeColor,
        fillColor: 'transparent',
        strokeWidth,
        strokeStyle,
        opacity,
        fontFamily,
        fontSize: Math.max(12, Math.min(18, fontSize)),
        routeType,
        startBinding: startSnap ? { elementId: startSnap.element.id, anchor: startSnap.anchor } : undefined,
      };
    } else {
      initialDraft = {
        id,
        type: currentTool as SceneElement['type'],
        x: sx,
        y: sy,
        width: 0,
        height: 0,
        strokeColor,
        fillColor:
          (currentTool === 'frame' || currentTool === 'slide') && fillColor === 'transparent'
            ? currentTool === 'slide'
              ? 'transparent'
              : 'rgba(99,102,241,0.03)'
            : fillColor,
        strokeWidth,
        strokeStyle: currentTool === 'frame' || currentTool === 'slide' ? 'dashed' : strokeStyle,
        opacity,
        fontFamily,
        fontSize: Math.min(22, fontSize),
        fontWeight,
        fontStyle,
        textAlign,
        iconName: currentTool === 'icon' ? selectedIconName : undefined,
        text:
          currentTool === 'icon'
            ? DIAGRAM_ICONS.find((i) => i.id === selectedIconName)?.label
            : currentTool === 'frame'
            ? 'Zone / Group'
            : currentTool === 'slide'
            ? `Slide ${slidesList.length + 1}`
            : undefined,
      };
    }

    setSelectedIds([]);
    setDraftElement(initialDraft);
    interactionRef.current = {
      ...interactionRef.current,
      mode: 'drawing',
      startWorld: { x: sx, y: sy },
      startScreen: screen,
      startPan: pan,
      handle: null,
      originalElements: [],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = interactionRef.current;
    const { world, screen } = screenToWorld(e.clientX, e.clientY);

    const isConnectorTool = currentTool === 'line' || currentTool === 'arrow' || currentTool === 'double_arrow';
    if (state.mode === 'idle') {
      if (isConnectorTool) {
        const snapPt = findNearestAnchor(world.x, world.y, elements);
        setHoveredAnchor(snapPt ? { elementId: snapPt.element.id, anchor: snapPt.anchor, point: snapPt.point } : null);
      } else if (hoveredAnchor) {
        setHoveredAnchor(null);
      }
      return;
    }

    if (state.mode === 'laser') {
      laserTrailRef.current.push({ x: world.x, y: world.y, t: Date.now() });
      setLaserTick((v) => (v + 1) % 10000);
      return;
    }

    if (state.mode === 'panning') {
      setPan({
        x: state.startPan.x + (screen.x - state.startScreen.x),
        y: state.startPan.y + (screen.y - state.startScreen.y),
      });
      return;
    }

    if (state.mode === 'erasing') {
      const hit = [...elements].reverse().find((el) => !el.locked && hitTestElement(world.x, world.y, el));
      if (hit) commitHistory(elements.filter((el) => el.id !== hit.id));
      return;
    }

    if (state.mode === 'moving' && state.originalElements.length > 0) {
      const dx = snap(world.x - state.startWorld.x);
      const dy = snap(world.y - state.startWorld.y);
      const movedMap = new Map(state.originalElements.map((orig) => [orig.id, moveElement(orig, dx, dy)]));
      setElements((prev) => syncBoundConnectors(prev.map((el) => movedMap.get(el.id) || el)));
      return;
    }

    if (state.mode === 'marquee') {
      const x = Math.min(state.startWorld.x, world.x);
      const y = Math.min(state.startWorld.y, world.y);
      const w = Math.abs(world.x - state.startWorld.x);
      const h = Math.abs(world.y - state.startWorld.y);
      setMarqueeBox({ x, y, w, h });
      return;
    }

    if (state.mode === 'resizing' && state.originalElements[0] && state.handle) {
      const orig = state.originalElements[0];
      const b = normalizeBounds(orig);
      const wx = snap(world.x);
      const wy = snap(world.y);

      if ((orig.type === 'line' || orig.type === 'arrow' || orig.type === 'double_arrow') && orig.points && orig.points.length >= 2) {
        const [p1, p2] = orig.points;
        const movingStart = state.handle === 'p1' || state.handle === 'nw' || state.handle === 'sw';
        const anchorSnap = findNearestAnchor(world.x, world.y, elements, [orig.id]);
        setHoveredAnchor(anchorSnap ? { elementId: anchorSnap.element.id, anchor: anchorSnap.anchor, point: anchorSnap.point } : null);
        const snapPt = anchorSnap ? anchorSnap.point : { x: wx, y: wy };
        const binding = anchorSnap ? { elementId: anchorSnap.element.id, anchor: anchorSnap.anchor } : undefined;
        const nextPts = movingStart ? [snapPt, p2] : [p1, snapPt];
        setElements((prev) =>
          prev.map((el) =>
            el.id === orig.id
              ? {
                  ...el,
                  points: nextPts,
                  startBinding: movingStart ? binding : el.startBinding,
                  endBinding: movingStart ? el.endBinding : binding,
                }
              : el
          )
        );
        return;
      }

      let left = b.x;
      let top = b.y;
      let right = b.x + b.width;
      let bottom = b.y + b.height;

      if (state.handle === 'nw') {
        left = Math.min(wx, right - 24);
        top = Math.min(wy, bottom - 24);
      } else if (state.handle === 'ne') {
        right = Math.max(wx, left + 24);
        top = Math.min(wy, bottom - 24);
      } else if (state.handle === 'sw') {
        left = Math.min(wx, right - 24);
        bottom = Math.max(wy, top + 24);
      } else if (state.handle === 'se') {
        right = Math.max(wx, left + 24);
        bottom = Math.max(wy, top + 24);
      }

      setElements((prev) =>
        syncBoundConnectors(
          prev.map((el) =>
            el.id === orig.id ? { ...el, x: left, y: top, width: right - left, height: bottom - top } : el
          )
        )
      );
      return;
    }

    if (state.mode === 'drawing' && draftElement) {
      if (draftElement.type === 'pen' || draftElement.type === 'chalk' || draftElement.type === 'highlighter') {
        setDraftElement({
          ...draftElement,
          points: [...(draftElement.points || []), { x: world.x, y: world.y }],
        });
      } else if (draftElement.type === 'line' || draftElement.type === 'arrow' || draftElement.type === 'double_arrow') {
        const endSnap = findNearestAnchor(world.x, world.y, elements);
        setHoveredAnchor(endSnap ? { elementId: endSnap.element.id, anchor: endSnap.anchor, point: endSnap.point } : null);
        const endPt = endSnap ? endSnap.point : { x: snap(world.x), y: snap(world.y) };
        setDraftElement({
          ...draftElement,
          points: [draftElement.points?.[0] || state.startWorld, endPt],
          endBinding: endSnap ? { elementId: endSnap.element.id, anchor: endSnap.anchor } : undefined,
        });
      } else {
        const ex = snap(world.x);
        const ey = snap(world.y);
        setDraftElement({
          ...draftElement,
          width: ex - state.startWorld.x,
          height: ey - state.startWorld.y,
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = interactionRef.current;
    if (state.mode === 'idle') return;
    canvasRef.current?.releasePointerCapture(e.pointerId);

    setHoveredAnchor(null);
    if (state.mode === 'moving' || state.mode === 'resizing') {
      commitHistory(syncBoundConnectors(elements));
    } else if (state.mode === 'marquee') {
      if (marqueeBox && marqueeBox.w > 6 && marqueeBox.h > 6) {
        const matched = elements.filter((el) => {
          const b = normalizeBounds(el);
          return (
            b.x < marqueeBox.x + marqueeBox.w &&
            b.x + b.width > marqueeBox.x &&
            b.y < marqueeBox.y + marqueeBox.h &&
            b.y + b.height > marqueeBox.y
          );
        });
        setSelectedIds(matched.map((m) => m.id));
      }
      setMarqueeBox(null);
    } else if (state.mode === 'drawing' && draftElement) {
      let finalized = draftElement;
      const b = normalizeBounds(finalized);
      if (
        finalized.type !== 'pen' &&
        finalized.type !== 'chalk' &&
        finalized.type !== 'highlighter' &&
        finalized.type !== 'line' &&
        finalized.type !== 'arrow' &&
        finalized.type !== 'double_arrow' &&
        b.width < 12 &&
        b.height < 12
      ) {
        const defaultW =
          finalized.type === 'icon' ? 92 : finalized.type === 'slide' ? 800 : finalized.type === 'frame' ? 320 : 140;
        const defaultH =
          finalized.type === 'icon' ? 84 : finalized.type === 'slide' ? 450 : finalized.type === 'frame' ? 200 : 80;
        finalized = {
          ...finalized,
          x: finalized.x - defaultW / 2,
          y: finalized.y - defaultH / 2,
          width: defaultW,
          height: defaultH,
        };
      } else if (
        finalized.type !== 'pen' &&
        finalized.type !== 'chalk' &&
        finalized.type !== 'highlighter' &&
        finalized.type !== 'line' &&
        finalized.type !== 'arrow' &&
        finalized.type !== 'double_arrow'
      ) {
        finalized = { ...finalized, x: b.x, y: b.y, width: b.width, height: b.height };
      }

      commitHistory([...elements, finalized]);
      setDraftElement(null);

      if (
        finalized.type !== 'pen' &&
        finalized.type !== 'chalk' &&
        finalized.type !== 'highlighter' &&
        finalized.type !== 'line' &&
        finalized.type !== 'arrow' &&
        finalized.type !== 'double_arrow'
      ) {
        setSelectedIds([finalized.id]);
        setCurrentTool('select');
      }
    }

    interactionRef.current.mode = 'idle';
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { world } = screenToWorld(e.clientX, e.clientY);
    const hit = [...elements].reverse().find((el) => hitTestElement(world.x, world.y, el));
    if (hit && hit.type !== 'pen' && hit.type !== 'chalk' && hit.type !== 'highlighter' && hit.type !== 'image') {
      startEditingElement(hit);
    }
  };

  // Trackpad two-finger pan & Ctrl/Cmd+Wheel cursor zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      applyZoom(zoom + delta, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    } else if (currentTool === 'hand') {
      e.preventDefault();
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  };

  const handleClear = () => {
    commitHistory([]);
    setSelectedIds([]);
    setEditingId(null);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  const handleApplyTemplate = (tpl: 'architecture' | 'flowchart' | 'mindmap') => {
    const items = createStarterTemplate(tpl);
    commitHistory(items);
    setSelectedIds([]);
    setPan({ x: 0, y: 0 });
    setZoom(1);
    setCurrentTool('select');
    setShowTemplates(false);
  };

  const handleSaveJson = () => {
    const blob = new Blob([JSON.stringify({ version: 2, canvasBg, boardRenderStyle, elements }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-board-${Date.now()}.localkit.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleLoadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.elements)) {
          commitHistory(parsed.elements);
          if (parsed.canvasBg) setCanvasBg(parsed.canvasBg);
          setSelectedIds([]);
        }
      } catch {
        alert('Invalid diagram JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => placeImageDataUrl(String(reader.result));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const editingEl = elements.find((e) => e.id === editingId);
  const editingScreenBounds = editingEl ? normalizeBounds(editingEl) : null;

  const toolBtnClass = (active: boolean) =>
    `p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
      active
        ? 'bg-indigo-600 text-white shadow-2xs'
        : isDarkBoard
        ? 'text-slate-300 hover:bg-slate-700'
        : 'text-slate-600 hover:bg-slate-100'
    }`;

  const groupClass = `flex items-center gap-0.5 p-1 rounded-xl border shadow-2xs shrink-0 transition-colors ${
    isDarkBoard ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200/80'
  }`;

  const dividerClass = `h-4 w-px mx-1 shrink-0 ${isDarkBoard ? 'bg-slate-700' : 'bg-slate-200'}`;

  const activeStrokeColor = primarySelected ? primarySelected.strokeColor : strokeColor;
  const activeFillColor = primarySelected ? primarySelected.fillColor : fillColor;
  const activeStrokeStyle = primarySelected ? primarySelected.strokeStyle : strokeStyle;
  const activeStrokeWidth = primarySelected ? primarySelected.strokeWidth : strokeWidth;
  const activeOpacity = primarySelected ? primarySelected.opacity : opacity;
  const activeFontFamily = primarySelected?.fontFamily || fontFamily;
  const activeFontSize = primarySelected?.fontSize || fontSize;
  const activeFontWeight = primarySelected?.fontWeight || fontWeight;
  const activeFontStyle = primarySelected?.fontStyle || fontStyle;
  const activeTextAlign = primarySelected?.textAlign || textAlign;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      <div className="flex items-center justify-between mb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Tools</span>
        </Link>
        <ShareToolButton toolName="Diagram Whiteboard & Chalkboard Studio" slug="whiteboard" />
      </div>

      {/* Header & Exports */}
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span>Diagramming, Whiteboard &amp; Chalkboard Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Whiteboard, Chalkboard &amp; Diagram Studio
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Infinite pan &amp; zoom, hand tool, laser pointer, custom fonts, 24+ icons, image paste &amp; annotation, chalkboard mode, and SVG/PNG/PDF exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowTemplates((v) => !v);
                setShowMoreShapes(false);
                setShowIconPicker(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-amber-600" />
              <span>Templates</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {showTemplates && (
              <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('architecture')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-indigo-50 font-semibold text-slate-700 cursor-pointer"
                >
                  ☁️ Cloud Architecture
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('flowchart')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-indigo-50 font-semibold text-slate-700 cursor-pointer"
                >
                  🔀 Decision Flowchart
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate('mindmap')}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-indigo-50 font-semibold text-slate-700 cursor-pointer"
                >
                  🧠 Brainstorm Mind Map
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCodeModal(true)}
            title="Diagram as Code / Mermaid Importer (Ctrl+E)"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Code</span>
          </button>

          {slidesList.length > 0 ? (
            <button
              type="button"
              onClick={handleStartPresentation}
              title="Present Slide Deck"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Present ({slidesList.length})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAddSlide}
              title="Add 16:9 Presentation Slide Frame"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">+ Slide</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveJson}
            title="Save Editable Board JSON"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            title="Load Saved Board JSON"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold shadow-2xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Load</span>
          </button>
          <input ref={jsonInputRef} type="file" accept=".json" className="hidden" onChange={handleLoadJson} />
          <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            title="Export High-DPI PNG / SVG / PDF / Slides"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fullscreen</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STUDIO WORKSPACE                                                      */}
      {/* ===================================================================== */}
      <div
        className={
          isMaximized
            ? `fixed inset-0 z-50 flex flex-col h-screen w-screen overflow-hidden select-none transition-colors ${
                canvasBg === 'chalkboard' ? 'bg-[#153b2b]' : isDarkBoard ? 'bg-[#0b1120]' : 'bg-white'
              }`
            : `rounded-3xl border shadow-md overflow-hidden transition-colors ${
                canvasBg === 'chalkboard'
                  ? 'bg-[#153b2b] border-emerald-950'
                  : isDarkBoard
                  ? 'bg-[#0b1120] border-slate-800'
                  : 'bg-white border-slate-200/90'
              }`
        }
      >
        {/* PRIMARY TOOLBAR (hidden in Zen / Presentation Mode) */}
        {!isZenMode && !isPresenting && (
        <div
          className={`p-2 sm:p-2.5 border-b flex items-center lg:flex-wrap gap-1.5 sm:gap-2 shrink-0 overflow-x-auto lg:overflow-visible no-scrollbar transition-colors ${
            isDarkBoard
              ? 'bg-slate-900/95 border-slate-800 text-slate-100'
              : 'bg-slate-50/80 border-slate-200/70 text-slate-700'
          }`}
        >
          {/* Select, Hand & Laser Pointer */}
          <div className={groupClass}>
            <button onClick={() => setCurrentTool('select')} title="Select / Box-Select (V)" className={toolBtnClass(currentTool === 'select')}>
              <MousePointer2 className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('hand')} title="Hand / Pan Tool (H or Space+Drag)" className={toolBtnClass(currentTool === 'hand')}>
              <Hand className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('laser')} title="Live Laser Pointer (K)" className={toolBtnClass(currentTool === 'laser')}>
              <Pointer className={`w-4 h-4 ${currentTool === 'laser' ? 'text-white' : 'text-rose-500'}`} />
            </button>
          </div>

          {/* Brushes & Eraser */}
          <div className={groupClass}>
            <button onClick={() => setCurrentTool('pen')} title="Smooth Pen (P)" className={toolBtnClass(currentTool === 'pen')}>
              <PenTool className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('chalk')} title="Textured Chalk Brush (C)" className={toolBtnClass(currentTool === 'chalk')}>
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('highlighter')} title="Highlighter (M)" className={toolBtnClass(currentTool === 'highlighter')}>
              <Highlighter className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('eraser')} title="Object Eraser (E)" className={toolBtnClass(currentTool === 'eraser')}>
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* Connectors & Shapes */}
          <div className={groupClass}>
            <button onClick={() => setCurrentTool('arrow')} title="Arrow Connector (A)" className={toolBtnClass(currentTool === 'arrow')}>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('double_arrow')} title="Two-Way Connector" className={toolBtnClass(currentTool === 'double_arrow')}>
              <MoveHorizontal className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('line')} title="Line (L)" className={toolBtnClass(currentTool === 'line')}>
              <Minus className="w-4 h-4" />
            </button>
            <div className={dividerClass} />
            <button onClick={() => setCurrentTool('rectangle')} title="Rectangle (R)" className={toolBtnClass(currentTool === 'rectangle')}>
              <Square className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('diamond')} title="Diamond Decision (D)" className={toolBtnClass(currentTool === 'diamond')}>
              <Diamond className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('circle')} title="Circle / Ellipse (O)" className={toolBtnClass(currentTool === 'circle')}>
              <Circle className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('cylinder')} title="Database Cylinder" className={toolBtnClass(currentTool === 'cylinder')}>
              <Database className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('cloud')} title="Cloud Shape" className={toolBtnClass(currentTool === 'cloud')}>
              <Cloud className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setShowMoreShapes((v) => !v);
                setShowIconPicker(false);
                setShowTemplates(false);
              }}
              title="More Shapes (Frame, Callout, Star, Hex, Triangle)"
              className={`px-2 py-1.5 rounded-lg flex items-center gap-1 text-xs font-bold cursor-pointer ${
                ['rounded_rect', 'triangle', 'parallelogram', 'hexagon', 'star', 'callout', 'frame'].includes(currentTool) || showMoreShapes
                  ? 'bg-indigo-600 text-white'
                  : isDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Shapes className="w-4 h-4" />
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {/* Text, Sticky, Icons, Image */}
          <div className={groupClass}>
            <button onClick={() => setCurrentTool('text')} title="Text Box (T)" className={toolBtnClass(currentTool === 'text')}>
              <Type className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('sticky')} title="Sticky Note (S)" className={toolBtnClass(currentTool === 'sticky')}>
              <StickyNote className="w-4 h-4" />
            </button>
            <button onClick={() => setCurrentTool('frame')} title="Zone / Container Frame (F)" className={toolBtnClass(currentTool === 'frame')}>
              <Frame className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setShowIconPicker((v) => !v);
                setShowMoreShapes(false);
                setShowTemplates(false);
              }}
              title="24+ Architecture & Flow Icons"
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 text-xs font-bold cursor-pointer ${
                currentTool === 'icon' || showIconPicker
                  ? 'bg-indigo-600 text-white'
                  : isDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Smile className="w-4 h-4" />
              <span>Icons</span>
            </button>
            <button
              onClick={() => imageInputRef.current?.click()}
              title="Upload Image or Paste (Ctrl+V) to Annotate"
              className={toolBtnClass(false)}
            >
              <ImagePlus className="w-4 h-4" />
            </button>
          </div>

          {/* Board Surfaces */}
          <div className={groupClass}>
            <button onClick={() => handleBgChange('white')} title="Whiteboard" className={toolBtnClass(canvasBg === 'white')}>
              <Sun className="w-4 h-4" />
            </button>
            <button onClick={() => handleBgChange('dots')} title="Dot Grid" className={toolBtnClass(canvasBg === 'dots')}>
              <Grid className="w-4 h-4" />
            </button>
            <button onClick={() => handleBgChange('grid')} title="Blueprint Grid" className={toolBtnClass(canvasBg === 'grid')}>
              <span className="text-[11px] font-mono font-bold px-0.5">#</span>
            </button>
            <button
              onClick={() => handleBgChange('chalkboard')}
              title="Classic Green Chalkboard"
              className={`px-2 py-1.5 rounded-lg flex items-center gap-1 text-xs font-bold cursor-pointer transition-colors ${
                canvasBg === 'chalkboard'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : isDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span className="hidden xl:inline">Chalkboard</span>
            </button>
            <button onClick={() => handleBgChange('dark')} title="Obsidian Dark Mode" className={toolBtnClass(canvasBg === 'dark')}>
              <Moon className="w-4 h-4" />
            </button>
            <div className={dividerClass} />
            <button
              type="button"
              onClick={() => setBoardRenderStyle((s) => (s === 'clean' ? 'sketch' : 'clean'))}
              title="Toggle Clean CAD vs Hand-Drawn Sketch Style"
              className={`px-2 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                boardRenderStyle === 'sketch'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : isDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {boardRenderStyle === 'sketch' ? 'Sketch' : 'Clean'}
            </button>
          </div>

          {/* History, Clear, Zen, Maximize */}
          <div className={groupClass}>
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Undo (Ctrl+Z)"
              className={`p-2 rounded-lg disabled:opacity-30 cursor-pointer ${
                isDarkBoard ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Redo (Ctrl+Y)"
              className={`p-2 rounded-lg disabled:opacity-30 cursor-pointer ${
                isDarkBoard ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleClear}
              title="Clear Entire Board"
              className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setIsZenMode(true);
                setIsMaximized(true);
              }}
              title="Zen Distraction-Free Mode (Alt+Z)"
              className={toolBtnClass(isZenMode)}
            >
              <EyeOff className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              title={isMaximized ? 'Exit Fullscreen (Esc)' : 'Fullscreen Studio'}
              className={toolBtnClass(isMaximized)}
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
        )}

        {/* CONTEXTUAL STYLE & TEXT/FONT BAR (hidden in Zen / Presentation Mode) */}
        {!isZenMode && !isPresenting && (
        <div
          className={`px-3 py-2 border-b flex flex-col gap-2 text-xs transition-colors shrink-0 ${
            isDarkBoard
              ? 'bg-slate-900/75 border-slate-800 text-slate-300'
              : 'bg-white border-slate-100 text-slate-600'
          }`}
        >
          {/* Row 1: Stroke, Fill, Dash Style, Width & Opacity */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {/* Stroke Colors */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-bold uppercase opacity-60 mr-0.5">Stroke:</span>
              {STROKE_COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setStrokeColor(c.value);
                    if (selectedIds.length > 0) updateSelectedStyle({ strokeColor: c.value });
                    if (currentTool === 'eraser') setCurrentTool('pen');
                  }}
                  title={c.name}
                  style={{ backgroundColor: c.value }}
                  className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                    activeStrokeColor === c.value
                      ? 'scale-125 border-indigo-500 ring-2 ring-indigo-300'
                      : c.name === 'White' && !isDarkBoard
                      ? 'border-slate-300'
                      : 'border-transparent hover:scale-110'
                  }`}
                />
              ))}
              <input
                type="color"
                value={activeStrokeColor.startsWith('#') ? activeStrokeColor : '#4f46e5'}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  if (selectedIds.length > 0) updateSelectedStyle({ strokeColor: e.target.value });
                }}
                title="Custom Stroke Color"
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
            </div>

            {/* Fill Colors */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-bold uppercase opacity-60 mr-0.5">Fill:</span>
              {FILL_SWATCHES.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => {
                    setFillColor(f.value);
                    if (selectedIds.length > 0) updateSelectedStyle({ fillColor: f.value });
                  }}
                  title={`Fill: ${f.name}`}
                  style={{
                    backgroundColor: f.value === 'transparent' ? 'transparent' : f.value,
                    backgroundImage:
                      f.value === 'transparent'
                        ? 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%)'
                        : undefined,
                    backgroundSize: f.value === 'transparent' ? '8px 8px' : undefined,
                  }}
                  className={`w-5 h-5 rounded-md border transition-transform cursor-pointer ${
                    activeFillColor === f.value
                      ? 'scale-125 border-indigo-500 ring-2 ring-indigo-200'
                      : 'border-slate-300 hover:scale-110'
                  }`}
                />
              ))}
            </div>

            {/* Stroke Style, Width & Opacity */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['solid', 'dashed', 'dotted'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStrokeStyle(st);
                    if (selectedIds.length > 0) updateSelectedStyle({ strokeStyle: st });
                  }}
                  className={`px-2 h-6 rounded text-[11px] font-bold capitalize border cursor-pointer ${
                    activeStrokeStyle === st
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : isDarkBoard
                      ? 'bg-slate-800 border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
              <div className="flex items-center gap-1 ml-1">
                <span className="text-[10px] font-bold uppercase opacity-60">W:</span>
                <input
                  type="range"
                  min="1"
                  max="16"
                  value={activeStrokeWidth}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setStrokeWidth(val);
                    if (selectedIds.length > 0) updateSelectedStyle({ strokeWidth: val });
                  }}
                  title="Stroke Width"
                  className="w-14 accent-indigo-600 cursor-pointer"
                />
                <span className="font-mono text-[11px] font-bold w-7">{activeStrokeWidth}px</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold uppercase opacity-60">α:</span>
                <input
                  type="range"
                  min="20"
                  max="100"
                  step="5"
                  value={Math.round(activeOpacity * 100)}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) / 100;
                    setOpacity(val);
                    if (selectedIds.length > 0) updateSelectedStyle({ opacity: val });
                  }}
                  title="Opacity"
                  className="w-12 accent-indigo-600 cursor-pointer"
                />
                <span className="font-mono text-[11px] font-bold w-8">{Math.round(activeOpacity * 100)}%</span>
              </div>
              {(currentTool === 'arrow' ||
                currentTool === 'double_arrow' ||
                currentTool === 'line' ||
                primarySelected?.type === 'arrow' ||
                primarySelected?.type === 'double_arrow' ||
                primarySelected?.type === 'line') && (
                <div className="flex items-center gap-1 ml-1">
                  <span className="text-[10px] font-bold uppercase opacity-60">Route:</span>
                  {(['straight', 'elbow', 'curved'] as const).map((rt) => {
                    const activeRt = primarySelected?.routeType || routeType;
                    return (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => {
                          setRouteType(rt);
                          if (selectedIds.length > 0) updateSelectedStyle({ routeType: rt });
                        }}
                        className={`px-2 h-6 rounded text-[11px] font-bold capitalize border cursor-pointer ${
                          activeRt === rt
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : isDarkBoard
                            ? 'bg-slate-800 border-slate-700 text-slate-300'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        {rt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Row 2: Text Typography Controls (left) & Selection Actions (right — zero layout shift) */}
          <div className={`flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t min-h-[34px] ${isDarkBoard ? 'border-slate-800/80' : 'border-slate-100'}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase opacity-60 mr-0.5">Font:</span>
              <select
                value={activeFontFamily}
                onChange={(e) => {
                  const val = e.target.value as FontFamilyChoice;
                  setFontFamily(val);
                  if (selectedIds.length > 0) updateSelectedStyle({ fontFamily: val });
                }}
                aria-label="Font Family"
                className={`h-7 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  isDarkBoard ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {Object.entries(FONT_FAMILY_MAP).map(([key, info]) => (
                  <option key={key} value={key}>
                    {info.label}
                  </option>
                ))}
              </select>

              <select
                value={activeFontSize}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFontSize(val);
                  if (selectedIds.length > 0) updateSelectedStyle({ fontSize: val });
                }}
                aria-label="Font Size"
                className={`h-7 px-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  isDarkBoard ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {[12, 14, 16, 18, 22, 28, 36, 48].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}px
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  const next = activeFontWeight === 'bold' ? 'normal' : 'bold';
                  setFontWeight(next);
                  if (selectedIds.length > 0) updateSelectedStyle({ fontWeight: next });
                }}
                title="Bold Text"
                className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                  activeFontWeight === 'bold'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : isDarkBoard
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = activeFontStyle === 'italic' ? 'normal' : 'italic';
                  setFontStyle(next);
                  if (selectedIds.length > 0) updateSelectedStyle({ fontStyle: next });
                }}
                title="Italic Text"
                className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                  activeFontStyle === 'italic'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : isDarkBoard
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>

              <div className={`inline-flex h-7 rounded-lg border overflow-hidden ${isDarkBoard ? 'border-slate-700' : 'border-slate-200'}`}>
                {(
                  [
                    { id: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                    { id: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                    { id: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setTextAlign(a.id);
                      if (selectedIds.length > 0) updateSelectedStyle({ textAlign: a.id });
                    }}
                    title={`Align ${a.id}`}
                    className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${
                      activeTextAlign === a.id
                        ? 'bg-indigo-600 text-white'
                        : isDarkBoard
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {a.icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Selection Actions */}
            {selectedIds.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedIds.length > 1 && (
                  <div className={`inline-flex h-7 rounded-lg border overflow-hidden ${isDarkBoard ? 'border-slate-700' : 'border-slate-200'}`}>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('left')}
                      title="Align Left Edges"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignStartVertical className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('centerX')}
                      title="Align Horizontal Centers"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignCenterVertical className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('right')}
                      title="Align Right Edges"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignEndVertical className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('top')}
                      title="Align Top Edges"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer border-l ${isDarkBoard ? 'border-slate-700 bg-slate-800 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignStartHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('centerY')}
                      title="Align Vertical Centers"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignCenterHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAlignSelected('bottom')}
                      title="Align Bottom Edges"
                      className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                    >
                      <AlignEndHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {primarySelected &&
                  !primarySelected.locked &&
                  primarySelected.type !== 'pen' &&
                  primarySelected.type !== 'chalk' &&
                  primarySelected.type !== 'highlighter' &&
                  primarySelected.type !== 'image' && (
                    <button
                      type="button"
                      onClick={() => startEditingElement(primarySelected)}
                      className="h-7 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Edit Text
                    </button>
                  )}
                {selectedIds.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handleGroupSelected}
                      title="Group Elements (Ctrl+G)"
                      className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${isDarkBoard ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'}`}
                    >
                      <Group className="w-3.5 h-3.5" />
                    </button>
                    {elements.some((e) => selectedIds.includes(e.id) && e.groupId) && (
                      <button
                        type="button"
                        onClick={handleUngroupSelected}
                        title="Ungroup (Ctrl+Shift+G)"
                        className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${isDarkBoard ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'}`}
                      >
                        <Ungroup className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={handleToggleLockSelected}
                  title="Lock / Unlock (Ctrl+Shift+L)"
                  className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                    elements.filter((e) => selectedIds.includes(e.id)).every((e) => e.locked)
                      ? 'bg-amber-500 text-white border-amber-500'
                      : isDarkBoard
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {elements.filter((e) => selectedIds.includes(e.id)).every((e) => e.locked) ? (
                    <Unlock className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSelected}
                  title="Duplicate (Ctrl+D)"
                  className={`h-7 w-7 inline-flex items-center justify-center rounded-lg border cursor-pointer ${isDarkBoard ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'}`}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <div className={`inline-flex h-7 rounded-lg border overflow-hidden ${isDarkBoard ? 'border-slate-700' : 'border-slate-200'}`}>
                  <button
                    type="button"
                    onClick={handleBringToFront}
                    title="Bring to Front (Ctrl+Shift+])"
                    className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <ChevronsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleBringForward}
                    title="Bring Forward (Ctrl+])"
                    className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSendBackward}
                    title="Send Backward (Ctrl+[)"
                    className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToBack}
                    title="Send to Back (Ctrl+Shift+[)"
                    className={`w-7 h-full inline-flex items-center justify-center cursor-pointer ${isDarkBoard ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <ChevronsDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  title="Delete Selected (Del)"
                  className="h-7 w-7 inline-flex items-center justify-center rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <span className="hidden lg:inline text-[11px] opacity-55">
                Press <strong>/</strong> for Icons • <strong>Ctrl+E</strong> Diagram Code • <strong>Alt+Z</strong> Zen Mode
              </span>
            )}
          </div>
        </div>
        )}

        {/* POPOVER: MORE SHAPES */}
        {showMoreShapes && (
          <div className="relative z-40">
            <div className="mx-3 mt-2 p-3 rounded-2xl bg-white border border-slate-200 shadow-xl inline-flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-400 uppercase text-[10px] mr-1">More Shapes:</span>
              {[
                { id: 'rounded_rect' as ToolType, label: 'Rounded Box', icon: <Square className="w-3.5 h-3.5 rounded" /> },
                { id: 'frame' as ToolType, label: 'Zone Frame', icon: <Frame className="w-3.5 h-3.5" /> },
                { id: 'slide' as ToolType, label: '16:9 Slide', icon: <Presentation className="w-3.5 h-3.5" /> },
                { id: 'callout' as ToolType, label: 'Callout Bubble', icon: <MessageSquare className="w-3.5 h-3.5" /> },
                { id: 'star' as ToolType, label: 'Star', icon: <Star className="w-3.5 h-3.5" /> },
                { id: 'triangle' as ToolType, label: 'Triangle', icon: <Triangle className="w-3.5 h-3.5" /> },
                { id: 'parallelogram' as ToolType, label: 'I/O Node', icon: <Shapes className="w-3.5 h-3.5" /> },
                { id: 'hexagon' as ToolType, label: 'Microservice Hex', icon: <Hexagon className="w-3.5 h-3.5" /> },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setCurrentTool(s.id);
                    setShowMoreShapes(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                    currentTool === s.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                  }`}
                >
                  {s.icon}
                  <span>{s.label}</span>
                </button>
              ))}
              <button type="button" onClick={() => setShowMoreShapes(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* POPOVER: 34+ SEARCHABLE ARCHITECTURE & FLOW ICONS */}
        {showIconPicker && (
          <div className="relative z-40">
            <div className="mx-3 mt-2 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xl max-w-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-100">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Insert System &amp; Flow Icon ({DIAGRAM_ICONS.length})
                </span>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      ref={iconSearchRef}
                      type="text"
                      value={iconQuery}
                      onChange={(e) => setIconQuery(e.target.value)}
                      placeholder="Filter icons (redis, kafka...)"
                      className="pl-8 pr-3 py-1 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48"
                    />
                  </div>
                  <button type="button" onClick={() => setShowIconPicker(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-60 overflow-y-auto">
                {DIAGRAM_ICONS.filter(
                  (ic) =>
                    !iconQuery.trim() ||
                    ic.label.toLowerCase().includes(iconQuery.trim().toLowerCase()) ||
                    ic.id.toLowerCase().includes(iconQuery.trim().toLowerCase())
                ).map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => {
                      setSelectedIconName(ic.id);
                      setCurrentTool('icon');
                      setShowIconPicker(false);
                    }}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                      currentTool === 'icon' && selectedIconName === ic.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300 hover:bg-white text-slate-700'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                      {ic.rects?.map((r, idx) => (
                        <rect key={idx} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.rx || 0} />
                      ))}
                      {ic.circles?.map((c, idx) => (
                        <circle key={idx} cx={c.cx} cy={c.cy} r={c.r} />
                      ))}
                      {ic.paths.map((p, idx) => (
                        <path key={idx} d={p} />
                      ))}
                    </svg>
                    <span className="text-[10px] font-bold leading-tight truncate w-full">{ic.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* INTERACTIVE CANVAS VIEWPORT */}
        <div
          ref={containerRef}
          className={`relative w-full ${isMaximized ? 'flex-1 min-h-0' : 'h-[540px] sm:h-[620px]'} overflow-hidden touch-none select-none ${
            currentTool === 'hand'
              ? 'cursor-grab active:cursor-grabbing'
              : currentTool === 'select'
              ? 'cursor-default'
              : 'cursor-crosshair'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            onWheel={handleWheel}
            className="w-full h-full block touch-none select-none"
          />

          {/* Floating Bottom-Left Zoom, Pan & Snap Controls */}
          {!isPresenting && (
            <div
              className={`absolute bottom-3 left-3 z-30 flex items-center gap-1 p-1 rounded-xl border shadow-lg backdrop-blur-md text-xs ${
                isDarkBoard
                  ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                  : 'bg-white/95 border-slate-200 text-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.15)}
                title="Zoom Out (Ctrl + -)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                title="Reset 100% Zoom (Ctrl + 0)"
                className="px-2 py-1 rounded-lg font-mono text-[11px] font-bold hover:bg-indigo-500/15 cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.15)}
                title="Zoom In (Ctrl + +)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <div className={`h-4 w-px mx-0.5 ${isDarkBoard ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <button
                type="button"
                onClick={handleFitToScreen}
                title="Fit Diagram to Screen"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 cursor-pointer"
              >
                <Scan className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentTool(currentTool === 'hand' ? 'select' : 'hand')}
                title="Toggle Hand / Pan Tool (H)"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  currentTool === 'hand' ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-500/15'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSnapToGrid((v) => !v)}
                title="Snap to 16px Grid"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  snapToGrid ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-500/15'
                }`}
              >
                <Magnet className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Floating Zen Mode Exit Pill */}
          {isZenMode && !isPresenting && (
            <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsZenMode(false);
                  setIsMaximized(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-bold shadow-lg border border-slate-700 cursor-pointer hover:bg-black"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit Zen (Alt+Z / Esc)</span>
              </button>
            </div>
          )}

          {/* Floating Presentation Slide Deck HUD */}
          {isPresenting && slidesList.length > 0 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 p-1.5 rounded-2xl bg-slate-900/95 border border-slate-700 text-white shadow-2xl text-xs">
              <button
                type="button"
                disabled={activeSlideIndex <= 0}
                onClick={() => {
                  const nextIdx = Math.max(0, activeSlideIndex - 1);
                  setActiveSlideIndex(nextIdx);
                  focusSlide(slidesList[nextIdx]);
                }}
                className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                title="Previous Slide (Left Arrow)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono font-bold">
                Slide {activeSlideIndex + 1} / {slidesList.length}
              </span>
              <button
                type="button"
                disabled={activeSlideIndex >= slidesList.length - 1}
                onClick={() => {
                  const nextIdx = Math.min(slidesList.length - 1, activeSlideIndex + 1);
                  setActiveSlideIndex(nextIdx);
                  focusSlide(slidesList[nextIdx]);
                }}
                className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                title="Next Slide (Right Arrow)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="h-4 w-px bg-slate-700" />
              <button
                type="button"
                onClick={() => setCurrentTool(currentTool === 'laser' ? 'hand' : 'laser')}
                className={`px-2.5 py-1.5 rounded-xl font-bold cursor-pointer ${
                  currentTool === 'laser' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Laser (K)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPresenting(false);
                  setIsMaximized(false);
                  setCurrentTool('select');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}

          {/* Inline Text / Label Editor Overlay */}
          {editingId && editingScreenBounds && editingEl && (() => {
            const cw = containerRef.current?.clientWidth || 800;
            const ch = containerRef.current?.clientHeight || 540;
            const edW = Math.min(cw - 16, Math.max(140, editingScreenBounds.width * zoom));
            const edH = Math.max(54, editingScreenBounds.height * zoom);
            const edX = Math.max(8, Math.min(cw - edW - 8, editingScreenBounds.x * zoom + pan.x));
            const edY = Math.max(8, Math.min(ch - edH - 8, editingScreenBounds.y * zoom + pan.y));
            return (
              <textarea
                ref={textAreaRef}
                value={editingText}
                onChange={(e) => setEditingText(e.target.value)}
                onBlur={commitInlineText}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    commitInlineText();
                  } else if (e.key === 'Escape') {
                    setEditingId(null);
                  }
                }}
                style={{
                  left: edX,
                  top: edY,
                  width: edW,
                  height: edH,
                  fontFamily: FONT_FAMILY_MAP[editingEl.fontFamily || fontFamily]?.css,
                  fontSize: `${Math.max(12, Math.round((editingEl.fontSize || fontSize) * zoom))}px`,
                  fontWeight: (editingEl.fontWeight || fontWeight) === 'bold' ? 700 : 500,
                  fontStyle: editingEl.fontStyle || fontStyle,
                  textAlign: editingEl.textAlign || textAlign,
                }}
                className="absolute z-30 p-2 rounded-lg border-2 border-indigo-500 bg-white/95 text-slate-900 shadow-lg focus:outline-none resize-none"
                placeholder="Enter label..."
              />
            );
          })()}

          {/* Onboarding Hint */}
          {elements.length === 0 && !draftElement && (
            <div
              className={`pointer-events-none absolute bottom-14 sm:bottom-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-2xl sm:rounded-full text-[11px] font-semibold backdrop-blur-xs border shadow-xs text-center leading-snug max-w-[calc(100%-24px)] ${
                isDarkBoard
                  ? 'bg-slate-900/75 border-slate-700 text-slate-300'
                  : 'bg-white/85 border-slate-200 text-slate-500'
              }`}
            >
              Draw, drop shapes/icons, paste images (Ctrl+V), hold Space to pan, or load a Template.
            </div>
          )}
        </div>

        {/* BOTTOM STATUS BAR (hidden in Zen / Presentation Mode) */}
        {!isZenMode && !isPresenting && (
        <div
          className={`px-3 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 transition-colors ${
            isDarkBoard
              ? 'bg-slate-900/90 border-slate-800 text-slate-400'
              : 'bg-slate-50/70 border-slate-100 text-slate-500'
          }`}
        >
          <span className="flex items-center gap-1.5 text-emerald-500 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Auto-Saved Locally • {elements.length} object{elements.length === 1 ? '' : 's'}
              {selectedIds.length > 0 && ` • ${selectedIds.length} selected`}
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {isMaximized && (
              <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 font-semibold">
                Press Esc to exit Fullscreen
              </span>
            )}
            <span className="hidden md:inline opacity-80">
              V Select • H Pan • K Laser • / Icons • Ctrl+E Code • Ctrl+G Group • Alt+Z Zen
            </span>
          </div>
        </div>
        )}
      </div>

      {/* MODALS: DIAGRAM AS CODE & EXPORT STUDIO */}
      <DiagramCodeModal
        isOpen={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        elements={elements}
        onApplyElements={(generated, mode) => {
          const next = mode === 'append' ? [...elements, ...generated] : generated;
          commitHistory(next);
          setSelectedIds([]);
          setCurrentTool('select');
          setTimeout(() => {
            const container = containerRef.current;
            const bounds = getSceneContentBounds(next);
            if (!container || !bounds) return;
            const cw = container.clientWidth || 900;
            const ch = container.clientHeight || 600;
            const sc = Math.max(0.25, Math.min(1.5, Math.min((cw - 96) / bounds.width, (ch - 96) / bounds.height)));
            setZoom(sc);
            setPan({ x: cw / 2 - (bounds.x + bounds.width / 2) * sc, y: ch / 2 - (bounds.y + bounds.height / 2) * sc });
          }, 40);
        }}
      />

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        elements={elements}
        selectedIds={selectedIds}
        canvasBg={canvasBg}
        boardRenderStyle={boardRenderStyle}
        pan={pan}
        zoom={zoom}
        viewportWidth={containerRef.current?.clientWidth || 1000}
        viewportHeight={containerRef.current?.clientHeight || 620}
      />

      <div className="mt-10">
        <AdBanner slot="bottom-content" />
      </div>
    </div>
  );
}
