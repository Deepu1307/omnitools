export interface BgSample {
  id: string;
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CutoutOptions {
  samples: BgSample[];
  tolerance: number; // 5..100 (calibrated ~22 default)
  edgeProtect: number; // 0..100 (default 55)
  feather: number; // 0..10 (default 2)
  mode: 'flood' | 'global';
  trimOuterBorder: boolean;
  protectInteriorHoles: boolean;
  defringe: boolean;
}

/** Perceptual Redmean RGB color distance normalized into ~0..255 scale. */
export function perceptualColorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rmean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    ((2 + rmean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rmean) / 256) * db * db) / 3
  );
}

/** Median RGB over a 5x5 neighborhood around (cx, cy) so compression noise doesn't skew sampling. */
export function samplePatchColor(
  img: ImageData,
  cx: number,
  cy: number
): { r: number; g: number; b: number } {
  const { width: w, height: h, data } = img;
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let dy = -2; dy <= 2; dy++) {
    const yy = Math.max(0, Math.min(h - 1, cy + dy));
    for (let dx = -2; dx <= 2; dx++) {
      const xx = Math.max(0, Math.min(w - 1, cx + dx));
      const p = (yy * w + xx) * 4;
      rs.push(data[p]);
      gs.push(data[p + 1]);
      bs.push(data[p + 2]);
    }
  }
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);
  return { r: rs[mid], g: gs[mid], b: bs[mid] };
}

/**
 * Automatically detects the bounding rectangle of a bright / printed photo card
 * resting on a contrasting desk or mat (like photographed passport/ID prints).
 * Slightly trims the outermost paper/border margin so subject extraction stays clean.
 */
export function detectPhotoCardRect(img: ImageData): CropRect | null {
  const { width: w, height: h, data } = img;
  if (w < 40 || h < 40) return null;

  const targetMax = 240;
  const scale = Math.min(1, targetMax / Math.max(w, h));
  const sw = Math.max(24, Math.round(w * scale));
  const sh = Math.max(24, Math.round(h * scale));

  const lum = new Float32Array(sw * sh);
  const rgbBuf = new Uint8Array(sw * sh * 3);

  for (let sy = 0; sy < sh; sy++) {
    const oy = Math.min(h - 1, Math.round((sy / sh) * h));
    for (let sx = 0; sx < sw; sx++) {
      const ox = Math.min(w - 1, Math.round((sx / sw) * w));
      const op = (oy * w + ox) * 4;
      const sp = sy * sw + sx;
      const r = data[op];
      const g = data[op + 1];
      const b = data[op + 2];
      rgbBuf[sp * 3] = r;
      rgbBuf[sp * 3 + 1] = g;
      rgbBuf[sp * 3 + 2] = b;
      lum[sp] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  // Estimate dominant outer desk/mat color from outermost 4% strip (preferring top/left/right)
  const borderR: number[] = [];
  const borderG: number[] = [];
  const borderB: number[] = [];
  const marginX = Math.max(2, Math.floor(sw * 0.05));
  const marginY = Math.max(2, Math.floor(sh * 0.05));
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      if (sx < marginX || sx >= sw - marginX || sy < marginY) {
        const sp = (sy * sw + sx) * 3;
        borderR.push(rgbBuf[sp]);
        borderG.push(rgbBuf[sp + 1]);
        borderB.push(rgbBuf[sp + 2]);
      }
    }
  }
  borderR.sort((a, b) => a - b);
  borderG.sort((a, b) => a - b);
  borderB.sort((a, b) => a - b);
  const mIdx = Math.floor(borderR.length / 2);
  const deskR = borderR[mIdx] || 0;
  const deskG = borderG[mIdx] || 0;
  const deskB = borderB[mIdx] || 0;
  const deskLum = 0.299 * deskR + 0.587 * deskG + 0.114 * deskB;

  // Locate bright paper border or crisp high-contrast studio backdrop away from desk
  const isCardWall = new Uint8Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) {
    const r = rgbBuf[i * 3];
    const g = rgbBuf[i * 3 + 1];
    const b = rgbBuf[i * 3 + 2];
    const distFromDesk = perceptualColorDist(r, g, b, deskR, deskG, deskB);
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    const isBrightPaper = lum[i] > 168 && maxCh - minCh < 52 && deskLum < 155;
    if (isBrightPaper || (distFromDesk > 48 && lum[i] > 95)) {
      isCardWall[i] = 1;
    }
  }

  // Seal enclosed interiors (portraits inside white/blue paper card) by flood-filling exterior
  const extVisited = new Uint8Array(sw * sh);
  const extQ = new Int32Array(sw * sh);
  let eqh = 0;
  let eqt = 0;
  const pushExt = (idx: number) => {
    if (idx >= 0 && idx < sw * sh && !extVisited[idx] && !isCardWall[idx]) {
      extVisited[idx] = 1;
      extQ[eqt++] = idx;
    }
  };
  for (let sx = 0; sx < sw; sx++) {
    pushExt(sx);
    pushExt((sh - 1) * sw + sx);
  }
  for (let sy = 0; sy < sh; sy++) {
    pushExt(sy * sw);
    pushExt(sy * sw + sw - 1);
  }
  while (eqh < eqt) {
    const cur = extQ[eqh++];
    const cx = cur % sw;
    if (cx > 0) pushExt(cur - 1);
    if (cx < sw - 1) pushExt(cur + 1);
    if (cur >= sw) pushExt(cur - sw);
    if (cur + sw < sw * sh) pushExt(cur + sw);
  }

  // Everything NOT reachable from exterior is part of a solid enclosed card!
  const isCardSolid = new Uint8Array(sw * sh);
  for (let i = 0; i < sw * sh; i++) {
    if (!extVisited[i]) isCardSolid[i] = 1;
  }

  // Find connected component most central, compact, and rectangular
  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let bestScore = 0;
  let bestBox: { minX: number; maxX: number; minY: number; maxY: number } | null = null;

  for (let sy = 2; sy < sh - 2; sy++) {
    for (let sx = 2; sx < sw - 2; sx++) {
      const start = sy * sw + sx;
      if (!isCardSolid[start] || visited[start]) continue;

      let head = 0;
      let tail = 0;
      visited[start] = 1;
      queue[tail++] = start;

      let minX = sx;
      let maxX = sx;
      let minY = sy;
      let maxY = sy;
      let count = 0;
      let sumBright = 0;
      let touchesAnyEdge = false;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % sw;
        const cy = (cur - cx) / sw;
        count++;
        if (lum[cur] > 165) sumBright++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cx <= 1 || cx >= sw - 2 || cy <= 1 || cy >= sh - 2) touchesAnyEdge = true;

        const nbs = [cur - 1, cur + 1, cur - sw, cur + sw];
        for (const n of nbs) {
          if (n >= 0 && n < sw * sh && !visited[n] && isCardSolid[n]) {
            const nx = n % sw;
            if (Math.abs(nx - cx) <= 1) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const areaFrac = (bw * bh) / (sw * sh);
      const aspect = bw / Math.max(1, bh);
      if (areaFrac < 0.12 || areaFrac > 0.88 || aspect < 0.45 || aspect > 1.7) continue;

      const fillRatio = count / Math.max(1, bw * bh);
      const centerDistX = Math.abs((minX + maxX) / 2 / sw - 0.5);
      const centerDistY = Math.abs((minY + maxY) / 2 / sh - 0.45);
      const centrality = Math.max(0.1, 1.4 - (centerDistX + centerDistY));
      const frameBonus = sumBright > count * 0.1 ? 1.6 : 1.0;
      const edgePenalty = touchesAnyEdge ? 0.08 : 1.0;
      const score = count * fillRatio * fillRatio * centrality * frameBonus * edgePenalty;

      if (score > bestScore && fillRatio > 0.52) {
        bestScore = score;
        bestBox = { minX, maxX, minY, maxY };
      }
    }
  }

  if (!bestBox) return null;

  // Map back to source coordinates and trim 5.5% outer paper + dark rule border cleanly
  const rawX = Math.round((bestBox.minX / sw) * w);
  const rawY = Math.round((bestBox.minY / sh) * h);
  const rawW = Math.round(((bestBox.maxX - bestBox.minX + 1) / sw) * w);
  const rawH = Math.round(((bestBox.maxY - bestBox.minY + 1) / sh) * h);

  const trimX = Math.max(3, Math.round(rawW * 0.055));
  const trimTop = Math.max(3, Math.round(rawH * 0.055));
  const trimBot = Math.max(2, Math.round(rawH * 0.035));

  return {
    x: Math.min(w - 20, rawX + trimX),
    y: Math.min(h - 20, rawY + trimTop),
    w: Math.max(20, rawW - trimX * 2),
    h: Math.max(20, rawH - trimTop - trimBot),
  };
}

/**
 * Computes an accurate RGBA cutout alpha mask with:
 * - Multi-sample Redmean perceptual color matching
 * - Adaptive Edge-Stopped BFS flood-fill (prevents bleeding into light/plaid shirts)
 * - Optional outer printed border / margin strip trim
 * - Interior hole healing (restores enclosed shirt highlights/checks)
 * - Boundary color decontamination (removes background halo on hair) & feathering
 */
export function computeCutoutMask(img: ImageData, opts: CutoutOptions): Uint8Array {
  const { width: w, height: h, data } = img;
  const total = w * h;
  const alpha = new Uint8Array(total).fill(255);

  // Perceptual tolerance threshold scaled intuitively from 5..85 (default 18)
  const samples = opts.samples.length > 0 ? opts.samples : [{ id: 's0', x: 2, y: 2, r: data[0], g: data[1], b: data[2] }];
  const tolDist = 5 + opts.tolerance * 1.45;
  const softMargin = Math.max(2, opts.feather * 6);

  // Precompute luminance & 3x3 Sobel gradient magnitude for crisp edge barrier
  const lum = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }
  const grad = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      const gx =
        -lum[idx - w - 1] + lum[idx - w + 1] - 2 * lum[idx - 1] + 2 * lum[idx + 1] - lum[idx + w - 1] + lum[idx + w + 1];
      const gy =
        -lum[idx - w - 1] - 2 * lum[idx - w] - lum[idx - w + 1] + lum[idx + w - 1] + 2 * lum[idx + w] + lum[idx + w + 1];
      grad[idx] = Math.sqrt(gx * gx + gy * gy) * 0.25;
    }
  }

  const minSampleDist = (idx: number): { dist: number; sampleIdx: number } => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    let best = 1e9;
    let bestIdx = 0;
    for (let s = 0; s < samples.length; s++) {
      const smp = samples[s];
      const d = perceptualColorDist(r, g, b, smp.r, smp.g, smp.b);
      if (d < best) {
        best = d;
        bestIdx = s;
      }
    }
    return { dist: best, sampleIdx: bestIdx };
  };

  if (opts.mode === 'global') {
    for (let i = 0; i < total; i++) {
      const { dist } = minSampleDist(i);
      if (dist <= tolDist) {
        alpha[i] = 0;
      } else if (dist < tolDist + softMargin) {
        alpha[i] = Math.round(((dist - tolDist) / softMargin) * 255);
      }
    }
  } else {
    // 1. Optional thin outer printed-border trim along Top / Left / Right edges (never bottom center)
    const isOuterBorderCleared = new Uint8Array(total);
    if (opts.trimOuterBorder) {
      const stripX = Math.max(2, Math.round(w * 0.032));
      const stripY = Math.max(2, Math.round(h * 0.032));

      // Scan top/left/right margins for dark/white print frame lines or margin pixels near outer edge
      const q = new Int32Array(total);
      const seen = new Uint8Array(total);
      let qh = 0;
      let qt = 0;

      const seedOuter = (idx: number) => {
        if (idx < 0 || idx >= total || seen[idx]) return;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const maxCh = Math.max(r, g, b);
        const minCh = Math.min(r, g, b);
        const lowSat = maxCh - minCh < 38;
        // Thin dark print border (< 78 lum) OR outer white paper edge (> 210 lum)
        if (lowSat && (lum[idx] < 82 || lum[idx] > 212)) {
          seen[idx] = 1;
          q[qt++] = idx;
        }
      };

      const topMidP = Math.floor(w / 2) * 4;
      const botMidP = ((h - 1) * w + Math.floor(w / 2)) * 4;
      const bottomMatchesTopFrame =
        perceptualColorDist(data[topMidP], data[topMidP + 1], data[topMidP + 2], data[botMidP], data[botMidP + 1], data[botMidP + 2]) < 24 &&
        lum[(h - 1) * w + Math.floor(w / 2)] > 195;

      for (let x = 0; x < w; x++) {
        seedOuter(x);
        if (bottomMatchesTopFrame || x < w * 0.14 || x > w * 0.86) seedOuter((h - 1) * w + x);
      }
      for (let y = 0; y < h; y++) {
        seedOuter(y * w);
        seedOuter(y * w + w - 1);
      }

      while (qh < qt) {
        const cur = q[qh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        isOuterBorderCleared[cur] = 1;
        alpha[cur] = 0;

        // Only expand border-trim within outermost ~5% frame so hair/shoulders are untouched
        const inFrameZone =
          cx < stripX * 1.6 ||
          cx >= w - stripX * 1.6 ||
          cy < stripY * 1.6 ||
          (bottomMatchesTopFrame ? cy >= h - stripY * 2.2 : cy >= h - stripY * 1.6 && (cx < w * 0.16 || cx > w * 0.84));
        if (!inFrameZone) continue;

        const nbs = [cur - 1, cur + 1, cur - w, cur + w];
        for (const n of nbs) {
          if (n < 0 || n >= total || seen[n]) continue;
          const nx = n % w;
          if (Math.abs(nx - cx) > 1) continue;
          const p = n * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (sat < 42 && (lum[n] < 88 || lum[n] > 205)) {
            seen[n] = 1;
            q[qt++] = n;
          }
        }
      }
    }

    // 2. Adaptive Edge-Stopped BFS Flood-Fill
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    const seedOwner = new Int16Array(total).fill(-1);
    let head = 0;
    let tail = 0;

    // Step barrier & Sobel edge barrier inversely proportional to edgeProtect slider
    const maxStepDist = Math.max(7, 54 - opts.edgeProtect * 0.62);
    const maxGradBarrier = Math.max(12, 82 - opts.edgeProtect * 0.85);

    const trySeed = (idx: number, forcedSampleIdx?: number) => {
      if (idx < 0 || idx >= total || visited[idx]) return;
      const { dist, sampleIdx } = minSampleDist(idx);
      const effectiveLimit = forcedSampleIdx !== undefined ? tolDist + softMargin + 18 : tolDist * 0.85;
      if (dist <= effectiveLimit || isOuterBorderCleared[idx]) {
        visited[idx] = 1;
        seedOwner[idx] = forcedSampleIdx ?? sampleIdx;
        queue[tail++] = idx;
      }
    };

    // Seed explicit user click points
    for (let s = 0; s < samples.length; s++) {
      const sx = Math.max(0, Math.min(w - 1, samples[s].x));
      const sy = Math.max(0, Math.min(h - 1, samples[s].y));
      trySeed(sy * w + sx, s);
    }

    // Also seed top, left, and right outer edges (and pixels immediately inside outer trim border)
    // IMPORTANT: Do NOT seed bottom center where shirts/torso touch the bottom edge!
    for (let x = 0; x < w; x += 2) {
      trySeed(x);
      if (opts.trimOuterBorder) {
        const inset = Math.min(h - 1, Math.round(h * 0.045));
        trySeed(inset * w + x);
      }
    }
    for (let y = 0; y < Math.round(h * 0.92); y += 2) {
      trySeed(y * w);
      trySeed(y * w + w - 1);
      if (opts.trimOuterBorder) {
        const insetX = Math.min(w - 1, Math.round(w * 0.045));
        trySeed(y * w + insetX);
        trySeed(y * w + w - 1 - insetX);
      }
    }

    while (head < tail) {
      const idx = queue[head++];
      const ownerIdx = seedOwner[idx];
      const owner = samples[ownerIdx >= 0 ? ownerIdx : 0];
      const p = idx * 4;
      const cr = data[p];
      const cg = data[p + 1];
      const cb = data[p + 2];

      const distToOwner = perceptualColorDist(cr, cg, cb, owner.r, owner.g, owner.b);
      if (distToOwner <= tolDist) {
        alpha[idx] = 0;
      } else if (distToOwner <= tolDist + softMargin) {
        alpha[idx] = Math.min(alpha[idx], Math.round(((distToOwner - tolDist) / softMargin) * 255));
      } else {
        continue;
      }

      const cx = idx % w;
      const cy = (idx - cx) / w;

      const checkNeighbor = (nIdx: number) => {
        if (visited[nIdx]) return;
        const np = nIdx * 4;
        const nr = data[np];
        const ng = data[np + 1];
        const nb = data[np + 2];

        const dSample = perceptualColorDist(nr, ng, nb, owner.r, owner.g, owner.b);
        if (dSample > tolDist + softMargin) return;

        // Edge Barrier: block flood across sharp color/luminance jump or Sobel ridge unless practically identical to BG
        const localStep = perceptualColorDist(cr, cg, cb, nr, ng, nb);
        const strictNeutral =
          Math.max(owner.r, owner.g, owner.b) - Math.min(owner.r, owner.g, owner.b) < 24 ? 0.78 : 1.0;
        if (
          (localStep > maxStepDist * strictNeutral || grad[nIdx] > maxGradBarrier * strictNeutral) &&
          dSample > tolDist * 0.38
        ) {
          return;
        }

        visited[nIdx] = 1;
        seedOwner[nIdx] = ownerIdx;
        queue[tail++] = nIdx;
      };

      if (cx > 0) checkNeighbor(idx - 1);
      if (cx < w - 1) checkNeighbor(idx + 1);
      if (cy > 0) checkNeighbor(idx - w);
      if (cy < h - 1) checkNeighbor(idx + w);
    }

    // 3. Protect Interior Shirt / Highlight Holes (restore tiny enclosed transparent specks)
    if (opts.protectInteriorHoles) {
      const seenHole = new Uint8Array(total);
      const holeQ = new Int32Array(total);
      const maxHoleArea = Math.max(24, Math.round(total * 0.008)); // up to 0.8% enclosed pocket

      // Compute explicit seed components so user clicks intentionally inside loops aren't undone
      const explicitSeedSet = new Set(
        samples.map((s) => Math.max(0, Math.min(total - 1, s.y * w + s.x)))
      );

      for (let i = 0; i < total; i++) {
        if (alpha[i] > 20 || seenHole[i]) continue;
        let qh = 0;
        let qt = 0;
        seenHole[i] = 1;
        holeQ[qt++] = i;
        let touchesOuter = false;
        let hasExplicitSeed = false;

        while (qh < qt) {
          const cur = holeQ[qh++];
          if (explicitSeedSet.has(cur)) hasExplicitSeed = true;
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx === 0 || cx === w - 1 || cy === 0 || cy === h - 1) touchesOuter = true;

          if (cx > 0 && alpha[cur - 1] <= 20 && !seenHole[cur - 1]) {
            seenHole[cur - 1] = 1;
            holeQ[qt++] = cur - 1;
          }
          if (cx < w - 1 && alpha[cur + 1] <= 20 && !seenHole[cur + 1]) {
            seenHole[cur + 1] = 1;
            holeQ[qt++] = cur + 1;
          }
          if (cy > 0 && alpha[cur - w] <= 20 && !seenHole[cur - w]) {
            seenHole[cur - w] = 1;
            holeQ[qt++] = cur - w;
          }
          if (cy < h - 1 && alpha[cur + w] <= 20 && !seenHole[cur + w]) {
            seenHole[cur + w] = 1;
            holeQ[qt++] = cur + w;
          }
        }

        if (!touchesOuter && !hasExplicitSeed && qt <= maxHoleArea) {
          for (let k = 0; k < qt; k++) {
            alpha[holeQ[k]] = 255;
          }
        }
      }
    }

    // 3a. Clear small enclosed background pockets trapped inside letter loops (e.g. 'A', 'O', 'D') or arm loops
    {
      const seenBgPocket = new Uint8Array(total);
      const bgQ = new Int32Array(total);
      const maxBgPocket = Math.max(12, Math.round(total * 0.008));
      const tightTol = Math.max(6, tolDist * 0.65);

      for (let i = 0; i < total; i++) {
        if (alpha[i] <= 20 || seenBgPocket[i]) continue;
        if (minSampleDist(i).dist > tightTol) continue;

        let qh = 0;
        let qt = 0;
        let aborted = false;
        seenBgPocket[i] = 1;
        bgQ[qt++] = i;

        while (qh < qt) {
          const cur = bgQ[qh++];
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx === 0 || cx === w - 1 || cy === 0 || cy === h - 1) aborted = true;

          const pushIfBg = (n: number) => {
            if (seenBgPocket[n] || alpha[n] <= 20) return;
            if (minSampleDist(n).dist <= tightTol + 4) {
              seenBgPocket[n] = 1;
              bgQ[qt++] = n;
              if (qt > maxBgPocket) aborted = true;
            }
          };

          if (cx > 0) pushIfBg(cur - 1);
          if (cx < w - 1) pushIfBg(cur + 1);
          if (cy > 0) pushIfBg(cur - w);
          if (cy < h - 1) pushIfBg(cur + w);
        }

        if (!aborted && qt <= maxBgPocket) {
          for (let k = 0; k < qt; k++) {
            alpha[bgQ[k]] = 0;
          }
        }
      }
    }

    // 3b. Prune detached perimeter border frames & tiny floating background islands
    if (opts.trimOuterBorder) {
      const seenFg = new Uint8Array(total);
      const fgQ = new Int32Array(total);
      const comps: { pixels: Int32Array; minX: number; maxX: number; minY: number }[] = [];
      let totalOpaque = 0;

      for (let i = 0; i < total; i++) {
        if (alpha[i] <= 20 || seenFg[i]) continue;
        let qh = 0;
        let qt = 0;
        seenFg[i] = 1;
        fgQ[qt++] = i;
        let minX = w;
        let maxX = 0;
        let minY = h;

        while (qh < qt) {
          const cur = fgQ[qh++];
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;

          if (cx > 0 && alpha[cur - 1] > 20 && !seenFg[cur - 1]) {
            seenFg[cur - 1] = 1;
            fgQ[qt++] = cur - 1;
          }
          if (cx < w - 1 && alpha[cur + 1] > 20 && !seenFg[cur + 1]) {
            seenFg[cur + 1] = 1;
            fgQ[qt++] = cur + 1;
          }
          if (cy > 0 && alpha[cur - w] > 20 && !seenFg[cur - w]) {
            seenFg[cur - w] = 1;
            fgQ[qt++] = cur - w;
          }
          if (cy < h - 1 && alpha[cur + w] > 20 && !seenFg[cur + w]) {
            seenFg[cur + w] = 1;
            fgQ[qt++] = cur + w;
          }
        }
        totalOpaque += qt;
        comps.push({ pixels: fgQ.slice(0, qt), minX, maxX, minY });
      }

      if (comps.length > 1) {
        let largestLen = 0;
        for (const c of comps) {
          if (c.pixels.length > largestLen) largestLen = c.pixels.length;
        }
        for (const c of comps) {
          // Only prune tiny compression noise specks (< 18 px) or detached thin outer perimeter strips;
          // never delete interior text letters, signatures, logos, or multi-part subject details!
          const isTinyNoiseDot = c.pixels.length < 18;
          const isOuterEdgeStrip =
            c.pixels.length < largestLen * 0.14 &&
            (c.maxX < w * 0.08 || c.minX > w * 0.92 || c.minY < h * 0.06);
          if (isTinyNoiseDot || isOuterEdgeStrip) {
            for (let k = 0; k < c.pixels.length; k++) {
              alpha[c.pixels[k]] = 0;
            }
          }
        }
      }

      // 3c. Clean thin border-whisker strips (1-5px tilted print border lines near top/left/right margins)
      const maxWhiskerW = Math.max(5, Math.round(w * 0.032));
      const marginL = Math.round(w * 0.09);
      const marginR = Math.round(w * 0.91);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let x = 0;
        while (x < w) {
          if (alpha[row + x] <= 20) {
            x++;
            continue;
          }
          const runStart = x;
          while (x < w && alpha[row + x] > 20) x++;
          const runLen = x - runStart;
          if (runLen <= maxWhiskerW && (x <= marginL || runStart >= marginR)) {
            for (let k = runStart; k < x; k++) alpha[row + k] = 0;
          }
        }
      }
      const maxWhiskerH = Math.max(5, Math.round(h * 0.032));
      const marginTop = Math.round(h * 0.1);
      for (let x = 0; x < w; x++) {
        let y = 0;
        while (y < marginTop) {
          if (alpha[y * w + x] <= 20) {
            y++;
            continue;
          }
          const runStart = y;
          while (y < h && alpha[y * w + x] > 20) y++;
          if (y - runStart <= maxWhiskerH && runStart < marginTop) {
            for (let k = runStart; k < y; k++) alpha[k * w + x] = 0;
          }
        }
      }
    }
  }

  // 4. Smooth Feathering & Subtle Despeckle on semi-transparent boundary pixels
  if (opts.feather > 0) {
    const blurRadius = Math.min(3, Math.max(1, Math.round(opts.feather / 3)));
    const softened = new Uint8Array(alpha);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const a0 = alpha[idx];
        // Only smooth near alpha boundary transitions to preserve interior sharpness
        const hasMixedNeighbor =
          alpha[idx - 1] !== a0 ||
          alpha[idx + 1] !== a0 ||
          alpha[idx - w] !== a0 ||
          alpha[idx + w] !== a0;
        if (!hasMixedNeighbor) continue;

        let sum = 0;
        let cnt = 0;
        for (let dy = -blurRadius; dy <= blurRadius; dy++) {
          const yy = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -blurRadius; dx <= blurRadius; dx++) {
            const xx = Math.max(0, Math.min(w - 1, x + dx));
            sum += alpha[yy * w + xx];
            cnt++;
          }
        }
        softened[idx] = Math.round(sum / cnt);
      }
    }
    alpha.set(softened);
  }

  return alpha;
}

/**
 * Renders the working ImageData + alpha mask onto the result ImageData, applying
 * optional Halo De-Fringe color decontamination along translucent hair/collar edges.
 */
export function renderCutoutImageData(
  src: ImageData,
  alpha: Uint8Array,
  solidBg: [number, number, number] | null,
  samples: BgSample[],
  defringe: boolean
): ImageData {
  const { width: w, height: h, data } = src;
  const out = new ImageData(w, h);
  const bgRef = samples[0] || { r: 245, g: 245, b: 245 };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const a = alpha[i];

      let r = data[p];
      let g = data[p + 1];
      let b = data[p + 2];

      // Subtle color decontamination on partially translucent border pixels (removes white/blue/grey halos)
      if (defringe && a > 0 && a < 245 && samples.length > 0) {
        const distBg = perceptualColorDist(r, g, b, bgRef.r, bgRef.g, bgRef.b);
        if (distBg < 85 && x > 1 && x < w - 2 && y > 1 && y < h - 2) {
          // Sample strongest solid neighbor nearby
          let bestAlpha = a;
          let sr = r;
          let sg = g;
          let sb = b;
          const dirs = [-2, 2, -w * 2, w * 2];
          for (const d of dirs) {
            const ni = i + d;
            if (ni >= 0 && ni < w * h && alpha[ni] > bestAlpha) {
              bestAlpha = alpha[ni];
              sr = data[ni * 4];
              sg = data[ni * 4 + 1];
              sb = data[ni * 4 + 2];
            }
          }
          if (bestAlpha >= 240) {
            const blend = 0.65;
            r = Math.round(r * (1 - blend) + sr * blend);
            g = Math.round(g * (1 - blend) + sg * blend);
            b = Math.round(b * (1 - blend) + sb * blend);
          }
        }
      }

      if (!solidBg) {
        out.data[p] = r;
        out.data[p + 1] = g;
        out.data[p + 2] = b;
        out.data[p + 3] = a;
      } else {
        const t = a / 255;
        out.data[p] = Math.round(r * t + solidBg[0] * (1 - t));
        out.data[p + 1] = Math.round(g * t + solidBg[1] * (1 - t));
        out.data[p + 2] = Math.round(b * t + solidBg[2] * (1 - t));
        out.data[p + 3] = 255;
      }
    }
  }

  return out;
}
