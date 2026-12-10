import { AnchorSide, SceneElement, StrokeStyle, getAnchorPoint } from './whiteboardScene';

interface ParsedNode {
  id: string;
  label: string;
  shape: SceneElement['type'];
  subgroup?: string;
}

interface ParsedEdge {
  from: string;
  to: string;
  label?: string;
  type: 'arrow' | 'double_arrow' | 'line';
  strokeStyle: StrokeStyle;
}

const NODE_PALETTE = [
  { stroke: '#4f46e5', fill: '#eef2ff' },
  { stroke: '#0284c7', fill: '#e0f2fe' },
  { stroke: '#059669', fill: '#d1fae5' },
  { stroke: '#d97706', fill: '#fef3c7' },
  { stroke: '#9333ea', fill: '#f3e8ff' },
  { stroke: '#e11d48', fill: '#ffe4e6' },
];

function parseNodeToken(raw: string): { id: string; label?: string; shape?: SceneElement['type'] } {
  const token = raw.trim();
  const patterns: Array<{ regex: RegExp; shape: SceneElement['type'] }> = [
    { regex: /^([A-Za-z0-9_-]+)\[\((.+?)\)\]$/, shape: 'cylinder' },
    { regex: /^([A-Za-z0-9_-]+)\[\[(.+?)\]\]$/, shape: 'hexagon' },
    { regex: /^([A-Za-z0-9_-]+)\(\((.+?)\)\)$/, shape: 'circle' },
    { regex: /^([A-Za-z0-9_-]+)\(\[(.+?)\]\)$/, shape: 'cloud' },
    { regex: /^([A-Za-z0-9_-]+)\{(.+?)\}$/, shape: 'diamond' },
    { regex: /^([A-Za-z0-9_-]+)\((.+?)\)$/, shape: 'rounded_rect' },
    { regex: /^([A-Za-z0-9_-]+)\[(.+?)\]$/, shape: 'rounded_rect' },
  ];
  for (const { regex, shape } of patterns) {
    const m = token.match(regex);
    if (m) {
      return { id: m[1], label: m[2].replace(/^["']|["']$/g, '').trim(), shape };
    }
  }
  const bare = token.match(/^([A-Za-z0-9_-]+)$/);
  if (bare) return { id: bare[1] };
  return { id: token.replace(/[^A-Za-z0-9_-]/g, '_') || 'node', label: token };
}

export function parseMermaidToElements(source: string): SceneElement[] {
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%') && !l.startsWith('//'));

  let direction: 'LR' | 'TD' = 'LR';
  const nodeMap = new Map<string, ParsedNode>();
  const edges: ParsedEdge[] = [];
  let activeSubgraph: string | undefined;

  const ensureNode = (rawToken: string): ParsedNode => {
    const parsed = parseNodeToken(rawToken);
    const existing = nodeMap.get(parsed.id);
    if (existing) {
      if (parsed.label) existing.label = parsed.label;
      if (parsed.shape) existing.shape = parsed.shape;
      if (activeSubgraph && !existing.subgroup) existing.subgroup = activeSubgraph;
      return existing;
    }
    const created: ParsedNode = {
      id: parsed.id,
      label: parsed.label || parsed.id,
      shape: parsed.shape || 'rounded_rect',
      subgroup: activeSubgraph,
    };
    nodeMap.set(parsed.id, created);
    return created;
  };

  for (const line of lines) {
    const dirMatch = line.match(/^(?:flowchart|graph)\s+(LR|RL|TD|TB)/i);
    if (dirMatch) {
      const d = dirMatch[1].toUpperCase();
      direction = d === 'TD' || d === 'TB' ? 'TD' : 'LR';
      continue;
    }
    if (/^direction\s*:\s*(left|right|top|bottom|down)/i.test(line)) {
      direction = /top|bottom|down/i.test(line) ? 'TD' : 'LR';
      continue;
    }
    const subMatch = line.match(/^subgraph\s+(.+)$/i);
    if (subMatch) {
      activeSubgraph = subMatch[1].replace(/^["']|["']$/g, '').trim();
      continue;
    }
    if (/^end$/i.test(line)) {
      activeSubgraph = undefined;
      continue;
    }

    // Match edges: A -->|lbl| B | A -.-> B | A <--> B | A -- lbl --> B | A -> B
    const edgeMatch =
      line.match(/^(.+?)\s*(<-->|-\.->|-->|---|->|<->)\s*(?:\|([^|]+)\|)?\s*(.+)$/) ||
      line.match(/^(.+?)\s*--\s*([^-]+?)\s*-->\s*(.+)$/);

    if (edgeMatch) {
      const isDashText = edgeMatch.length === 4 && !line.includes('|') && line.includes('-- ');
      const lhs = edgeMatch[1];
      const op = isDashText ? '-->' : edgeMatch[2];
      const edgeLabel = (isDashText ? edgeMatch[2] : edgeMatch[3])?.trim();
      const rhs = isDashText ? edgeMatch[3] : edgeMatch[4];

      // Handle chained single line edges like A --> B : label
      const rhsSplit = rhs.split(/\s*:\s*/);
      const fromNode = ensureNode(lhs);
      const toNode = ensureNode(rhsSplit[0]);
      edges.push({
        from: fromNode.id,
        to: toNode.id,
        label: edgeLabel || rhsSplit[1]?.trim(),
        type: op === '<-->' || op === '<->' ? 'double_arrow' : op === '---' ? 'line' : 'arrow',
        strokeStyle: op === '-.->' ? 'dashed' : 'solid',
      });
      continue;
    }

    // Standalone node declaration
    if (/^[A-Za-z0-9_-]+(\[|\(|\{)/.test(line)) {
      ensureNode(line);
    }
  }

  const nodes = Array.from(nodeMap.values());
  if (nodes.length === 0) return [];

  // Topological level calculation
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const e of edges) {
    adj.get(e.from)?.push(e.to);
    inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1);
  }

  const level = new Map<string, number>();
  const queue: string[] = [];
  for (const n of nodes) {
    if ((inDegree.get(n.id) || 0) === 0) {
      queue.push(n.id);
      level.set(n.id, 0);
    }
  }
  if (queue.length === 0) {
    queue.push(nodes[0].id);
    level.set(nodes[0].id, 0);
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curLvl = level.get(cur) || 0;
    for (const nxt of adj.get(cur) || []) {
      const nextLvl = curLvl + 1;
      if ((level.get(nxt) ?? -1) < nextLvl && nextLvl < nodes.length + 2) {
        level.set(nxt, nextLvl);
        queue.push(nxt);
      }
    }
  }
  for (const n of nodes) {
    if (!level.has(n.id)) level.set(n.id, 0);
  }

  // Group nodes by level
  const byLevel = new Map<number, ParsedNode[]>();
  for (const n of nodes) {
    const l = level.get(n.id) || 0;
    if (!byLevel.has(l)) byLevel.set(l, []);
    byLevel.get(l)!.push(n);
  }

  const ts = Date.now();
  const createdNodes = new Map<string, SceneElement>();
  const result: SceneElement[] = [];

  const startX = 90;
  const startY = 95;
  const colGap = 270;
  const rowGap = 140;

  let colorIdx = 0;
  const levelsSorted = Array.from(byLevel.keys()).sort((a, b) => a - b);
  for (const lvl of levelsSorted) {
    const group = byLevel.get(lvl)!;
    group.forEach((node, idx) => {
      const w = node.shape === 'diamond' ? 150 : node.shape === 'cylinder' ? 130 : 165;
      const h = node.shape === 'diamond' ? 92 : node.shape === 'cylinder' ? 88 : 74;
      const x = direction === 'LR' ? startX + lvl * colGap : startX + idx * colGap;
      const y = direction === 'LR' ? startY + idx * rowGap : startY + lvl * rowGap;
      const palette = NODE_PALETTE[colorIdx % NODE_PALETTE.length];
      colorIdx++;

      const el: SceneElement = {
        id: `mmd_${node.id}_${ts}_${colorIdx}`,
        type: node.shape,
        x,
        y,
        width: w,
        height: h,
        strokeColor: palette.stroke,
        fillColor: palette.fill,
        strokeWidth: 2.2,
        strokeStyle: 'solid',
        opacity: 1,
        text: node.label,
        fontFamily: 'sans',
        fontSize: 14,
        fontWeight: 'bold',
      };
      createdNodes.set(node.id, el);
      result.push(el);
    });
  }

  // Wrap any named subgraphs with Zone Frames
  const subgroupNames = Array.from(new Set(nodes.map((n) => n.subgroup).filter(Boolean) as string[]));
  subgroupNames.forEach((sg, idx) => {
    const sgNodes = nodes.filter((n) => n.subgroup === sg).map((n) => createdNodes.get(n.id)!);
    if (sgNodes.length === 0) return;
    const minX = Math.min(...sgNodes.map((n) => n.x)) - 28;
    const minY = Math.min(...sgNodes.map((n) => n.y)) - 34;
    const maxX = Math.max(...sgNodes.map((n) => n.x + n.width)) + 28;
    const maxY = Math.max(...sgNodes.map((n) => n.y + n.height)) + 24;
    result.unshift({
      id: `mmd_frame_${ts}_${idx}`,
      type: 'frame',
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      strokeColor: '#4f46e5',
      fillColor: 'rgba(79,70,229,0.03)',
      strokeWidth: 2,
      strokeStyle: 'dashed',
      opacity: 1,
      text: sg,
      fontFamily: 'sans',
      fontWeight: 'bold',
    });
  });

  // Add bound connectors
  edges.forEach((edge, idx) => {
    const fromEl = createdNodes.get(edge.from);
    const toEl = createdNodes.get(edge.to);
    if (!fromEl || !toEl) return;

    let startAnchor: AnchorSide = direction === 'LR' ? 'right' : 'bottom';
    let endAnchor: AnchorSide = direction === 'LR' ? 'left' : 'top';
    if (direction === 'LR' && toEl.x < fromEl.x) {
      startAnchor = 'left';
      endAnchor = 'right';
    } else if (direction === 'LR' && toEl.x === fromEl.x) {
      startAnchor = toEl.y >= fromEl.y ? 'bottom' : 'top';
      endAnchor = toEl.y >= fromEl.y ? 'top' : 'bottom';
    }

    const p1 = getAnchorPoint(fromEl, startAnchor);
    const p2 = getAnchorPoint(toEl, endAnchor);
    result.push({
      id: `mmd_edge_${ts}_${idx}`,
      type: edge.type,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      points: [p1, p2],
      strokeColor: '#64748b',
      fillColor: 'transparent',
      strokeWidth: 2.2,
      strokeStyle: edge.strokeStyle,
      opacity: 1,
      text: edge.label,
      routeType: edges.length > 4 ? 'elbow' : 'straight',
      startBinding: { elementId: fromEl.id, anchor: startAnchor },
      endBinding: { elementId: toEl.id, anchor: endAnchor },
    });
  });

  return result;
}

export function exportElementsToMermaid(elements: SceneElement[]): string {
  const shapeNodes = elements.filter(
    (e) => e.type !== 'pen' && e.type !== 'chalk' && e.type !== 'highlighter' && e.type !== 'line' && e.type !== 'arrow' && e.type !== 'double_arrow' && e.type !== 'frame' && e.type !== 'slide' && e.type !== 'image'
  );
  if (shapeNodes.length === 0) return 'flowchart LR\n  A[Client] --> B[API Gateway]\n  B --> C[(Database)]';

  const idAlias = new Map<string, string>();
  shapeNodes.forEach((n, idx) => {
    idAlias.set(n.id, `N${idx + 1}`);
  });

  const lines: string[] = ['flowchart LR'];
  shapeNodes.forEach((n) => {
    const alias = idAlias.get(n.id)!;
    const label = (n.text || n.type).replace(/\n/g, ' ');
    if (n.type === 'diamond') lines.push(`  ${alias}{"${label}"}`);
    else if (n.type === 'cylinder') lines.push(`  ${alias}[("${label}")]`);
    else if (n.type === 'circle') lines.push(`  ${alias}(("${label}"))`);
    else if (n.type === 'hexagon') lines.push(`  ${alias}[["${label}"]]`);
    else lines.push(`  ${alias}["${label}"]`);
  });

  const connectors = elements.filter((e) => e.type === 'arrow' || e.type === 'double_arrow' || e.type === 'line');
  connectors.forEach((c) => {
    const fromAlias = c.startBinding ? idAlias.get(c.startBinding.elementId) : undefined;
    const toAlias = c.endBinding ? idAlias.get(c.endBinding.elementId) : undefined;
    if (!fromAlias || !toAlias) return;
    const op = c.type === 'double_arrow' ? '<-->' : c.type === 'line' ? '---' : c.strokeStyle === 'dashed' ? '-.->' : '-->';
    const lbl = c.text ? `|${c.text.replace(/\|/g, '/')}|` : '';
    lines.push(`  ${fromAlias} ${op}${lbl} ${toAlias}`);
  });

  return lines.join('\n');
}
