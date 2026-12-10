export type ToolType =
  | 'select'
  | 'hand'
  | 'laser'
  | 'pen'
  | 'chalk'
  | 'highlighter'
  | 'eraser'
  | 'line'
  | 'arrow'
  | 'double_arrow'
  | 'rectangle'
  | 'rounded_rect'
  | 'diamond'
  | 'circle'
  | 'triangle'
  | 'cylinder'
  | 'cloud'
  | 'parallelogram'
  | 'hexagon'
  | 'star'
  | 'callout'
  | 'frame'
  | 'slide'
  | 'text'
  | 'sticky'
  | 'icon'
  | 'image';

export type CanvasBg = 'white' | 'dots' | 'grid' | 'chalkboard' | 'dark';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type FontFamilyChoice = 'sans' | 'hand' | 'serif' | 'mono';
export type TextAlignChoice = 'left' | 'center' | 'right';
export type ConnectorRoute = 'straight' | 'elbow' | 'curved';
export type RenderStyle = 'clean' | 'sketch';
export type AnchorSide = 'top' | 'right' | 'bottom' | 'left';

export interface ConnectorBinding {
  elementId: string;
  anchor: AnchorSide;
}

export interface Point {
  x: number;
  y: number;
}

export interface SceneElement {
  id: string;
  type: Exclude<ToolType, 'select' | 'hand' | 'laser' | 'eraser'>;
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Point[];
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  opacity: number;
  text?: string;
  fontSize?: number;
  fontFamily?: FontFamilyChoice;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: TextAlignChoice;
  textColor?: string;
  iconName?: string;
  imageDataUrl?: string;
  locked?: boolean;
  groupId?: string;
  routeType?: ConnectorRoute;
  startBinding?: ConnectorBinding;
  endBinding?: ConnectorBinding;
  renderStyle?: RenderStyle;
}

export interface IconDef {
  id: string;
  label: string;
  category: 'Architecture' | 'Flow & Business';
  paths: string[];
  circles?: Array<{ cx: number; cy: number; r: number }>;
  rects?: Array<{ x: number; y: number; w: number; h: number; rx?: number }>;
}

export const DIAGRAM_ICONS: IconDef[] = [
  {
    id: 'server',
    label: 'Server',
    category: 'Architecture',
    rects: [
      { x: 2, y: 2, w: 20, h: 8, rx: 2 },
      { x: 2, y: 14, w: 20, h: 8, rx: 2 },
    ],
    paths: ['M6 6h.01', 'M6 18h.01'],
  },
  {
    id: 'database',
    label: 'Database',
    category: 'Architecture',
    paths: [
      'M3 5c0 1.66 4.03 3 9 3s9-1.34 9-3',
      'M3 5c0-1.66 4.03-3 9-3s9 1.34 9 3v14c0 1.66-4.03 3-9 3s-9-1.34-9-3V5Z',
      'M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3',
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud',
    category: 'Architecture',
    paths: ['M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z'],
  },
  {
    id: 'cpu',
    label: 'API / Node',
    category: 'Architecture',
    rects: [
      { x: 4, y: 4, w: 16, h: 16, rx: 2 },
      { x: 9, y: 9, w: 6, h: 6, rx: 1 },
    ],
    paths: ['M9 2v2', 'M15 2v2', 'M9 20v2', 'M15 20v2', 'M2 9h2', 'M2 15h2', 'M20 9h2', 'M20 15h2'],
  },
  {
    id: 'globe',
    label: 'Internet',
    category: 'Architecture',
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20', 'M2 12h20'],
  },
  {
    id: 'shield',
    label: 'Firewall',
    category: 'Architecture',
    paths: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'],
  },
  {
    id: 'lock',
    label: 'Auth / Lock',
    category: 'Architecture',
    rects: [{ x: 3, y: 11, w: 18, h: 11, rx: 2 }],
    paths: ['M7 11V7a5 5 0 0 1 10 0v4'],
  },
  {
    id: 'laptop',
    label: 'Web Client',
    category: 'Architecture',
    paths: ['M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16'],
  },
  {
    id: 'smartphone',
    label: 'Mobile App',
    category: 'Architecture',
    rects: [{ x: 5, y: 2, w: 14, h: 20, rx: 2 }],
    paths: ['M12 18h.01'],
  },
  {
    id: 'layers',
    label: 'Queue / Cache',
    category: 'Architecture',
    paths: ['m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z', 'm2 12 8.58 3.91a2 2 0 0 0 1.66 0L20.8 12', 'm2 17 8.58 3.91a2 2 0 0 0 1.66 0L20.8 17'],
  },
  {
    id: 'harddrive',
    label: 'Storage',
    category: 'Architecture',
    paths: ['M22 12H2', 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z', 'M6 16h.01', 'M10 16h.01'],
  },
  {
    id: 'webhook',
    label: 'Event Bus',
    category: 'Architecture',
    paths: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  },
  {
    id: 'user',
    label: 'User',
    category: 'Flow & Business',
    circles: [{ cx: 12, cy: 7, r: 4 }],
    paths: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'],
  },
  {
    id: 'users',
    label: 'Team',
    category: 'Flow & Business',
    circles: [{ cx: 9, cy: 7, r: 4 }],
    paths: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  },
  {
    id: 'check',
    label: 'Success',
    category: 'Flow & Business',
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['m9 12 2 2 4-4'],
  },
  {
    id: 'alert',
    label: 'Warning',
    category: 'Flow & Business',
    paths: ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z', 'M12 9v4', 'M12 17h.01'],
  },
  {
    id: 'folder',
    label: 'Folder',
    category: 'Flow & Business',
    paths: ['M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'],
  },
  {
    id: 'file',
    label: 'Document',
    category: 'Flow & Business',
    paths: ['M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z', 'M14 2v4a2 2 0 0 0 2 2h4', 'M10 9H8', 'M16 13H8', 'M16 17H8'],
  },
  {
    id: 'clock',
    label: 'Schedule',
    category: 'Flow & Business',
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M12 6v6l4 2'],
  },
  {
    id: 'rocket',
    label: 'Launch',
    category: 'Flow & Business',
    paths: ['M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z', 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z', 'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0', 'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5'],
  },
  {
    id: 'bulb',
    label: 'Idea',
    category: 'Flow & Business',
    paths: ['M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5', 'M9 18h6', 'M10 22h4'],
  },
  {
    id: 'star',
    label: 'Priority',
    category: 'Flow & Business',
    paths: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  },
  {
    id: 'message',
    label: 'Comment',
    category: 'Flow & Business',
    paths: ['M7.9 20A9 9 0 1 0 4 16.1L2 22Z'],
  },
  {
    id: 'chart',
    label: 'Analytics',
    category: 'Flow & Business',
    paths: ['M3 3v18h18', 'm19 9-5 5-4-4-3 3'],
  },
  {
    id: 'redis',
    label: 'Redis Cache',
    category: 'Architecture',
    paths: [
      'm12 2 9 4.5-9 4.5-9-4.5L12 2Z',
      'm3 12 9 4.5 9-4.5',
      'm3 17.5 9 4.5 9-4.5',
    ],
  },
  {
    id: 'kafka',
    label: 'Kafka Stream',
    category: 'Architecture',
    circles: [
      { cx: 12, cy: 12, r: 3 },
      { cx: 19, cy: 5, r: 2 },
      { cx: 19, cy: 19, r: 2 },
      { cx: 5, cy: 19, r: 2 },
    ],
    paths: ['M14.2 9.8 17.6 6.4', 'M14.2 14.2 17.6 17.6', 'M9.8 14.2 6.4 17.6', 'M12 3v6'],
  },
  {
    id: 'docker',
    label: 'Container',
    category: 'Architecture',
    rects: [
      { x: 5, y: 8, w: 4, h: 4, rx: 0.5 },
      { x: 10, y: 8, w: 4, h: 4, rx: 0.5 },
      { x: 15, y: 8, w: 4, h: 4, rx: 0.5 },
      { x: 10, y: 3, w: 4, h: 4, rx: 0.5 },
    ],
    paths: ['M2 14h20c-.5 4-4 7-10 7S2.5 18 2 14Z'],
  },
  {
    id: 'kubernetes',
    label: 'K8s Cluster',
    category: 'Architecture',
    circles: [{ cx: 12, cy: 12, r: 9 }],
    paths: ['M12 3v18', 'M4.2 7.5 19.8 16.5', 'M19.8 7.5 4.2 16.5'],
  },
  {
    id: 'load_balancer',
    label: 'Load Balancer',
    category: 'Architecture',
    circles: [
      { cx: 5, cy: 12, r: 2.5 },
      { cx: 19, cy: 6, r: 2.5 },
      { cx: 19, cy: 12, r: 2.5 },
      { cx: 19, cy: 18, r: 2.5 },
    ],
    paths: ['M7.5 12h9', 'M7.5 12 16.5 6', 'M7.5 12 16.5 18'],
  },
  {
    id: 'cdn',
    label: 'CDN / Edge',
    category: 'Architecture',
    circles: [{ cx: 12, cy: 12, r: 3 }],
    paths: [
      'M12 2a10 10 0 0 1 10 10',
      'M12 6a6 6 0 0 1 6 6',
      'M12 22A10 10 0 0 1 2 12',
      'M12 18a6 6 0 0 1-6-6',
    ],
  },
  {
    id: 'nginx',
    label: 'Proxy / NGINX',
    category: 'Architecture',
    paths: ['M12 2 20 6.5v11L12 22 4 17.5v-11L12 2Z', 'M9 16V8l6 8V8'],
  },
  {
    id: 'postgres',
    label: 'SQL / Store',
    category: 'Architecture',
    paths: [
      'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3V6Z',
      'M4 11c0 1.7 3.6 3 8 3s8-1.3 8-3',
      'M12 14v7',
    ],
  },
  {
    id: 'search',
    label: 'Search Index',
    category: 'Architecture',
    circles: [{ cx: 11, cy: 11, r: 7 }],
    paths: ['m20 20-3.5-3.5', 'M8 11h6', 'M11 8v6'],
  },
  {
    id: 'ci',
    label: 'CI/CD Pipeline',
    category: 'Architecture',
    circles: [
      { cx: 6, cy: 6, r: 2.5 },
      { cx: 18, cy: 6, r: 2.5 },
      { cx: 18, cy: 18, r: 2.5 },
    ],
    paths: ['M6 8.5V16a2 2 0 0 0 2 2h7.5', 'M8.5 6H15.5'],
  },
];

export const STICKY_COLORS = [
  { name: 'Butter', bg: '#fef08a', border: '#eab308', text: '#422006' },
  { name: 'Mint', bg: '#bbf7d0', border: '#22c55e', text: '#052e16' },
  { name: 'Sky', bg: '#bae6fd', border: '#0ea5e9', text: '#082f49' },
  { name: 'Rose', bg: '#fecdd3', border: '#f43f5e', text: '#4c0519' },
  { name: 'Lavender', bg: '#e9d5ff', border: '#a855f7', text: '#3b0764' },
];

export const FONT_FAMILY_MAP: Record<FontFamilyChoice, { label: string; css: string; svg: string }> = {
  sans: {
    label: 'Clean Sans',
    css: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
    svg: 'Inter, system-ui, sans-serif',
  },
  hand: {
    label: 'Hand / Chalk',
    css: '"Bradley Hand", "Segoe Print", "Comic Sans MS", Chalkboard, cursive',
    svg: 'Chalkboard, Comic Sans MS, cursive',
  },
  serif: {
    label: 'Editorial Serif',
    css: 'Georgia, Cambria, "Times New Roman", Times, serif',
    svg: 'Georgia, serif',
  },
  mono: {
    label: 'Code Mono',
    css: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    svg: 'monospace',
  },
};

const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(dataUrl: string, onLoad?: () => void): HTMLImageElement | null {
  if (typeof window === 'undefined' || !dataUrl) return null;
  const existing = imageCache.get(dataUrl);
  if (existing) {
    return existing.complete ? existing : null;
  }
  const img = new window.Image();
  img.onload = () => {
    if (onLoad) onLoad();
  };
  img.src = dataUrl;
  imageCache.set(dataUrl, img);
  return img.complete ? img : null;
}

export function getBgStyle(bg: CanvasBg): { fill: string; isDark: boolean; gridColor: string } {
  switch (bg) {
    case 'chalkboard':
      return { fill: '#153b2b', isDark: true, gridColor: 'rgba(255,255,255,0.06)' };
    case 'dark':
      return { fill: '#0b1120', isDark: true, gridColor: '#1e293b' };
    case 'dots':
      return { fill: '#ffffff', isDark: false, gridColor: '#cbd5e1' };
    case 'grid':
      return { fill: '#ffffff', isDark: false, gridColor: '#e2e8f0' };
    default:
      return { fill: '#ffffff', isDark: false, gridColor: '#f1f5f9' };
  }
}

export function normalizeBounds(el: SceneElement): { x: number; y: number; width: number; height: number } {
  if (
    (el.type === 'pen' || el.type === 'chalk' || el.type === 'highlighter') &&
    el.points &&
    el.points.length > 0
  ) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of el.points) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = Math.max(6, el.strokeWidth);
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(12, maxX - minX + pad * 2),
      height: Math.max(12, maxY - minY + pad * 2),
    };
  }

  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
    const p1 = el.points[0];
    const p2 = el.points[1];
    const minX = Math.min(p1.x, p2.x);
    const minY = Math.min(p1.y, p2.y);
    const maxX = Math.max(p1.x, p2.x);
    const maxY = Math.max(p1.y, p2.y);
    return {
      x: minX,
      y: minY,
      width: Math.max(4, maxX - minX),
      height: Math.max(4, maxY - minY),
    };
  }

  const x = el.width < 0 ? el.x + el.width : el.x;
  const y = el.height < 0 ? el.y + el.height : el.y;
  return {
    x,
    y,
    width: Math.abs(el.width),
    height: Math.abs(el.height),
  };
}

export function getSceneContentBounds(elements: SceneElement[]): { x: number; y: number; width: number; height: number } | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    const b = normalizeBounds(el);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  return { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function hitTestElement(px: number, py: number, el: SceneElement): boolean {
  const threshold = Math.max(10, el.strokeWidth + 6);

  if (
    (el.type === 'pen' || el.type === 'chalk' || el.type === 'highlighter') &&
    el.points &&
    el.points.length > 0
  ) {
    if (el.points.length === 1) {
      return Math.hypot(px - el.points[0].x, py - el.points[0].y) <= threshold;
    }
    for (let i = 0; i < el.points.length - 1; i++) {
      if (distanceToSegment({ x: px, y: py }, el.points[i], el.points[i + 1]) <= threshold) {
        return true;
      }
    }
    return false;
  }

  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
    const geom = getConnectorGeometry(el.points[0], el.points[1], el.routeType || 'straight', el.startBinding?.anchor, el.endBinding?.anchor);
    if (el.routeType === 'elbow' && geom.vertices.length >= 2) {
      for (let i = 0; i < geom.vertices.length - 1; i++) {
        if (distanceToSegment({ x: px, y: py }, geom.vertices[i], geom.vertices[i + 1]) <= threshold) {
          return true;
        }
      }
      return false;
    }
    if (el.routeType === 'curved' && geom.ctrlPt) {
      const steps = 12;
      let prev = el.points[0];
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const pt = {
          x: u * u * el.points[0].x + 2 * u * t * geom.ctrlPt.x + t * t * el.points[1].x,
          y: u * u * el.points[0].y + 2 * u * t * geom.ctrlPt.y + t * t * el.points[1].y,
        };
        if (distanceToSegment({ x: px, y: py }, prev, pt) <= threshold) return true;
        prev = pt;
      }
      return false;
    }
    return distanceToSegment({ x: px, y: py }, el.points[0], el.points[1]) <= threshold;
  }

  const b = normalizeBounds(el);
  if (el.type === 'frame' || el.type === 'slide') {
    // Hit frame/slide on its top header tab OR border edge so inner shapes stay easy to select
    const inHeader = px >= b.x && px <= b.x + Math.min(260, b.width) && py >= b.y - 28 && py <= b.y + 8;
    const nearBorder =
      px >= b.x - 6 &&
      px <= b.x + b.width + 6 &&
      py >= b.y - 6 &&
      py <= b.y + b.height + 6 &&
      (px <= b.x + 12 || px >= b.x + b.width - 12 || py <= b.y + 12 || py >= b.y + b.height - 12);
    return inHeader || nearBorder;
  }

  return px >= b.x - 6 && px <= b.x + b.width + 6 && py >= b.y - 6 && py <= b.y + b.height + 6;
}

export function isConnectableElement(el: SceneElement): boolean {
  return (
    el.type !== 'pen' &&
    el.type !== 'chalk' &&
    el.type !== 'highlighter' &&
    el.type !== 'line' &&
    el.type !== 'arrow' &&
    el.type !== 'double_arrow' &&
    el.type !== 'frame' &&
    el.type !== 'slide'
  );
}

export function getAnchorPoint(el: SceneElement, anchor: AnchorSide): Point {
  const b = normalizeBounds(el);
  switch (anchor) {
    case 'top':
      return { x: b.x + b.width / 2, y: b.y };
    case 'right':
      return { x: b.x + b.width, y: b.y + b.height / 2 };
    case 'bottom':
      return { x: b.x + b.width / 2, y: b.y + b.height };
    case 'left':
      return { x: b.x, y: b.y + b.height / 2 };
  }
}

export function getElementAnchors(el: SceneElement): Array<{ anchor: AnchorSide; point: Point }> {
  return (['top', 'right', 'bottom', 'left'] as const).map((anchor) => ({
    anchor,
    point: getAnchorPoint(el, anchor),
  }));
}

export function findNearestAnchor(
  wx: number,
  wy: number,
  elements: SceneElement[],
  excludeIds: string[] = [],
  threshold = 22
): { element: SceneElement; anchor: AnchorSide; point: Point } | null {
  const excluded = new Set(excludeIds);
  let best: { element: SceneElement; anchor: AnchorSide; point: Point; dist: number } | null = null;
  for (const el of elements) {
    if (excluded.has(el.id) || !isConnectableElement(el)) continue;
    for (const a of getElementAnchors(el)) {
      const dist = Math.hypot(wx - a.point.x, wy - a.point.y);
      if (dist <= threshold && (!best || dist < best.dist)) {
        best = { element: el, anchor: a.anchor, point: a.point, dist };
      }
    }
  }
  return best ? { element: best.element, anchor: best.anchor, point: best.point } : null;
}

export function syncBoundConnectors(elements: SceneElement[]): SceneElement[] {
  const map = new Map(elements.map((e) => [e.id, e]));
  let changed = false;
  const next = elements.map((el) => {
    if ((el.type !== 'line' && el.type !== 'arrow' && el.type !== 'double_arrow') || !el.points || el.points.length < 2) {
      return el;
    }
    let p1 = el.points[0];
    let p2 = el.points[1];
    let updated = false;
    if (el.startBinding) {
      const target = map.get(el.startBinding.elementId);
      if (target) {
        const pt = getAnchorPoint(target, el.startBinding.anchor);
        if (pt.x !== p1.x || pt.y !== p1.y) {
          p1 = pt;
          updated = true;
        }
      }
    }
    if (el.endBinding) {
      const target = map.get(el.endBinding.elementId);
      if (target) {
        const pt = getAnchorPoint(target, el.endBinding.anchor);
        if (pt.x !== p2.x || pt.y !== p2.y) {
          p2 = pt;
          updated = true;
        }
      }
    }
    if (!updated) return el;
    changed = true;
    return { ...el, points: [p1, p2] };
  });
  return changed ? next : elements;
}

export function getConnectorGeometry(
  p1: Point,
  p2: Point,
  routeType: ConnectorRoute = 'straight',
  startAnchor?: AnchorSide,
  endAnchor?: AnchorSide
): { vertices: Point[]; labelPos: Point; tailDirFrom: Point; headDirFrom: Point; ctrlPt?: Point } {
  if (routeType === 'elbow') {
    const startHoriz = startAnchor ? startAnchor === 'left' || startAnchor === 'right' : Math.abs(p2.x - p1.x) >= Math.abs(p2.y - p1.y);
    const endHoriz = endAnchor ? endAnchor === 'left' || endAnchor === 'right' : startHoriz;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    let pts: Point[];
    if (startHoriz && endHoriz) {
      pts = [p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2];
    } else if (!startHoriz && !endHoriz) {
      pts = [p1, { x: p1.x, y: midY }, { x: p2.x, y: midY }, p2];
    } else if (startHoriz) {
      pts = [p1, { x: p2.x, y: p1.y }, p2];
    } else {
      pts = [p1, { x: p1.x, y: p2.y }, p2];
    }
    const midSeg = pts.length === 4 ? { x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 } : pts[1];
    return {
      vertices: pts,
      labelPos: midSeg,
      tailDirFrom: pts[1],
      headDirFrom: pts[pts.length - 2],
    };
  }
  if (routeType === 'curved') {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const curveOffset = Math.min(70, Math.max(24, Math.hypot(dx, dy) * 0.22));
    const horizontalLead = startAnchor ? startAnchor === 'left' || startAnchor === 'right' : Math.abs(dx) >= Math.abs(dy);
    const ctrlPt: Point = horizontalLead
      ? { x: (p1.x + p2.x) / 2, y: Math.min(p1.y, p2.y) - curveOffset * 0.4 + Math.max(0, dy) * 0.15 }
      : { x: (p1.x + p2.x) / 2 + curveOffset * 0.45, y: (p1.y + p2.y) / 2 };
    const labelPos: Point = {
      x: 0.25 * p1.x + 0.5 * ctrlPt.x + 0.25 * p2.x,
      y: 0.25 * p1.y + 0.5 * ctrlPt.y + 0.25 * p2.y,
    };
    return {
      vertices: [p1, ctrlPt, p2],
      ctrlPt,
      labelPos,
      tailDirFrom: ctrlPt,
      headDirFrom: ctrlPt,
    };
  }
  return {
    vertices: [p1, p2],
    labelPos: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 - 14 },
    tailDirFrom: p2,
    headDirFrom: p1,
  };
}

export function moveElement(el: SceneElement, dx: number, dy: number): SceneElement {
  if (el.points) {
    return {
      ...el,
      x: el.x + dx,
      y: el.y + dy,
      points: el.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    };
  }
  return { ...el, x: el.x + dx, y: el.y + dy };
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawArrowhead(ctx: CanvasRenderingContext2D, from: Point, to: Point, size: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - size * Math.cos(angle - Math.PI / 6), to.y - size * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - size * Math.cos(angle + Math.PI / 6), to.y - size * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

function buildCanvasFont(el: SceneElement, defaultSize: number): string {
  const size = el.fontSize || defaultSize;
  const weight = el.fontWeight === 'bold' ? '700' : el.fontWeight === 'normal' ? '500' : '600';
  const style = el.fontStyle === 'italic' ? 'italic ' : '';
  const family = FONT_FAMILY_MAP[el.fontFamily || 'sans']?.css || FONT_FAMILY_MAP.sans.css;
  return `${style}${weight} ${size}px ${family}`;
}

function wrapAndDrawText(
  ctx: CanvasRenderingContext2D,
  el: SceneElement,
  text: string,
  boxX: number,
  centerY: number,
  boxWidth: number,
  defaultSize: number,
  color: string
) {
  if (!text.trim()) return;
  const fontSize = el.fontSize || defaultSize;
  const align: TextAlignChoice = el.textAlign || 'center';

  ctx.save();
  ctx.fillStyle = color;
  ctx.font = buildCanvasFont(el, defaultSize);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const padX = 12;
  const maxTextWidth = Math.max(40, boxWidth - padX * 2);
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxTextWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    lines.push(current);
  }

  const drawX =
    align === 'left'
      ? boxX + padX
      : align === 'right'
      ? boxX + boxWidth - padX
      : boxX + boxWidth / 2;

  const lineHeight = fontSize * 1.3;
  const startY = centerY - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, drawX, startY + idx * lineHeight);
  });
  ctx.restore();
}

function applyStrokeDash(ctx: CanvasRenderingContext2D, style: StrokeStyle, width: number) {
  if (style === 'dashed') {
    ctx.setLineDash([Math.max(8, width * 3), Math.max(6, width * 2)]);
  } else if (style === 'dotted') {
    ctx.setLineDash([Math.max(2, width), Math.max(4, width * 2)]);
  } else {
    ctx.setLineDash([]);
  }
}

function isLightHexColor(color: string): boolean {
  const c = color.trim();
  if (!c.startsWith('#')) return true;
  const hex = c.slice(1);
  const full = hex.length === 3 ? hex.split('').map((ch) => ch + ch).join('') : hex;
  if (full.length !== 6) return true;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140;
}

function resolveLabelColor(el: SceneElement, isDarkBoard: boolean): string {
  if (el.textColor) return el.textColor;
  if (el.type === 'sticky') {
    const matchedSticky = STICKY_COLORS.find((s) => s.bg === el.fillColor);
    return matchedSticky?.text || '#1e293b';
  }
  if (el.type === 'text' || el.type === 'icon') return el.strokeColor;
  if (el.fillColor && el.fillColor !== 'transparent') {
    return isLightHexColor(el.fillColor) ? '#0f172a' : '#f8fafc';
  }
  return isDarkBoard ? '#f8fafc' : '#0f172a';
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number, step: number): number {
  let x = (seed ^ (step * 2654435761)) >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return ((x >>> 0) % 1000) / 1000 - 0.5;
}

function strokeSketchPolyline(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  seedStr: string,
  roughness = 1.6,
  closed = false
) {
  const seed = hashSeed(seedStr);
  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    if (pass === 1) ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const stepBase = pass * 31 + i * 7;
      const mx = (a.x + b.x) / 2 + seededRand(seed, stepBase + 1) * roughness * 1.9;
      const my = (a.y + b.y) / 2 + seededRand(seed, stepBase + 2) * roughness * 1.9;
      const sx = a.x + seededRand(seed, stepBase + 3) * roughness * 0.7;
      const sy = a.y + seededRand(seed, stepBase + 4) * roughness * 0.7;
      const ex = b.x + seededRand(seed, stepBase + 5) * roughness * 0.7;
      const ey = b.y + seededRand(seed, stepBase + 6) * roughness * 0.7;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawElement(
  ctx: CanvasRenderingContext2D,
  el: SceneElement,
  isDarkBoard: boolean,
  onImageLoad?: () => void,
  boardRenderStyle: RenderStyle = 'clean'
) {
  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.strokeStyle = el.strokeColor;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  applyStrokeDash(ctx, el.strokeStyle, el.strokeWidth);

  const isSketch = (el.renderStyle || boardRenderStyle) === 'sketch';
  const b = normalizeBounds(el);
  const hasFill = el.fillColor && el.fillColor !== 'transparent';

  if ((el.type === 'pen' || el.type === 'highlighter') && el.points && el.points.length > 0) {
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    if (el.points.length === 1) {
      ctx.lineTo(el.points[0].x + 0.5, el.points[0].y + 0.5);
    } else {
      for (let i = 1; i < el.points.length - 1; i++) {
        const midX = (el.points[i].x + el.points[i + 1].x) / 2;
        const midY = (el.points[i].y + el.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(el.points[i].x, el.points[i].y, midX, midY);
      }
      const last = el.points[el.points.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (el.type === 'chalk' && el.points && el.points.length > 0) {
    ctx.setLineDash([]);
    const passCount = 3;
    for (let pass = 0; pass < passCount; pass++) {
      ctx.save();
      ctx.globalAlpha = el.opacity * (pass === 0 ? 0.8 : 0.32);
      ctx.lineWidth = Math.max(1, el.strokeWidth * (pass === 0 ? 1 : 1.35));
      ctx.beginPath();
      const offsetX = pass === 0 ? 0 : pass === 1 ? 0.9 : -0.9;
      const offsetY = pass === 0 ? 0 : pass === 1 ? -0.7 : 0.8;
      ctx.moveTo(el.points[0].x + offsetX, el.points[0].y + offsetY);
      for (let i = 1; i < el.points.length; i++) {
        ctx.lineTo(el.points[i].x + offsetX, el.points[i].y + offsetY);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
    const [p1, p2] = el.points;
    const route = el.routeType || 'straight';
    const geom = getConnectorGeometry(p1, p2, route, el.startBinding?.anchor, el.endBinding?.anchor);

    if (route === 'curved' && geom.ctrlPt) {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(geom.ctrlPt.x, geom.ctrlPt.y, p2.x, p2.y);
      ctx.stroke();
      if (isSketch) {
        ctx.save();
        ctx.globalAlpha *= 0.45;
        const j = seededRand(hashSeed(el.id), 3) * 2.2;
        ctx.beginPath();
        ctx.moveTo(p1.x + j, p1.y - j);
        ctx.quadraticCurveTo(geom.ctrlPt.x - j, geom.ctrlPt.y + j, p2.x + j * 0.5, p2.y);
        ctx.stroke();
        ctx.restore();
      }
    } else if (isSketch) {
      strokeSketchPolyline(ctx, geom.vertices, el.id, 1.5, false);
    } else {
      ctx.beginPath();
      ctx.moveTo(geom.vertices[0].x, geom.vertices[0].y);
      for (let i = 1; i < geom.vertices.length; i++) {
        ctx.lineTo(geom.vertices[i].x, geom.vertices[i].y);
      }
      ctx.stroke();
    }

    ctx.setLineDash([]);
    const headLen = Math.max(11, el.strokeWidth * 3.2);
    if (el.type === 'arrow' || el.type === 'double_arrow') {
      drawArrowhead(ctx, geom.headDirFrom, p2, headLen);
    }
    if (el.type === 'double_arrow') {
      drawArrowhead(ctx, geom.tailDirFrom, p1, headLen);
    }
    if (el.text) {
      ctx.save();
      ctx.font = buildCanvasFont(el, 12);
      const pillW = Math.min(200, Math.max(32, ctx.measureText(el.text).width + 14));
      const pillH = 20;
      drawRoundedRectPath(ctx, geom.labelPos.x - pillW / 2, geom.labelPos.y - pillH / 2, pillW, pillH, 6);
      ctx.fillStyle = isDarkBoard ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.restore();
      wrapAndDrawText(ctx, el, el.text, geom.labelPos.x - 100, geom.labelPos.y, 200, 12, el.textColor || el.strokeColor);
    }
    ctx.restore();
    return;
  }

  if (el.type === 'image' && el.imageDataUrl) {
    const img = getCachedImage(el.imageDataUrl, onImageLoad);
    if (img) {
      ctx.drawImage(img, b.x, b.y, b.width, b.height);
    } else {
      ctx.strokeRect(b.x, b.y, b.width, b.height);
    }
    ctx.restore();
    return;
  }

  if (el.type === 'frame' || el.type === 'slide') {
    const isSlide = el.type === 'slide';
    drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, isSlide ? 12 : 10);
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    } else if (isSlide) {
      ctx.fillStyle = isDarkBoard ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.65)';
      ctx.fill();
    }
    ctx.stroke();
    // Title pill above frame top-left
    const label = el.text || (isSlide ? 'Slide' : 'Frame / Zone');
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = buildCanvasFont(el, 12);
    const pillW = Math.min(b.width, Math.max(90, ctx.measureText(label).width + 22));
    drawRoundedRectPath(ctx, b.x, b.y - 24, pillW, 22, 6);
    ctx.fillStyle = el.strokeColor;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, b.x + 10, b.y - 13);
    if (isSlide && b.width >= 180) {
      ctx.fillStyle = isDarkBoard ? 'rgba(248,250,252,0.45)' : 'rgba(15,23,42,0.4)';
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('16:9 SLIDE', b.x + b.width - 10, b.y + 14);
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  if (el.type === 'rectangle' || el.type === 'rounded_rect') {
    const r = el.type === 'rounded_rect' ? 14 : 3;
    drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, r);
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    if (isSketch && el.type === 'rectangle') {
      strokeSketchPolyline(
        ctx,
        [
          { x: b.x, y: b.y },
          { x: b.x + b.width, y: b.y },
          { x: b.x + b.width, y: b.y + b.height },
          { x: b.x, y: b.y + b.height },
        ],
        el.id,
        1.7,
        true
      );
    } else {
      ctx.stroke();
      if (isSketch) {
        ctx.save();
        ctx.globalAlpha *= 0.45;
        const j = seededRand(hashSeed(el.id), 9) * 2;
        drawRoundedRectPath(ctx, b.x + j, b.y - j * 0.6, b.width, b.height, r);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (el.type === 'circle') {
    ctx.beginPath();
    ctx.ellipse(
      b.x + b.width / 2,
      b.y + b.height / 2,
      Math.max(1, b.width / 2),
      Math.max(1, b.height / 2),
      0,
      0,
      Math.PI * 2
    );
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
    if (isSketch) {
      ctx.save();
      ctx.globalAlpha *= 0.5;
      const seed = hashSeed(el.id);
      ctx.beginPath();
      ctx.ellipse(
        b.x + b.width / 2 + seededRand(seed, 2) * 2.2,
        b.y + b.height / 2 + seededRand(seed, 5) * 2.2,
        Math.max(1, b.width / 2 + seededRand(seed, 7) * 1.5),
        Math.max(1, b.height / 2 - seededRand(seed, 8) * 1.5),
        seededRand(seed, 11) * 0.04,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
  } else if (el.type === 'diamond') {
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const pts = [
      { x: cx, y: b.y },
      { x: b.x + b.width, y: cy },
      { x: cx, y: b.y + b.height },
      { x: b.x, y: cy },
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    if (isSketch) strokeSketchPolyline(ctx, pts, el.id, 1.7, true);
    else ctx.stroke();
  } else if (el.type === 'triangle') {
    const pts = [
      { x: b.x + b.width / 2, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
      { x: b.x, y: b.y + b.height },
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    if (isSketch) strokeSketchPolyline(ctx, pts, el.id, 1.7, true);
    else ctx.stroke();
  } else if (el.type === 'parallelogram') {
    const skew = Math.min(28, b.width * 0.22);
    ctx.beginPath();
    ctx.moveTo(b.x + skew, b.y);
    ctx.lineTo(b.x + b.width, b.y);
    ctx.lineTo(b.x + b.width - skew, b.y + b.height);
    ctx.lineTo(b.x, b.y + b.height);
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === 'hexagon') {
    const inset = Math.min(26, b.width * 0.22);
    const cy = b.y + b.height / 2;
    ctx.beginPath();
    ctx.moveTo(b.x + inset, b.y);
    ctx.lineTo(b.x + b.width - inset, b.y);
    ctx.lineTo(b.x + b.width, cy);
    ctx.lineTo(b.x + b.width - inset, b.y + b.height);
    ctx.lineTo(b.x + inset, b.y + b.height);
    ctx.lineTo(b.x, cy);
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === 'star') {
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const outerRx = Math.max(2, b.width / 2);
    const outerRy = Math.max(2, b.height / 2);
    const innerRx = outerRx * 0.42;
    const innerRy = outerRy * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rx = i % 2 === 0 ? outerRx : innerRx;
      const ry = i % 2 === 0 ? outerRy : innerRy;
      const px = cx + Math.cos(ang) * rx;
      const py = cy + Math.sin(ang) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === 'callout') {
    const tailH = Math.min(18, Math.max(10, b.height * 0.22));
    const bodyH = Math.max(16, b.height - tailH);
    const r = Math.min(12, b.width / 4, bodyH / 3);
    ctx.beginPath();
    ctx.moveTo(b.x + r, b.y);
    ctx.lineTo(b.x + b.width - r, b.y);
    ctx.quadraticCurveTo(b.x + b.width, b.y, b.x + b.width, b.y + r);
    ctx.lineTo(b.x + b.width, b.y + bodyH - r);
    ctx.quadraticCurveTo(b.x + b.width, b.y + bodyH, b.x + b.width - r, b.y + bodyH);
    ctx.lineTo(b.x + Math.min(b.width - r, Math.max(46, b.width * 0.34)), b.y + bodyH);
    ctx.lineTo(b.x + Math.max(16, b.width * 0.16), b.y + b.height);
    ctx.lineTo(b.x + Math.max(24, b.width * 0.24), b.y + bodyH);
    ctx.lineTo(b.x + r, b.y + bodyH);
    ctx.quadraticCurveTo(b.x, b.y + bodyH, b.x, b.y + bodyH - r);
    ctx.lineTo(b.x, b.y + r);
    ctx.quadraticCurveTo(b.x, b.y, b.x + r, b.y);
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === 'cylinder') {
    const rx = Math.max(1, b.width / 2);
    const ry = Math.min(18, Math.max(6, b.height * 0.16));
    const cx = b.x + rx;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + ry);
    ctx.lineTo(b.x, b.y + b.height - ry);
    ctx.ellipse(cx, b.y + b.height - ry, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(b.x + b.width, b.y + ry);
    ctx.ellipse(cx, b.y + ry, rx, ry, 0, 0, Math.PI, true);
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, b.y + ry, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (el.type === 'cloud') {
    const w = b.width;
    const h = b.height;
    ctx.beginPath();
    ctx.moveTo(b.x + w * 0.25, b.y + h * 0.85);
    ctx.bezierCurveTo(b.x + w * 0.02, b.y + h * 0.85, b.x, b.y + h * 0.45, b.x + w * 0.2, b.y + h * 0.42);
    ctx.bezierCurveTo(b.x + w * 0.18, b.y + h * 0.1, b.x + w * 0.55, b.y + h * 0.05, b.x + w * 0.62, b.y + h * 0.28);
    ctx.bezierCurveTo(b.x + w * 0.78, b.y + h * 0.15, b.x + w * 1.0, b.y + h * 0.38, b.x + w * 0.92, b.y + h * 0.62);
    ctx.bezierCurveTo(b.x + w * 1.0, b.y + h * 0.85, b.x + w * 0.82, b.y + h * 0.85, b.x + w * 0.75, b.y + h * 0.85);
    ctx.closePath();
    if (hasFill) {
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    ctx.stroke();
  } else if (el.type === 'sticky') {
    ctx.save();
    ctx.shadowColor = isDarkBoard ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.16)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 8);
    ctx.fillStyle = hasFill ? el.fillColor : '#fef08a';
    ctx.fill();
    ctx.restore();

    ctx.setLineDash([]);
    ctx.strokeStyle = el.strokeColor || '#eab308';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 8);
    ctx.stroke();

    const fold = 14;
    ctx.beginPath();
    ctx.moveTo(b.x + b.width - fold, b.y + b.height);
    ctx.lineTo(b.x + b.width, b.y + b.height - fold);
    ctx.stroke();

    const matchedSticky = STICKY_COLORS.find((s) => s.bg === el.fillColor);
    wrapAndDrawText(
      ctx,
      el,
      el.text || 'Sticky Note',
      b.x,
      b.y + b.height / 2,
      b.width,
      15,
      el.textColor || (matchedSticky ? matchedSticky.text : '#1e293b')
    );
    ctx.restore();
    return;
  } else if (el.type === 'text') {
    wrapAndDrawText(
      ctx,
      el,
      el.text || 'Double-click to edit',
      b.x,
      b.y + b.height / 2,
      b.width,
      20,
      el.textColor || el.strokeColor
    );
    ctx.restore();
    return;
  } else if (el.type === 'icon') {
    const def = DIAGRAM_ICONS.find((i) => i.id === el.iconName) || DIAGRAM_ICONS[0];
    ctx.setLineDash([]);
    if (hasFill) {
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 12);
      ctx.fillStyle = el.fillColor;
      ctx.fill();
    }
    const iconBoxSize = Math.min(b.width, b.height) * 0.65;
    const scale = iconBoxSize / 24;
    const offsetX = b.x + (b.width - iconBoxSize) / 2;
    const offsetY = b.y + (el.text ? (b.height - iconBoxSize) * 0.28 : (b.height - iconBoxSize) / 2);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.lineWidth = Math.max(1.6, el.strokeWidth / Math.max(0.6, scale * 0.45));
    ctx.strokeStyle = el.strokeColor;

    if (def.rects) {
      for (const rc of def.rects) {
        drawRoundedRectPath(ctx, rc.x, rc.y, rc.w, rc.h, rc.rx || 0);
        ctx.stroke();
      }
    }
    if (def.circles) {
      for (const c of def.circles) {
        ctx.beginPath();
        ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const d of def.paths) {
      const p2d = new Path2D(d);
      ctx.stroke(p2d);
    }
    ctx.restore();

    if (el.text) {
      wrapAndDrawText(
        ctx,
        el,
        el.text,
        b.x - 10,
        b.y + b.height - 14,
        b.width + 20,
        12,
        el.textColor || el.strokeColor
      );
    }
    ctx.restore();
    return;
  }

  if (el.text) {
    const labelColor = resolveLabelColor(el, isDarkBoard);
    const centerY =
      el.type === 'cylinder'
        ? b.y + b.height * 0.56
        : el.type === 'callout'
        ? b.y + b.height * 0.4
        : b.y + b.height / 2;
    wrapAndDrawText(ctx, el, el.text, b.x, centerY, b.width, 14, labelColor);
  }

  ctx.restore();
}

export function drawSelectionOverlay(ctx: CanvasRenderingContext2D, el: SceneElement, showHandles = true) {
  const b = normalizeBounds(el);
  const pad = 6;
  ctx.save();
  ctx.strokeStyle = el.locked ? '#f59e0b' : '#6366f1';
  ctx.lineWidth = 1.5;

  if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
    const [p1, p2] = el.points;
    if (showHandles && !el.locked) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2;
      for (const pt of [p1, p2]) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
    }
    ctx.restore();
    return;
  }

  ctx.setLineDash([5, 4]);
  ctx.strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);

  if (el.locked) {
    ctx.setLineDash([]);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(b.x + b.width + pad, b.y - pad, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('L', b.x + b.width + pad, b.y - pad + 0.5);
  } else if (showHandles && el.type !== 'pen' && el.type !== 'chalk' && el.type !== 'highlighter') {
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 1.8;
    const handles = [
      { x: b.x - pad, y: b.y - pad },
      { x: b.x + b.width + pad, y: b.y - pad },
      { x: b.x - pad, y: b.y + b.height + pad },
      { x: b.x + b.width + pad, y: b.y + b.height + pad },
    ];
    for (const h of handles) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBoardBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bg: CanvasBg,
  pan: Point,
  zoom: number
) {
  const style = getBgStyle(bg);
  ctx.fillStyle = style.fill;
  ctx.fillRect(0, 0, width, height);

  if (bg === 'chalkboard') {
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.15,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.75
    );
    grad.addColorStop(0, 'rgba(34, 92, 68, 0.25)');
    grad.addColorStop(1, 'rgba(7, 25, 18, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (bg === 'dots') {
    const step = 28 * zoom;
    const offsetX = ((pan.x % step) + step) % step;
    const offsetY = ((pan.y % step) + step) % step;
    ctx.fillStyle = style.gridColor;
    for (let x = offsetX; x < width; x += step) {
      for (let y = offsetY; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, 1.3 * zoom), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bg === 'grid' || bg === 'dark' || bg === 'chalkboard') {
    const step = bg === 'grid' ? 32 * zoom : 40 * zoom;
    const offsetX = ((pan.x % step) + step) % step;
    const offsetY = ((pan.y % step) + step) % step;
    ctx.strokeStyle = style.gridColor;
    ctx.lineWidth = 1;
    for (let x = offsetX; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offsetY; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
}

export function exportElementsToSvg(
  elements: SceneElement[],
  bg: CanvasBg,
  width: number,
  height: number,
  pan: Point = { x: 0, y: 0 },
  zoom = 1,
  includeBackground = true
): string {
  const style = getBgStyle(bg);
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const ordered = [
    ...elements.filter((e) => e.type === 'frame' || e.type === 'slide'),
    ...elements.filter((e) => e.type !== 'frame' && e.type !== 'slide'),
  ];

  const itemsSvg = ordered
    .map((el) => {
      const b = normalizeBounds(el);
      const dash =
        el.strokeStyle === 'dashed'
          ? ` stroke-dasharray="${el.strokeWidth * 3} ${el.strokeWidth * 2}"`
          : el.strokeStyle === 'dotted'
          ? ` stroke-dasharray="${el.strokeWidth} ${el.strokeWidth * 2}"`
          : '';
      const fill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : 'none';
      const common = `stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${el.opacity}"${dash}`;
      const svgFont = FONT_FAMILY_MAP[el.fontFamily || 'sans']?.svg || 'sans-serif';
      const svgWeight = el.fontWeight === 'bold' ? '700' : '600';
      const svgItalic = el.fontStyle === 'italic' ? ' font-style="italic"' : '';

      let body = '';
      if ((el.type === 'pen' || el.type === 'chalk' || el.type === 'highlighter') && el.points && el.points.length > 0) {
        const d = el.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        body = `<path d="${d}" fill="none" ${common} />`;
      } else if ((el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2) {
        const [p1, p2] = el.points;
        const route = el.routeType || 'straight';
        const geom = getConnectorGeometry(p1, p2, route, el.startBinding?.anchor, el.endBinding?.anchor);
        if (route === 'curved' && geom.ctrlPt) {
          body = `<path d="M${p1.x} ${p1.y} Q${geom.ctrlPt.x} ${geom.ctrlPt.y} ${p2.x} ${p2.y}" fill="none" ${common} />`;
        } else {
          const d = geom.vertices.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x} ${pt.y}`).join(' ');
          body = `<path d="${d}" fill="none" ${common} />`;
        }
        const headLen = Math.max(11, el.strokeWidth * 3.2);
        const addHead = (from: Point, to: Point) => {
          const ang = Math.atan2(to.y - from.y, to.x - from.x);
          const x1 = to.x - headLen * Math.cos(ang - Math.PI / 6);
          const y1 = to.y - headLen * Math.sin(ang - Math.PI / 6);
          const x2 = to.x - headLen * Math.cos(ang + Math.PI / 6);
          const y2 = to.y - headLen * Math.sin(ang + Math.PI / 6);
          return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${to.x} ${to.y} L${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" stroke-linecap="round" />`;
        };
        if (el.type === 'arrow' || el.type === 'double_arrow') body += addHead(geom.headDirFrom, p2);
        if (el.type === 'double_arrow') body += addHead(geom.tailDirFrom, p1);
      } else if (el.type === 'image' && el.imageDataUrl) {
        body = `<image href="${el.imageDataUrl}" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" />`;
      } else if (el.type === 'frame' || el.type === 'slide') {
        const label = esc(el.text || (el.type === 'slide' ? 'Slide' : 'Frame / Zone'));
        const pillW = Math.min(b.width, Math.max(96, label.length * 8 + 20));
        body = `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="10" fill="${fill}" ${common} />`
          + `<rect x="${b.x}" y="${b.y - 24}" width="${pillW}" height="22" rx="6" fill="${el.strokeColor}" />`
          + `<text x="${b.x + 10}" y="${b.y - 13}" fill="#ffffff" font-family="${svgFont}" font-size="12" font-weight="700" dominant-baseline="middle">${label}</text>`;
      } else if (el.type === 'rectangle' || el.type === 'rounded_rect') {
        const r = el.type === 'rounded_rect' ? 14 : 3;
        body = `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${r}" fill="${fill}" ${common} />`;
      } else if (el.type === 'callout') {
        const tailH = Math.min(18, Math.max(10, b.height * 0.22));
        const bodyH = Math.max(16, b.height - tailH);
        const r = Math.min(12, b.width / 4, bodyH / 3);
        const tx2 = b.x + Math.min(b.width - r, Math.max(46, b.width * 0.34));
        const tipX = b.x + Math.max(16, b.width * 0.16);
        const tx1 = b.x + Math.max(24, b.width * 0.24);
        const d = `M${b.x + r},${b.y} L${b.x + b.width - r},${b.y} Q${b.x + b.width},${b.y} ${b.x + b.width},${b.y + r} L${b.x + b.width},${b.y + bodyH - r} Q${b.x + b.width},${b.y + bodyH} ${b.x + b.width - r},${b.y + bodyH} L${tx2},${b.y + bodyH} L${tipX},${b.y + b.height} L${tx1},${b.y + bodyH} L${b.x + r},${b.y + bodyH} Q${b.x},${b.y + bodyH} ${b.x},${b.y + bodyH - r} L${b.x},${b.y + r} Q${b.x},${b.y} ${b.x + r},${b.y} Z`;
        body = `<path d="${d}" fill="${fill}" ${common} />`;
      } else if (el.type === 'circle') {
        body = `<ellipse cx="${b.x + b.width / 2}" cy="${b.y + b.height / 2}" rx="${b.width / 2}" ry="${b.height / 2}" fill="${fill}" ${common} />`;
      } else if (el.type === 'diamond') {
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        body = `<polygon points="${cx},${b.y} ${b.x + b.width},${cy} ${cx},${b.y + b.height} ${b.x},${cy}" fill="${fill}" ${common} />`;
      } else if (el.type === 'triangle') {
        body = `<polygon points="${b.x + b.width / 2},${b.y} ${b.x + b.width},${b.y + b.height} ${b.x},${b.y + b.height}" fill="${fill}" ${common} />`;
      } else if (el.type === 'parallelogram') {
        const skew = Math.min(28, b.width * 0.22);
        body = `<polygon points="${b.x + skew},${b.y} ${b.x + b.width},${b.y} ${b.x + b.width - skew},${b.y + b.height} ${b.x},${b.y + b.height}" fill="${fill}" ${common} />`;
      } else if (el.type === 'hexagon') {
        const inset = Math.min(26, b.width * 0.22);
        const cy = b.y + b.height / 2;
        body = `<polygon points="${b.x + inset},${b.y} ${b.x + b.width - inset},${b.y} ${b.x + b.width},${cy} ${b.x + b.width - inset},${b.y + b.height} ${b.x + inset},${b.y + b.height} ${b.x},${cy}" fill="${fill}" ${common} />`;
      } else if (el.type === 'star') {
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 5;
          const rx = (i % 2 === 0 ? 1 : 0.42) * Math.max(2, b.width / 2);
          const ry = (i % 2 === 0 ? 1 : 0.42) * Math.max(2, b.height / 2);
          pts.push(`${(cx + Math.cos(ang) * rx).toFixed(1)},${(cy + Math.sin(ang) * ry).toFixed(1)}`);
        }
        body = `<polygon points="${pts.join(' ')}" fill="${fill}" ${common} />`;
      } else if (el.type === 'cylinder') {
        body = `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${Math.round(b.width / 4)}" fill="${fill}" ${common} />`;
      } else if (el.type === 'cloud') {
        body = `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="${Math.round(Math.min(b.width, b.height) * 0.35)}" fill="${fill}" ${common} />`;
      } else if (el.type === 'sticky') {
        const stickyFill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : '#fef08a';
        body = `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="8" fill="${stickyFill}" stroke="${el.strokeColor}" stroke-width="1.5" />`;
      } else if (el.type === 'icon') {
        const def = DIAGRAM_ICONS.find((i) => i.id === el.iconName) || DIAGRAM_ICONS[0];
        const iconSize = Math.min(b.width, b.height) * 0.65;
        const scale = iconSize / 24;
        const ox = b.x + (b.width - iconSize) / 2;
        const oy = b.y + (el.text ? (b.height - iconSize) * 0.28 : (b.height - iconSize) / 2);
        const iconMarkup = [
          ...(def.rects || []).map((rc) => `<rect x="${rc.x}" y="${rc.y}" width="${rc.w}" height="${rc.h}" rx="${rc.rx || 0}" />`),
          ...(def.circles || []).map((c) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" />`),
          ...def.paths.map((p) => `<path d="${p}" />`),
        ].join('');
        body = `${fill !== 'none' ? `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="12" fill="${fill}" />` : ''}<g transform="translate(${ox},${oy}) scale(${scale})" fill="none" stroke="${el.strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconMarkup}</g>`;
      }

      if (el.type !== 'frame' && el.type !== 'slide' && (el.text || el.type === 'text' || el.type === 'sticky')) {
        const rawText = el.text || (el.type === 'sticky' ? 'Sticky Note' : 'Text');
        const lines = rawText.split('\n');
        const fs = el.fontSize || 14;
        const lh = fs * 1.3;
        const textColor = resolveLabelColor(el, style.isDark);
        const isLine = (el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') && el.points && el.points.length >= 2;
        const connLabel = isLine
          ? getConnectorGeometry(el.points![0], el.points![1], el.routeType || 'straight', el.startBinding?.anchor, el.endBinding?.anchor).labelPos
          : null;
        const baseCy = isLine && connLabel
          ? connLabel.y
          : el.type === 'icon'
          ? b.y + b.height - 12
          : el.type === 'callout'
          ? b.y + b.height * 0.4
          : el.type === 'cylinder'
          ? b.y + b.height * 0.56
          : b.y + b.height / 2;
        const tx = isLine && connLabel
          ? connLabel.x
          : el.textAlign === 'left'
          ? b.x + 12
          : el.textAlign === 'right'
          ? b.x + b.width - 12
          : b.x + b.width / 2;
        const anchor = isLine ? 'middle' : el.textAlign === 'left' ? 'start' : el.textAlign === 'right' ? 'end' : 'middle';
        const startY = baseCy - ((lines.length - 1) * lh) / 2;
        const spans = lines
          .map((line, i) => `<tspan x="${tx}" y="${(startY + i * lh).toFixed(1)}">${esc(line)}</tspan>`)
          .join('');
        body += `<text fill="${textColor}" font-family="${svgFont}" font-size="${fs}" font-weight="${svgWeight}"${svgItalic} text-anchor="${anchor}" dominant-baseline="middle">${spans}</text>`;
      }

      return body;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${includeBackground ? `<rect width="100%" height="100%" fill="${style.fill}" />` : ''}
  <g transform="translate(${pan.x.toFixed(2)}, ${pan.y.toFixed(2)}) scale(${zoom.toFixed(4)})">
  ${itemsSvg}
  </g>
</svg>`;
}

export function createStarterTemplate(template: 'architecture' | 'flowchart' | 'mindmap'): SceneElement[] {
  if (template === 'architecture') {
    return [
      { id: 'af0', type: 'frame', x: 45, y: 55, width: 810, height: 325, strokeColor: '#4f46e5', fillColor: 'rgba(79,70,229,0.03)', strokeWidth: 2, strokeStyle: 'dashed', opacity: 1, text: 'Production Cloud VPC', fontFamily: 'sans', fontWeight: 'bold' },
      { id: 'a1', type: 'icon', iconName: 'laptop', x: 70, y: 170, width: 100, height: 90, strokeColor: '#4f46e5', fillColor: '#eef2ff', strokeWidth: 2, strokeStyle: 'solid', opacity: 1, text: 'Web Client' },
      { id: 'a2', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 175, y: 215 }, { x: 245, y: 215 }], strokeColor: '#64748b', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
      { id: 'a3', type: 'rounded_rect', x: 250, y: 175, width: 140, height: 80, strokeColor: '#0284c7', fillColor: '#e0f2fe', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'API Gateway\n(Auth & Rate Limit)' },
      { id: 'a4', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 395, y: 200 }, { x: 475, y: 135 }], strokeColor: '#64748b', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
      { id: 'a5', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 395, y: 230 }, { x: 475, y: 295 }], strokeColor: '#64748b', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'dashed', opacity: 1 },
      { id: 'a6', type: 'hexagon', x: 480, y: 95, width: 150, height: 75, strokeColor: '#059669', fillColor: '#d1fae5', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Core Service' },
      { id: 'a7', type: 'icon', iconName: 'layers', x: 485, y: 260, width: 140, height: 85, strokeColor: '#d97706', fillColor: '#fef3c7', strokeWidth: 2, strokeStyle: 'solid', opacity: 1, text: 'Redis Queue' },
      { id: 'a8', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 635, y: 132 }, { x: 705, y: 132 }], strokeColor: '#64748b', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
      { id: 'a9', type: 'cylinder', x: 710, y: 85, width: 120, height: 95, strokeColor: '#9333ea', fillColor: '#f3e8ff', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Primary DB' },
    ];
  }

  if (template === 'flowchart') {
    return [
      { id: 'f1', type: 'rounded_rect', x: 360, y: 40, width: 150, height: 56, strokeColor: '#059669', fillColor: '#d1fae5', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Start Process', fontWeight: 'bold' },
      { id: 'f2', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 435, y: 100 }, { x: 435, y: 145 }], strokeColor: '#475569', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
      { id: 'f3', type: 'parallelogram', x: 345, y: 150, width: 180, height: 60, strokeColor: '#0284c7', fillColor: '#e0f2fe', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Read User Input' },
      { id: 'f4', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 435, y: 215 }, { x: 435, y: 260 }], strokeColor: '#475569', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
      { id: 'f5', type: 'diamond', x: 350, y: 265, width: 170, height: 95, strokeColor: '#d97706', fillColor: '#fef3c7', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Is Valid?' },
      { id: 'f6', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 525, y: 312 }, { x: 630, y: 312 }], strokeColor: '#059669', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Yes' },
      { id: 'f7', type: 'rectangle', x: 635, y: 277, width: 150, height: 70, strokeColor: '#4f46e5', fillColor: '#eef2ff', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Save & Continue' },
      { id: 'f8', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 345, y: 312 }, { x: 235, y: 312 }], strokeColor: '#e11d48', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'No' },
      { id: 'f9', type: 'callout', x: 85, y: 272, width: 145, height: 84, strokeColor: '#e11d48', fillColor: '#ffe4e6', strokeWidth: 2, strokeStyle: 'solid', opacity: 1, text: 'Show Error\n& Retry' },
    ];
  }

  return [
    { id: 'm1', type: 'cloud', x: 340, y: 195, width: 190, height: 110, strokeColor: '#4f46e5', fillColor: '#eef2ff', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1, text: 'Core Product Idea', fontFamily: 'hand', fontSize: 18, fontWeight: 'bold' },
    { id: 'm2', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 340, y: 235 }, { x: 240, y: 140 }], strokeColor: '#0284c7', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
    { id: 'm3', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 530, y: 235 }, { x: 635, y: 140 }], strokeColor: '#059669', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
    { id: 'm4', type: 'arrow', x: 0, y: 0, width: 0, height: 0, points: [{ x: 435, y: 310 }, { x: 435, y: 380 }], strokeColor: '#d97706', fillColor: 'transparent', strokeWidth: 2.5, strokeStyle: 'solid', opacity: 1 },
    { id: 'm5', type: 'sticky', x: 90, y: 75, width: 150, height: 95, strokeColor: '#0ea5e9', fillColor: '#bae6fd', strokeWidth: 1.5, strokeStyle: 'solid', opacity: 1, text: 'Target Users\n& Pain Points', fontFamily: 'hand' },
    { id: 'm6', type: 'sticky', x: 640, y: 75, width: 150, height: 95, strokeColor: '#22c55e', fillColor: '#bbf7d0', strokeWidth: 1.5, strokeStyle: 'solid', opacity: 1, text: 'MVP Features\n& Launch Plan', fontFamily: 'hand' },
    { id: 'm7', type: 'sticky', x: 360, y: 385, width: 150, height: 95, strokeColor: '#eab308', fillColor: '#fef08a', strokeWidth: 1.5, strokeStyle: 'solid', opacity: 1, text: 'Revenue & KPIs', fontFamily: 'hand' },
  ];
}
