export type TargetOutputFormat = 'jpeg' | 'png' | 'webp';

export interface IncreaseImageOptions {
  targetBytes: number;
  format: TargetOutputFormat;
  allowUpscale: boolean;
}

export interface IncreaseImageResult {
  blob: Blob;
  width: number;
  height: number;
  mimeType: string;
  extension: string;
  alreadyExceeded: boolean;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to decode image "${file.name}".`));
    };
    img.src = url;
  });
}

function canvasToBytes(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode image on canvas.'));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      mimeType,
      quality
    );
  });
}

/**
 * Inserts standards-compliant JPEG COM (0xFFFE) segments before the first SOS (0xFFDA)
 * or EOI (0xFFD9) marker so every JPEG viewer and strict portal accepts the exact size.
 */
function padJpegBytes(jpegBytes: Uint8Array, extraBytesNeeded: number): Uint8Array {
  if (extraBytesNeeded <= 0) return jpegBytes;
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return jpegBytes;
  }

  // Locate SOS (0xFFDA) or EOI (0xFFD9) after APP/DQT/SOF markers
  let insertOffset = 2;
  while (insertOffset + 1 < jpegBytes.length) {
    if (jpegBytes[insertOffset] !== 0xff) break;
    const marker = jpegBytes[insertOffset + 1];
    // Standalone markers (RSTn, TEM, SOI, EOI)
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      insertOffset += 2;
      continue;
    }
    if (insertOffset + 3 >= jpegBytes.length) break;
    const segLen = (jpegBytes[insertOffset + 2] << 8) | jpegBytes[insertOffset + 3];
    insertOffset += 2 + segLen;
  }

  // Each COM segment has 4-byte overhead (FF FE lenHi lenLo) + up to 65533 payload bytes
  const segments: Uint8Array[] = [];
  let remaining = extraBytesNeeded;
  while (remaining > 0) {
    // Ensure a segment can hold its 4-byte header safely
    const chunkTotal = Math.min(remaining, 65537);
    const payloadLen = Math.max(1, chunkTotal - 4);
    const seg = new Uint8Array(4 + payloadLen);
    const markerLenField = payloadLen + 2;
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (markerLenField >> 8) & 0xff;
    seg[3] = markerLenField & 0xff;
    seg.fill(0x20, 4); // harmless ASCII space bytes
    segments.push(seg);
    remaining -= seg.length;
  }

  const totalExtra = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Uint8Array(jpegBytes.length + totalExtra);
  out.set(jpegBytes.subarray(0, insertOffset), 0);
  let cursor = insertOffset;
  for (const seg of segments) {
    out.set(seg, cursor);
    cursor += seg.length;
  }
  out.set(jpegBytes.subarray(insertOffset), cursor);
  return out;
}

/**
 * Inserts a valid PNG tEXt chunk right before IEND with proper 32-bit CRC.
 */
function padPngBytes(pngBytes: Uint8Array, extraBytesNeeded: number): Uint8Array {
  if (extraBytesNeeded <= 0) return pngBytes;
  // Minimum 12-byte IEND + 8-byte PNG signature
  if (pngBytes.length < 20) return pngBytes;

  // IEND chunk sits cleanly in the last 12 bytes
  const iendStart = pngBytes.length - 12;
  const keyword = new TextEncoder().encode('Comment\0'); // 8 bytes
  const chunkOverhead = 12 + keyword.length; // 4 len + 4 type + keyword + 4 crc
  const textPayloadLen = Math.max(1, extraBytesNeeded - chunkOverhead);

  const chunkData = new Uint8Array(keyword.length + textPayloadLen);
  chunkData.set(keyword, 0);
  chunkData.fill(0x20, keyword.length);

  const typeAndData = new Uint8Array(4 + chunkData.length);
  typeAndData.set([0x74, 0x45, 0x58, 0x74], 0); // "tEXt"
  typeAndData.set(chunkData, 4);

  const crc = crc32(typeAndData);
  const chunk = new Uint8Array(12 + chunkData.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, chunkData.length, false);
  chunk.set(typeAndData, 4);
  view.setUint32(8 + chunkData.length, crc, false);

  const out = new Uint8Array(pngBytes.length + chunk.length);
  out.set(pngBytes.subarray(0, iendStart), 0);
  out.set(chunk, iendStart);
  out.set(pngBytes.subarray(iendStart), iendStart + chunk.length);
  return out;
}

/**
 * Appends a valid RIFF metadata ("XMP ") padding chunk to WebP and updates RIFF header size.
 */
function padWebpBytes(webpBytes: Uint8Array, extraBytesNeeded: number): Uint8Array {
  if (extraBytesNeeded <= 0) return webpBytes;
  if (webpBytes.length < 12) return webpBytes;

  const prefix = new TextEncoder().encode('<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/">');
  const suffix = new TextEncoder().encode('</x:xmpmeta><?xpacket end="w"?>');
  const minPayload = prefix.length + suffix.length;
  let dataLen = Math.max(minPayload, extraBytesNeeded - 8);
  if (dataLen % 2 === 1) dataLen += 1; // RIFF chunks must be even-aligned

  const chunk = new Uint8Array(8 + dataLen);
  const view = new DataView(chunk.buffer);
  chunk.set([0x58, 0x4d, 0x50, 0x20], 0); // "XMP "
  view.setUint32(4, dataLen, true);
  chunk.set(prefix, 8);
  const spaceLen = dataLen - prefix.length - suffix.length;
  if (spaceLen > 0) {
    chunk.fill(0x20, 8 + prefix.length, 8 + prefix.length + spaceLen);
  }
  chunk.set(suffix, 8 + dataLen - suffix.length);

  const out = new Uint8Array(webpBytes.length + chunk.length);
  out.set(webpBytes, 0);
  out.set(chunk, webpBytes.length);
  const outView = new DataView(out.buffer);
  outView.setUint32(4, out.length - 8, true);
  return out;
}

export async function increaseImageToTargetSize(
  file: File,
  options: IncreaseImageOptions
): Promise<IncreaseImageResult> {
  const img = await loadImageElement(file);
  const mimeMap: Record<TargetOutputFormat, string> = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  const extMap: Record<TargetOutputFormat, string> = {
    jpeg: 'jpg',
    png: 'png',
    webp: 'webp',
  };

  const mimeType = mimeMap[options.format];
  const extension = extMap[options.format];

  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;

  const renderAtScale = async (scale: number, quality: number) => {
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (options.format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const bytes = await canvasToBytes(canvas, mimeType, quality);
    return { bytes, w, h };
  };

  // Start at natural dimensions with maximum quality
  let best = await renderAtScale(1, 1.0);
  targetW = best.w;
  targetH = best.h;

  // Optionally boost resolution naturally before metadata padding
  if (options.allowUpscale && best.bytes.length < options.targetBytes) {
    const scales = [1.5, 2.0, 2.5];
    for (const s of scales) {
      if (best.w * s > 4800 || best.h * s > 4800) break;
      const attempt = await renderAtScale(s, 0.98);
      best = attempt;
      targetW = attempt.w;
      targetH = attempt.h;
      if (attempt.bytes.length >= options.targetBytes) break;
    }
  }

  const alreadyExceeded = best.bytes.length >= options.targetBytes;
  let finalBytes = best.bytes;

  if (!alreadyExceeded) {
    const delta = options.targetBytes - best.bytes.length;
    if (options.format === 'jpeg') {
      finalBytes = padJpegBytes(best.bytes, delta);
    } else if (options.format === 'png') {
      finalBytes = padPngBytes(best.bytes, delta);
    } else {
      finalBytes = padWebpBytes(best.bytes, delta);
    }
  }

  const outBuf = new ArrayBuffer(finalBytes.length);
  new Uint8Array(outBuf).set(finalBytes);
  return {
    blob: new Blob([outBuf], { type: mimeType }),
    width: targetW,
    height: targetH,
    mimeType,
    extension,
    alreadyExceeded,
  };
}
