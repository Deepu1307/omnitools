/**
 * Lightweight zero-dependency GIF89a LZW encoder using a quantized 256-color RGB332 palette.
 */
function buildRgb332Palette(): Uint8Array {
  const pal = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const r = (i >> 5) & 0x07;
    const g = (i >> 2) & 0x07;
    const b = i & 0x03;
    pal[i * 3] = Math.round((r / 7) * 255);
    pal[i * 3 + 1] = Math.round((g / 7) * 255);
    pal[i * 3 + 2] = Math.round((b / 3) * 255);
  }
  return pal;
}

function quantizeRgbaToIndices(rgba: Uint8ClampedArray, pixelCount: number): Uint8Array {
  const indices = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const off = i * 4;
    const r = rgba[off] >> 5;
    const g = rgba[off + 1] >> 5;
    const b = rgba[off + 2] >> 6;
    indices[i] = (r << 5) | (g << 2) | b;
  }
  return indices;
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const outBytes: number[] = [];

  let curByte = 0;
  let curBits = 0;
  const writeBits = (code: number, bitLen: number) => {
    curByte |= code << curBits;
    curBits += bitLen;
    while (curBits >= 8) {
      outBytes.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<string, number>();

  const resetDict = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeBits(clearCode, codeSize);
  if (indices.length === 0) {
    writeBits(eoiCode, codeSize);
    if (curBits > 0) outBytes.push(curByte & 0xff);
    return new Uint8Array(outBytes);
  }

  let prefix = String(indices[0]);
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const combo = `${prefix},${k}`;
    if (dict.has(combo)) {
      prefix = combo;
    } else {
      const prefixCode = prefix.includes(',') ? dict.get(prefix)! : Number(prefix);
      writeBits(prefixCode, codeSize);

      if (nextCode < 4096) {
        dict.set(combo, nextCode++);
        if (nextCode > 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = String(k);
    }
  }

  const lastCode = prefix.includes(',') ? dict.get(prefix)! : Number(prefix);
  writeBits(lastCode, codeSize);
  writeBits(eoiCode, codeSize);
  if (curBits > 0) outBytes.push(curByte & 0xff);

  // Split into <= 255 byte GIF sub-blocks
  const blocks: number[] = [];
  blocks.push(minCodeSize);
  for (let i = 0; i < outBytes.length; i += 255) {
    const slice = outBytes.slice(i, i + 255);
    blocks.push(slice.length, ...slice);
  }
  blocks.push(0); // Block terminator
  return new Uint8Array(blocks);
}

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  delayMs: number;
}

export function encodeAnimatedGif(width: number, height: number, frames: GifFrameInput[]): Blob {
  const palette = buildRgb332Palette();
  const chunks: Uint8Array[] = [];
  const pushBytes = (arr: number[]) => chunks.push(new Uint8Array(arr));
  const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];

  // Header GIF89a
  pushBytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
  // Logical Screen Descriptor: width, height, GCT flag (0xf7 = 256 colors), bg=0, aspect=0
  pushBytes([...u16(width), ...u16(height), 0xf7, 0x00, 0x00]);
  chunks.push(palette);

  // Netscape 2.0 Application Extension for infinite loop
  pushBytes([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]);

  const pixelCount = width * height;
  for (const frame of frames) {
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10));
    // Graphic Control Extension
    pushBytes([0x21, 0xf9, 0x04, 0x00, ...u16(delayCs), 0x00, 0x00]);
    // Image Descriptor
    pushBytes([0x2c, 0x00, 0x00, 0x00, 0x00, ...u16(width), ...u16(height), 0x00]);
    const indices = quantizeRgbaToIndices(frame.rgba, pixelCount);
    chunks.push(lzwEncode(indices, 8));
  }

  pushBytes([0x3b]); // Trailer

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(new ArrayBuffer(totalLen));
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return new Blob([out.buffer], { type: 'image/gif' });
}
