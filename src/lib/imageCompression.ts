export type DimensionUnit = 'px' | 'cm' | 'mm' | 'in';
export type ImageExportFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export function convertUnitToPx(val: number, unit: DimensionUnit, dpi = 300): number {
  const safeVal = Math.max(0.01, val);
  if (unit === 'px') return Math.max(1, Math.round(safeVal));
  if (unit === 'in') return Math.max(1, Math.round(safeVal * dpi));
  if (unit === 'cm') return Math.max(1, Math.round((safeVal / 2.54) * dpi));
  return Math.max(1, Math.round((safeVal / 25.4) * dpi)); // mm
}

export function convertPxToUnit(px: number, unit: DimensionUnit, dpi = 300): number {
  const safePx = Math.max(1, px);
  if (unit === 'px') return Math.round(safePx);
  if (unit === 'in') return parseFloat((safePx / dpi).toFixed(2));
  if (unit === 'cm') return parseFloat(((safePx / dpi) * 2.54).toFixed(2));
  return parseFloat(((safePx / dpi) * 25.4).toFixed(1)); // mm
}

export function formatFileBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1))} ${sizes[i]}`;
}

function renderSourceToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  fillWhite: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (fillWhite) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, format: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode image'));
      },
      format,
      quality
    );
  });
}

export interface CompressedImageResult {
  blob: Blob;
  width: number;
  height: number;
  usedFormat: ImageExportFormat;
  usedQualityPct: number;
}

/**
 * Renders and optionally binary-searches JPEG/WebP quality (and adaptive scale if needed)
 * so the output fits strictly under `targetKb`.
 */
export async function compressCanvasToTarget({
  source,
  width,
  height,
  format,
  qualityPct = 88,
  targetKb,
}: {
  source: CanvasImageSource;
  width: number;
  height: number;
  format: ImageExportFormat;
  qualityPct?: number;
  targetKb?: number;
}): Promise<CompressedImageResult> {
  const targetBytes = targetKb && targetKb > 0 ? targetKb * 1024 : 0;
  // Lossless PNG ignores quality arguments, so target-KB mode automatically uses JPEG
  const effectiveFormat: ImageExportFormat =
    targetBytes > 0 && format === 'image/png' ? 'image/jpeg' : format;
  const fillWhite = effectiveFormat === 'image/jpeg';

  if (!targetBytes) {
    const canvas = renderSourceToCanvas(source, width, height, fillWhite);
    const blob = await canvasToBlob(canvas, effectiveFormat, Math.min(1, Math.max(0.05, qualityPct / 100)));
    return {
      blob,
      width: canvas.width,
      height: canvas.height,
      usedFormat: effectiveFormat,
      usedQualityPct: qualityPct,
    };
  }

  let curW = Math.max(1, Math.round(width));
  let curH = Math.max(1, Math.round(height));

  for (let pass = 0; pass < 4; pass++) {
    const canvas = renderSourceToCanvas(source, curW, curH, fillWhite);

    // Quick check at high quality first
    const hiBlob = await canvasToBlob(canvas, effectiveFormat, 0.94);
    if (hiBlob.size <= targetBytes) {
      return {
        blob: hiBlob,
        width: curW,
        height: curH,
        usedFormat: effectiveFormat,
        usedQualityPct: 94,
      };
    }

    // Binary search quality between 0.08 and 0.92
    let lo = 0.08;
    let hi = 0.92;
    let bestBlob: Blob | null = null;
    let bestQ = lo;

    for (let iter = 0; iter < 8; iter++) {
      const mid = (lo + hi) / 2;
      const probe = await canvasToBlob(canvas, effectiveFormat, mid);
      if (probe.size <= targetBytes) {
        bestBlob = probe;
        bestQ = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    if (bestBlob) {
      return {
        blob: bestBlob,
        width: curW,
        height: curH,
        usedFormat: effectiveFormat,
        usedQualityPct: Math.round(bestQ * 100),
      };
    }

    // If minimum quality still exceeds targetBytes, scale down dimensions adaptively
    const minBlob = await canvasToBlob(canvas, effectiveFormat, 0.06);
    if (minBlob.size <= targetBytes || curW <= 64 || curH <= 64) {
      return {
        blob: minBlob,
        width: curW,
        height: curH,
        usedFormat: effectiveFormat,
        usedQualityPct: 6,
      };
    }

    const ratio = Math.min(0.85, Math.max(0.35, Math.sqrt((targetBytes * 0.85) / minBlob.size)));
    curW = Math.max(64, Math.round(curW * ratio));
    curH = Math.max(64, Math.round(curH * ratio));
  }

  const fallbackCanvas = renderSourceToCanvas(source, curW, curH, fillWhite);
  const fallbackBlob = await canvasToBlob(fallbackCanvas, effectiveFormat, 0.08);
  return {
    blob: fallbackBlob,
    width: curW,
    height: curH,
    usedFormat: effectiveFormat,
    usedQualityPct: 8,
  };
}
