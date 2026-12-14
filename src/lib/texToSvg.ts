// Pure client-side LaTeX math-to-SVG layout engine (no external CDN fonts required).

const SYMBOL_MAP: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
  sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ',
  psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', ast: '∗', star: '⋆',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈',
  equiv: '≡', sim: '∼', propto: '∝', infty: '∞', partial: '∂', nabla: '∇',
  to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔',
  Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', mapsto: '↦',
  in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩',
  forall: '∀', exists: '∃', neg: '¬', land: '∧', lor: '∨', empty: '∅',
  sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮',
  degree: '°', prime: '′', ldots: '…', cdots: '⋯', quad: '  ', qquad: '    ',
};

const OPERATORS = new Set(['=', '+', '-', '<', '>', '±', '∓', '×', '÷', '≤', '≥', '≠', '≈', '≡', '→', '⇒', '∈']);
const BIG_OPS = new Set(['∑', '∏', '∫', '∬', '∮', 'lim']);

interface Box {
  w: number;
  a: number; // ascent above baseline
  d: number; // descent below baseline
  render: (x: number, yBaseline: number) => string;
}

type Token =
  | { type: 'text'; value: string }
  | { type: 'cmd'; value: string }
  | { type: 'lbrace' }
  | { type: 'rbrace' }
  | { type: 'sub' }
  | { type: 'sup' }
  | { type: 'amp' }
  | { type: 'newline' };

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === '\\') {
      const next = input[i + 1];
      if (next === '\\') {
        tokens.push({ type: 'newline' });
        i += 2;
        continue;
      }
      if (next && '{}%$&#_ '.includes(next)) {
        tokens.push({ type: 'text', value: next });
        i += 2;
        continue;
      }
      let j = i + 1;
      while (j < input.length && /[a-zA-Z]/.test(input[j])) j++;
      tokens.push({ type: 'cmd', value: input.slice(i + 1, j) });
      i = j;
      continue;
    }
    if (ch === '{') { tokens.push({ type: 'lbrace' }); i++; continue; }
    if (ch === '}') { tokens.push({ type: 'rbrace' }); i++; continue; }
    if (ch === '_') { tokens.push({ type: 'sub' }); i++; continue; }
    if (ch === '^') { tokens.push({ type: 'sup' }); i++; continue; }
    if (ch === '&') { tokens.push({ type: 'amp' }); i++; continue; }
    tokens.push({ type: 'text', value: ch });
    i++;
  }
  return tokens;
}

function charWidth(ch: string, fontSize: number, bold = false): number {
  const factor = bold ? 1.05 : 1;
  if ('il1|.,;:!()[]'.includes(ch)) return fontSize * 0.34 * factor;
  if ('mwMW∑∏∫∞'.includes(ch)) return fontSize * 0.85 * factor;
  if (ch === ' ') return fontSize * 0.28;
  return fontSize * 0.56 * factor;
}

function makeTextBox(
  str: string,
  fontSize: number,
  color: string,
  italic = false,
  bold = false
): Box {
  const w = Array.from(str).reduce((s, c) => s + charWidth(c, fontSize, bold), 0);
  const a = fontSize * 0.76;
  const d = fontSize * 0.24;
  return {
    w,
    a,
    d,
    render: (x, y) =>
      `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize.toFixed(2)}" font-style="${italic ? 'italic' : 'normal'}" font-weight="${bold ? '700' : '400'}" fill="${escapeXml(color)}">${escapeXml(str)}</text>`,
  };
}

function hStack(boxes: Box[], gap = 0): Box {
  if (boxes.length === 0) return { w: 0, a: 0, d: 0, render: () => '' };
  let w = 0;
  let a = 0;
  let d = 0;
  boxes.forEach((b, i) => {
    w += b.w + (i > 0 ? gap : 0);
    a = Math.max(a, b.a);
    d = Math.max(d, b.d);
  });
  return {
    w,
    a,
    d,
    render: (x, y) => {
      let cx = x;
      return boxes
        .map((b, i) => {
          if (i > 0) cx += gap;
          const out = b.render(cx, y);
          cx += b.w;
          return out;
        })
        .join('');
    },
  };
}

export interface LatexRenderOptions {
  tex: string;
  fontSize?: number;
  color?: string;
  background?: string; // 'transparent' or hex
  padding?: number;
}

export function renderLatexToSvg(opts: LatexRenderOptions): {
  svg: string;
  width: number;
  height: number;
} {
  const baseSize = opts.fontSize ?? 36;
  const color = opts.color ?? '#0f172a';
  const padding = opts.padding ?? 20;
  const tokens = tokenize(opts.tex.trim() || 'E = mc^2');
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseGroup(fontSize: number, textMode = false, bold = false): Box {
    const t = peek();
    if (!t) return makeTextBox('', fontSize, color);
    if (t.type === 'lbrace') {
      next();
      const box = parseSeq(fontSize, ['rbrace'], textMode, bold);
      if (peek()?.type === 'rbrace') next();
      return box;
    }
    return parseAtom(fontSize, textMode, bold);
  }

  function parseTextRaw(): string {
    const t = peek();
    if (t?.type !== 'lbrace') return t?.type === 'text' ? (next(), t.value) : '';
    next();
    let out = '';
    while (pos < tokens.length) {
      const cur = next();
      if (cur.type === 'rbrace') break;
      if (cur.type === 'text') out += cur.value;
      else if (cur.type === 'cmd') out += SYMBOL_MAP[cur.value] || cur.value;
    }
    return out;
  }

  function parseMatrix(fontSize: number, delim: [string, string]): Box {
    const rows: Box[][] = [[]];
    while (pos < tokens.length) {
      const t = peek();
      if (t?.type === 'cmd' && t.value === 'end') {
        next();
        parseTextRaw();
        break;
      }
      if (t?.type === 'amp') {
        next();
        rows[rows.length - 1].push({ w: 0, a: 0, d: 0, render: () => '' });
        continue;
      }
      if (t?.type === 'newline') {
        next();
        rows.push([]);
        continue;
      }
      const cell = parseSeq(fontSize * 0.9, ['amp', 'newline', 'cmd_end'], false, false);
      const curRow = rows[rows.length - 1];
      if (curRow.length === 0) curRow.push(cell);
      else curRow[curRow.length - 1] = cell;
    }

    const numCols = Math.max(1, ...rows.map((r) => r.length));
    const colWidths = Array(numCols).fill(0);
    rows.forEach((r) =>
      r.forEach((c, ci) => {
        colWidths[ci] = Math.max(colWidths[ci], c.w);
      })
    );
    const colGap = fontSize * 0.65;
    const rowGap = fontSize * 0.45;
    const rowHeights = rows.map((r) => {
      const ma = Math.max(fontSize * 0.7, ...r.map((c) => c.a));
      const md = Math.max(fontSize * 0.25, ...r.map((c) => c.d));
      return { a: ma, d: md, h: ma + md };
    });
    const innerW = colWidths.reduce((s, w) => s + w, 0) + colGap * (numCols - 1);
    const innerH = rowHeights.reduce((s, r) => s + r.h, 0) + rowGap * Math.max(0, rows.length - 1);

    const midAxis = fontSize * 0.28;
    const matBox: Box = {
      w: innerW,
      a: innerH / 2 + midAxis,
      d: innerH / 2 - midAxis,
      render: (x, y) => {
        let curY = y - matBox.a;
        const parts: string[] = [];
        rows.forEach((r, ri) => {
          const rh = rowHeights[ri];
          const baseLineY = curY + rh.a;
          let curX = x;
          for (let ci = 0; ci < numCols; ci++) {
            const cell = r[ci];
            if (cell) {
              const cx = curX + (colWidths[ci] - cell.w) / 2;
              parts.push(cell.render(cx, baseLineY));
            }
            curX += colWidths[ci] + colGap;
          }
          curY += rh.h + rowGap;
        });
        return parts.join('');
      },
    };

    const parenW = fontSize * 0.42;
    const sw = Math.max(1.4, fontSize * 0.055);
    const wrapParen = (side: 'left' | 'right', sym: string): Box => ({
      w: sym ? parenW : 0,
      a: matBox.a + 4,
      d: matBox.d + 4,
      render: (x, y) => {
        if (!sym) return '';
        const top = y - matBox.a - 2;
        const bot = y + matBox.d + 2;
        if (sym === '[') {
          const leg = parenW * 0.55;
          const xEdge = side === 'left' ? x + sw : x + parenW - sw;
          const xIn = side === 'left' ? xEdge + leg : xEdge - leg;
          return `<path d="M ${xIn} ${top} L ${xEdge} ${top} L ${xEdge} ${bot} L ${xIn} ${bot}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}" />`;
        }
        const xBase = side === 'left' ? x + parenW * 0.8 : x + parenW * 0.2;
        const xCtrl = side === 'left' ? x + parenW * 0.05 : x + parenW * 0.95;
        return `<path d="M ${xBase} ${top} Q ${xCtrl} ${(top + bot) / 2} ${xBase} ${bot}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}" stroke-linecap="round" />`;
      },
    });

    return hStack([wrapParen('left', delim[0]), matBox, wrapParen('right', delim[1])], fontSize * 0.12);
  }

  function parseAtom(fontSize: number, textMode = false, bold = false): Box {
    const t = next();
    if (!t) return makeTextBox('', fontSize, color);

    if (t.type === 'text') {
      const isOp = OPERATORS.has(t.value);
      const isVar = !textMode && /[a-zA-Z]/.test(t.value);
      const box = makeTextBox(t.value, fontSize, color, isVar && !bold, bold);
      if (isOp) {
        const padOp = fontSize * 0.2;
        return {
          w: box.w + padOp * 2,
          a: box.a,
          d: box.d,
          render: (x, y) => box.render(x + padOp, y),
        };
      }
      return box;
    }

    if (t.type === 'lbrace') {
      const inner = parseSeq(fontSize, ['rbrace'], textMode, bold);
      if (peek()?.type === 'rbrace') next();
      return inner;
    }

    if (t.type === 'cmd') {
      const c = t.value;
      if (c === 'frac' || c === 'dfrac') {
        const num = parseGroup(fontSize * 0.84, textMode, bold);
        const den = parseGroup(fontSize * 0.84, textMode, bold);
        const barPad = fontSize * 0.14;
        const w = Math.max(num.w, den.w) + barPad * 2;
        const axis = fontSize * 0.28;
        const gap = fontSize * 0.12;
        const thick = Math.max(1.3, fontSize * 0.055);
        return {
          w,
          a: axis + gap + num.a + num.d,
          d: Math.max(0, gap + den.a + den.d - axis),
          render: (x, y) => {
            const barY = y - axis;
            const numY = barY - gap - num.d;
            const denY = barY + gap + den.a;
            return (
              num.render(x + (w - num.w) / 2, numY) +
              `<line x1="${x.toFixed(2)}" y1="${barY.toFixed(2)}" x2="${(x + w).toFixed(2)}" y2="${barY.toFixed(2)}" stroke="${escapeXml(color)}" stroke-width="${thick.toFixed(2)}" />` +
              den.render(x + (w - den.w) / 2, denY)
            );
          },
        };
      }

      if (c === 'sqrt') {
        let indexBox: Box | null = null;
        const pk = peek();
        if (pk && pk.type === 'text' && pk.value === '[') {
          next();
          indexBox = parseSeq(fontSize * 0.56, ['bracket_close'], textMode, bold);
        }
        const inner = parseGroup(fontSize, textMode, bold);
        const radW = fontSize * 0.52;
        const idxOffset = indexBox ? Math.max(0, indexBox.w - radW * 0.35) : 0;
        const topPad = fontSize * 0.16;
        const rightPad = fontSize * 0.12;
        const totalW = idxOffset + radW + inner.w + rightPad;
        const a = inner.a + topPad;
        const d = inner.d + fontSize * 0.06;
        const sw = Math.max(1.4, fontSize * 0.055);
        return {
          w: totalW,
          a,
          d,
          render: (x, y) => {
            const topY = y - a + sw;
            const botY = y + inner.d;
            const midY = y - inner.a * 0.25;
            const rx = x + idxOffset;
            const path = `<path d="M ${rx + radW * 0.08} ${midY} L ${rx + radW * 0.25} ${midY} L ${rx + radW * 0.5} ${botY} L ${rx + radW * 0.92} ${topY} L ${x + totalW} ${topY}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" />`;
            const idxSvg = indexBox ? indexBox.render(x, midY - fontSize * 0.14) : '';
            return idxSvg + path + inner.render(rx + radW, y);
          },
        };
      }

      if (c === 'text' || c === 'mathrm') {
        const raw = parseTextRaw();
        return makeTextBox(raw, fontSize * 0.94, color, false, false);
      }
      if (c === 'mathbf' || c === 'textbf') {
        return parseGroup(fontSize, false, true);
      }
      if (c === 'vec' || c === 'hat' || c === 'bar') {
        const base = parseGroup(fontSize, textMode, bold);
        const accentH = fontSize * 0.26;
        const sw = Math.max(1.3, fontSize * 0.05);
        return {
          w: base.w,
          a: base.a + accentH,
          d: base.d,
          render: (x, y) => {
            const ay = y - base.a - fontSize * 0.1;
            let accent = '';
            if (c === 'bar') {
              accent = `<line x1="${x + 1}" y1="${ay}" x2="${x + base.w - 1}" y2="${ay}" stroke="${escapeXml(color)}" stroke-width="${sw}" />`;
            } else if (c === 'hat') {
              const cx = x + base.w / 2;
              accent = `<path d="M ${x + 1} ${ay + 3} L ${cx} ${ay - 4} L ${x + base.w - 1} ${ay + 3}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}" />`;
            } else {
              accent = `<path d="M ${x + 1} ${ay} L ${x + base.w - 1} ${ay} M ${x + base.w - 5} ${ay - 3} L ${x + base.w - 1} ${ay} L ${x + base.w - 5} ${ay + 3}" fill="none" stroke="${escapeXml(color)}" stroke-width="${sw}" />`;
            }
            return base.render(x, y) + accent;
          },
        };
      }
      if (c === 'left') {
        const lTok = next();
        const lChar = lTok?.type === 'text' ? lTok.value : lTok?.type === 'cmd' ? SYMBOL_MAP[lTok.value] || '(' : '(';
        const inner = parseSeq(fontSize, ['cmd_right'], textMode, bold);
        let rChar = ')';
        const pkRight = peek();
        if (pkRight && pkRight.type === 'cmd' && pkRight.value === 'right') {
          next();
          const rTok = next();
          rChar = rTok?.type === 'text' ? rTok.value : rTok?.type === 'cmd' ? SYMBOL_MAP[rTok.value] || ')' : ')';
        }
        const dl = lChar === '.' ? '' : lChar;
        const dr = rChar === '.' ? '' : rChar;
        const scaleH = Math.max(1, (inner.a + inner.d) / (fontSize * 1.1));
        const dSize = fontSize * Math.min(2.2, scaleH);
        const lBox = dl ? makeTextBox(dl, dSize, color, false) : { w: 0, a: 0, d: 0, render: () => '' };
        const rBox = dr ? makeTextBox(dr, dSize, color, false) : { w: 0, a: 0, d: 0, render: () => '' };
        const centerBox = (b: Box): Box => ({
          w: b.w,
          a: inner.a,
          d: inner.d,
          render: (x, y) => b.render(x, y + (dSize - fontSize) * 0.22),
        });
        return hStack([centerBox(lBox), inner, centerBox(rBox)], fontSize * 0.06);
      }

      if (c === 'begin') {
        const env = parseTextRaw();
        const delim: [string, string] =
          env === 'bmatrix' ? ['[', ']'] : env === 'vmatrix' ? ['|', '|'] : ['(', ')'];
        return parseMatrix(fontSize, delim);
      }

      if (c === 'lim') {
        return makeTextBox('lim', fontSize, color, false, false);
      }

      if (['sin', 'cos', 'tan', 'log', 'ln', 'exp', 'max', 'min'].includes(c)) {
        return makeTextBox(c, fontSize, color, false, false);
      }

      if (SYMBOL_MAP[c]) {
        const sym = SYMBOL_MAP[c];
        const isBig = BIG_OPS.has(sym);
        const sz = isBig ? fontSize * 1.38 : fontSize;
        const pad = OPERATORS.has(sym) ? fontSize * 0.2 : 0;
        const box = makeTextBox(sym, sz, color, false, false);
        return {
          w: box.w + pad * 2,
          a: isBig ? sz * 0.62 : box.a,
          d: isBig ? sz * 0.35 : box.d,
          render: (x, y) => box.render(x + pad, isBig ? y + fontSize * 0.14 : y),
        };
      }

      return makeTextBox(c, fontSize, color, false, bold);
    }

    return makeTextBox('', fontSize, color);
  }

  function parseScriptable(fontSize: number, textMode = false, bold = false): Box {
    const base = parseAtom(fontSize, textMode, bold);
    let sub: Box | null = null;
    let sup: Box | null = null;

    while (peek() && (peek()!.type === 'sub' || peek()!.type === 'sup')) {
      const op = next()!;
      if (op.type === 'sub') sub = parseGroup(fontSize * 0.66, textMode, bold);
      else sup = parseGroup(fontSize * 0.66, textMode, bold);
    }

    if (!sub && !sup) return base;

    const scriptW = Math.max(sub?.w || 0, sup?.w || 0);
    const supShift = base.a * 0.58;
    const subShift = base.d + fontSize * 0.22;
    const finalA = Math.max(base.a, sup ? supShift + sup.a : 0);
    const finalD = Math.max(base.d, sub ? subShift + sub.d : 0);

    return {
      w: base.w + scriptW + fontSize * 0.04,
      a: finalA,
      d: finalD,
      render: (x, y) => {
        let out = base.render(x, y);
        const sx = x + base.w + fontSize * 0.03;
        if (sup) out += sup.render(sx, y - supShift);
        if (sub) out += sub.render(sx, y + subShift);
        return out;
      },
    };
  }

  function parseSeq(
    fontSize: number,
    stops: string[],
    textMode = false,
    bold = false
  ): Box {
    const parts: Box[] = [];
    while (pos < tokens.length) {
      const t = peek()!;
      if (t.type === 'rbrace' && stops.includes('rbrace')) break;
      if (t.type === 'amp' && stops.includes('amp')) break;
      if (t.type === 'newline' && stops.includes('newline')) break;
      if (t.type === 'text' && t.value === ']' && stops.includes('bracket_close')) {
        next();
        break;
      }
      if (t.type === 'cmd' && t.value === 'right' && stops.includes('cmd_right')) break;
      if (t.type === 'cmd' && t.value === 'end' && stops.includes('cmd_end')) break;
      parts.push(parseScriptable(fontSize, textMode, bold));
    }
    return hStack(parts, fontSize * 0.04);
  }

  const root = parseSeq(baseSize, []);
  const width = Math.max(40, Math.ceil(root.w + padding * 2));
  const height = Math.max(40, Math.ceil(root.a + root.d + padding * 2));
  const yBaseline = padding + root.a;

  const bgRect =
    opts.background && opts.background !== 'transparent'
      ? `<rect width="100%" height="100%" fill="${escapeXml(opts.background)}" />`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${bgRect}${root.render(padding, yBaseline)}</svg>`;
  return { svg, width, height };
}
