export type EraserMode = 'photo' | 'document';

/**
 * Pure client-side inward onion-peel inpainting + perimeter texture matching.
 * Operates directly on pixel buffers (ImageData) with zero server uploads.
 */
export function applyMagicErase(
  source: ImageData,
  maskBits: Uint8Array,
  mode: EraserMode
): ImageData {
  const { width: w, height: h, data } = source;
  const out = new Uint8ClampedArray(data);
  const total = w * h;

  // Binary state: 1 = still needs filling, 0 = known / filled
  const unknown = new Uint8Array(total);
  let unknownCount = 0;
  for (let i = 0; i < total; i++) {
    if (maskBits[i] > 0) {
      unknown[i] = 1;
      unknownCount++;
    }
  }
  if (unknownCount === 0) {
    return createImageData(out, w, h);
  }

  if (mode === 'document') {
    return fillDocumentPaper(out, unknown, w, h);
  }

  // Track original mask for subtle grain restoration pass
  const origMask = new Uint8Array(unknown);

  // Collect crisp border grain residuals right outside mask for texture blending
  const grainSamples: Array<[number, number, number]> = [];
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const idx = y * w + x;
      if (unknown[idx] === 1) continue;
      // Check if adjacent to mask (within 2px ring)
      const nearMask =
        unknown[idx - 1] ||
        unknown[idx + 1] ||
        unknown[idx - w] ||
        unknown[idx + w] ||
        unknown[idx - 2] ||
        unknown[idx + 2];
      if (!nearMask) continue;

      const p = idx * 4;
      const pL = (idx - 1) * 4;
      const pR = (idx + 1) * 4;
      const pT = (idx - w) * 4;
      const pB = (idx + w) * 4;
      const avgR = (data[pL] + data[pR] + data[pT] + data[pB]) * 0.25;
      const avgG = (data[pL + 1] + data[pR + 1] + data[pT + 1] + data[pB + 1]) * 0.25;
      const avgB = (data[pL + 2] + data[pR + 2] + data[pT + 2] + data[pB + 2]) * 0.25;
      grainSamples.push([data[p] - avgR, data[p + 1] - avgG, data[p + 2] - avgB]);
    }
  }

  // Onion-peel queue: process mask from outer boundary inward layer by layer
  let frontier: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (unknown[idx] === 1 && hasKnownNeighbor(unknown, x, y, w, h)) {
        frontier.push(idx);
      }
    }
  }

  const maxPasses = Math.max(w, h) + 10;
  let pass = 0;
  while (frontier.length > 0 && pass < maxPasses) {
    pass++;
    const nextLayerSet = new Set<number>();

    // Compute values for current boundary layer from already-known pixels
    const computed = new Array<[number, number, number, number]>(frontier.length);
    for (let k = 0; k < frontier.length; k++) {
      const idx = frontier[k];
      const x = idx % w;
      const y = (idx - x) / w;
      computed[k] = sampleNeighborhood(out, unknown, x, y, w, h, 2);
    }

    // Commit current layer to output and enqueue newly exposed inner neighbors
    for (let k = 0; k < frontier.length; k++) {
      const idx = frontier[k];
      const [r, g, b, a] = computed[k];
      const p = idx * 4;
      out[p] = r;
      out[p + 1] = g;
      out[p + 2] = b;
      out[p + 3] = a;
      unknown[idx] = 0;

      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0 && unknown[idx - 1] === 1) nextLayerSet.add(idx - 1);
      if (x < w - 1 && unknown[idx + 1] === 1) nextLayerSet.add(idx + 1);
      if (y > 0 && unknown[idx - w] === 1) nextLayerSet.add(idx - w);
      if (y < h - 1 && unknown[idx + w] === 1) nextLayerSet.add(idx + w);
    }

    frontier = Array.from(nextLayerSet);
  }

  // Gentle 2-pass interior smoothing + edge feather + subtle grain match
  const smoothed = new Uint8ClampedArray(out);
  for (let smoothPass = 0; smoothPass < 2; smoothPass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (origMask[idx] === 0) continue;
        const p = idx * 4;
        const pL = (idx - 1) * 4;
        const pR = (idx + 1) * 4;
        const pT = (idx - w) * 4;
        const pB = (idx + w) * 4;
        smoothed[p] = (out[p] * 2 + out[pL] + out[pR] + out[pT] + out[pB]) / 6;
        smoothed[p + 1] = (out[p + 1] * 2 + out[pL + 1] + out[pR + 1] + out[pT + 1] + out[pB + 1]) / 6;
        smoothed[p + 2] = (out[p + 2] * 2 + out[pL + 2] + out[pR + 2] + out[pT + 2] + out[pB + 2]) / 6;
      }
    }
    out.set(smoothed);
  }

  if (grainSamples.length > 8) {
    for (let i = 0; i < total; i++) {
      if (origMask[i] === 0) continue;
      const gSample = grainSamples[(i * 2654435761) % grainSamples.length];
      const p = i * 4;
      out[p] = clampByte(out[p] + gSample[0] * 0.55);
      out[p + 1] = clampByte(out[p + 1] + gSample[1] * 0.55);
      out[p + 2] = clampByte(out[p + 2] + gSample[2] * 0.55);
    }
  }

  return createImageData(out, w, h);
}

/**
 * Document & signature paper clean: fills masked ink/stamp marks using the cleanest
 * surrounding bright background pixels so documents stay crisp without dark halos.
 */
function fillDocumentPaper(
  out: Uint8ClampedArray,
  unknown: Uint8Array,
  w: number,
  h: number
): ImageData {
  const src = new Uint8ClampedArray(out);
  const radius = 10;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (unknown[idx] === 0) continue;

      const candidates: Array<{ lum: number; r: number; g: number; b: number }> = [];
      const yMin = Math.max(0, y - radius);
      const yMax = Math.min(h - 1, y + radius);
      const xMin = Math.max(0, x - radius);
      const xMax = Math.min(w - 1, x + radius);

      for (let ny = yMin; ny <= yMax; ny += 2) {
        for (let nx = xMin; nx <= xMax; nx += 2) {
          const nIdx = ny * w + nx;
          if (unknown[nIdx] === 1) continue;
          const p = nIdx * 4;
          const r = src[p];
          const g = src[p + 1];
          const b = src[p + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          candidates.push({ lum, r, g, b });
        }
      }

      const p = idx * 4;
      if (candidates.length === 0) {
        out[p] = 250;
        out[p + 1] = 250;
        out[p + 2] = 250;
        out[p + 3] = 255;
        continue;
      }

      // Take brightest top 30% of surrounding paper background pixels to avoid edge ink bleed
      candidates.sort((a, b) => b.lum - a.lum);
      const topCount = Math.max(1, Math.ceil(candidates.length * 0.3));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let k = 0; k < topCount; k++) {
        sr += candidates[k].r;
        sg += candidates[k].g;
        sb += candidates[k].b;
      }
      const jitter = (((idx * 1103515245) & 7) - 3) * 0.7;
      out[p] = clampByte(sr / topCount + jitter);
      out[p + 1] = clampByte(sg / topCount + jitter);
      out[p + 2] = clampByte(sb / topCount + jitter);
      out[p + 3] = 255;
    }
  }

  return createImageData(out, w, h);
}

function createImageData(buf: Uint8ClampedArray, w: number, h: number): ImageData {
  const img = new ImageData(w, h);
  img.data.set(buf);
  return img;
}

function hasKnownNeighbor(unknown: Uint8Array, x: number, y: number, w: number, h: number): boolean {
  const idx = y * w + x;
  if (x > 0 && unknown[idx - 1] === 0) return true;
  if (x < w - 1 && unknown[idx + 1] === 0) return true;
  if (y > 0 && unknown[idx - w] === 0) return true;
  if (y < h - 1 && unknown[idx + w] === 0) return true;
  return false;
}

function sampleNeighborhood(
  out: Uint8ClampedArray,
  unknown: Uint8Array,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): [number, number, number, number] {
  let wr = 0;
  let wg = 0;
  let wb = 0;
  let wa = 0;
  let wSum = 0;

  const yMin = Math.max(0, y - radius);
  const yMax = Math.min(h - 1, y + radius);
  const xMin = Math.max(0, x - radius);
  const xMax = Math.min(w - 1, x + radius);

  for (let ny = yMin; ny <= yMax; ny++) {
    for (let nx = xMin; nx <= xMax; nx++) {
      const nIdx = ny * w + nx;
      if (unknown[nIdx] === 1) continue;
      const dx = nx - x;
      const dy = ny - y;
      const distSq = dx * dx + dy * dy;
      if (distSq === 0) continue;
      const weight = 1 / distSq;
      const p = nIdx * 4;
      wr += out[p] * weight;
      wg += out[p + 1] * weight;
      wb += out[p + 2] * weight;
      wa += out[p + 3] * weight;
      wSum += weight;
    }
  }

  if (wSum === 0) return [245, 245, 245, 255];
  return [
    clampByte(wr / wSum),
    clampByte(wg / wSum),
    clampByte(wb / wSum),
    clampByte(wa / wSum),
  ];
}

function clampByte(val: number): number {
  return val < 0 ? 0 : val > 255 ? 255 : Math.round(val);
}

/** Generate a realistic sample PNG data URL so visitors can test erasing instantly. */
export function buildSampleTestImage(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d')!;

  // Sky + Mountain sunset backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(0.55, '#3b82f6');
  sky.addColorStop(1, '#bae6fd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 960, 420);

  // Subtle sun glow
  const sun = ctx.createRadialGradient(720, 140, 10, 720, 140, 160);
  sun.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(540, 0, 380, 320);

  // Meadow foreground
  const grass = ctx.createLinearGradient(0, 410, 0, 600);
  grass.addColorStop(0, '#15803d');
  grass.addColorStop(1, '#14532d');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 410, 960, 190);

  // Subtle paper note card (to test signature/stamp removal too!)
  ctx.fillStyle = '#fafaf9';
  ctx.beginPath();
  ctx.roundRect(60, 360, 330, 180, 14);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('SAMPLE DOCUMENT NOTE', 86, 398);
  ctx.fillStyle = '#64748b';
  ctx.font = '13px sans-serif';
  ctx.fillText('Use Document / Signature mode below:', 86, 424);

  // Mock handwritten blue signature to erase
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(95, 490);
  ctx.bezierCurveTo(130, 440, 155, 520, 195, 465);
  ctx.bezierCurveTo(225, 430, 245, 515, 295, 470);
  ctx.lineTo(345, 476);
  ctx.stroke();

  // Bottom-right Gemini-style corner sparkle badge + date stamp to test corner preset
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('✦ AI Sparkle', 810, 566);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('2026-12-11', 790, 52);

  return canvas.toDataURL('image/png');
}
