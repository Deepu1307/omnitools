import { encodeAnimatedGif, type GifFrameInput } from './gifEncoder';

export interface DecodedGifFrame {
  canvas: HTMLCanvasElement;
  delayMs: number;
}

export interface DecodedGifResult {
  width: number;
  height: number;
  frames: DecodedGifFrame[];
}

export async function decodeGifFrames(blob: Blob): Promise<DecodedGifResult> {
  const AnyWin = window as unknown as {
    ImageDecoder?: new (init: { data: BufferSource; type: string }) => {
      tracks: { ready: Promise<void>; selectedTrack?: { frameCount: number } };
      decode: (opts: { frameIndex: number }) => Promise<{
        image: {
          displayWidth: number;
          displayHeight: number;
          duration?: number; // microseconds
          close: () => void;
        };
      }>;
      close: () => void;
    };
  };

  if (typeof AnyWin.ImageDecoder === 'function') {
    try {
      const buf = await blob.arrayBuffer();
      const decoder = new AnyWin.ImageDecoder({ data: buf, type: 'image/gif' });
      await decoder.tracks.ready;
      const count = Math.max(1, decoder.tracks.selectedTrack?.frameCount || 1);
      const frames: DecodedGifFrame[] = [];
      let width = 128;
      let height = 128;

      for (let i = 0; i < count; i++) {
        const res = await decoder.decode({ frameIndex: i });
        const imgFrame = res.image;
        width = imgFrame.displayWidth;
        height = imgFrame.displayHeight;
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(imgFrame as unknown as CanvasImageSource, 0, 0, width, height);
        const delayMs = imgFrame.duration ? Math.max(20, Math.round(imgFrame.duration / 1000)) : 100;
        imgFrame.close();
        frames.push({ canvas: c, delayMs });
      }
      decoder.close();
      if (frames.length > 0) return { width, height, frames };
    } catch (_) {
      // Fallback below if browser fails ImageDecoder
    }
  }

  // Fallback: single-frame decode via Image element
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode GIF image.'));
      el.src = url;
    });
    const w = img.naturalWidth || img.width || 128;
    const h = img.naturalHeight || img.height || 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.drawImage(img, 0, 0, w, h);
    return { width: w, height: h, frames: [{ canvas: c, delayMs: 100 }] };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function createSampleAnimatedGifBlob(): Blob {
  const w = 240;
  const h = 240;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const frames: GifFrameInput[] = [];
  const colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#6366f1'];

  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = colors[i];
    const r = 46 + Math.sin((i / 6) * Math.PI * 2) * 18;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 12, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LocalKit #${i + 1}`, w / 2, h - 24);
    frames.push({
      rgba: ctx.getImageData(0, 0, w, h).data,
      delayMs: 160,
    });
  }
  return encodeAnimatedGif(w, h, frames);
}
