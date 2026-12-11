export interface ParsedExifReport {
  isJpeg: boolean;
  hasExif: boolean;
  hasGps: boolean;
  segmentsFound: string[];
  cameraMake?: string;
  cameraModel?: string;
  software?: string;
  dateTaken?: string;
  artist?: string;
  iso?: string;
  gpsCoords?: { lat: number; lng: number; formatted: string };
  allTags: { group: string; tag: string; value: string }[];
}

function readU16(view: DataView, offset: number, le: boolean): number {
  return offset + 2 <= view.byteLength ? view.getUint16(offset, le) : 0;
}

function readU32(view: DataView, offset: number, le: boolean): number {
  return offset + 4 <= view.byteLength ? view.getUint32(offset, le) : 0;
}

function readAscii(bytes: Uint8Array, offset: number, count: number): string {
  const end = Math.min(bytes.length, offset + count);
  let out = '';
  for (let i = offset; i < end; i++) {
    const ch = bytes[i];
    if (ch === 0) break;
    if (ch >= 32 && ch <= 126) out += String.fromCharCode(ch);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, le: boolean): number {
  if (offset + 8 > view.byteLength) return 0;
  const num = view.getUint32(offset, le);
  const den = view.getUint32(offset + 4, le);
  return den === 0 ? 0 : num / den;
}

const IFD_TAG_NAMES: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date / Time',
  0x013b: 'Artist / Owner',
  0x8298: 'Copyright',
  0x9003: 'Date Taken (Original)',
  0x9004: 'Date Digitized',
  0x8827: 'ISO Speed',
  0xa434: 'Lens Model',
  0x920a: 'Focal Length',
};

function parseIfdEntries(
  bytes: Uint8Array,
  view: DataView,
  tiffStart: number,
  ifdOffset: number,
  le: boolean,
  groupName: string,
  outTags: { group: string; tag: string; value: string }[]
): { exifOffset?: number; gpsOffset?: number; rawMap: Record<number, string> } {
  const rawMap: Record<number, string> = {};
  const absIfd = tiffStart + ifdOffset;
  if (absIfd + 2 > bytes.length) return { rawMap };
  const entryCount = readU16(view, absIfd, le);
  let exifOffset: number | undefined;
  let gpsOffset: number | undefined;

  for (let i = 0; i < Math.min(entryCount, 80); i++) {
    const entryStart = absIfd + 2 + i * 12;
    if (entryStart + 12 > bytes.length) break;
    const tag = readU16(view, entryStart, le);
    const type = readU16(view, entryStart + 2, le);
    const count = readU32(view, entryStart + 4, le);
    const valOffsetField = readU32(view, entryStart + 8, le);

    if (tag === 0x8769) {
      exifOffset = valOffsetField;
      continue;
    }
    if (tag === 0x8825) {
      gpsOffset = valOffsetField;
      continue;
    }

    let strVal = '';
    if (type === 2) {
      const ptr = count <= 4 ? entryStart + 8 : tiffStart + valOffsetField;
      strVal = readAscii(bytes, ptr, Math.min(count, 160));
    } else if (type === 3 && count === 1) {
      strVal = String(readU16(view, entryStart + 8, le));
    } else if (type === 4 && count === 1) {
      strVal = String(valOffsetField);
    } else if (type === 5 && count === 1) {
      strVal = readRational(view, tiffStart + valOffsetField, le).toFixed(2);
    }

    if (strVal) {
      rawMap[tag] = strVal;
      const label = IFD_TAG_NAMES[tag];
      if (label) {
        outTags.push({ group: groupName, tag: label, value: strVal });
      }
    }
  }

  return { exifOffset, gpsOffset, rawMap };
}

function parseGpsBlock(
  bytes: Uint8Array,
  view: DataView,
  tiffStart: number,
  gpsOffset: number,
  le: boolean
): { lat: number; lng: number; formatted: string } | undefined {
  const abs = tiffStart + gpsOffset;
  if (abs + 2 > bytes.length) return undefined;
  const count = readU16(view, abs, le);
  let latRef = 'N';
  let lngRef = 'E';
  let latVals: number[] | null = null;
  let lngVals: number[] | null = null;

  for (let i = 0; i < Math.min(count, 40); i++) {
    const es = abs + 2 + i * 12;
    if (es + 12 > bytes.length) break;
    const tag = readU16(view, es, le);
    const type = readU16(view, es + 2, le);
    const cnt = readU32(view, es + 4, le);
    const valOff = readU32(view, es + 8, le);

    if (tag === 1 && type === 2) latRef = readAscii(bytes, es + 8, Math.min(cnt, 4)) || 'N';
    if (tag === 3 && type === 2) lngRef = readAscii(bytes, es + 8, Math.min(cnt, 4)) || 'E';
    if (tag === 2 && type === 5 && cnt >= 3) {
      const p = tiffStart + valOff;
      latVals = [readRational(view, p, le), readRational(view, p + 8, le), readRational(view, p + 16, le)];
    }
    if (tag === 4 && type === 5 && cnt >= 3) {
      const p = tiffStart + valOff;
      lngVals = [readRational(view, p, le), readRational(view, p + 8, le), readRational(view, p + 16, le)];
    }
  }

  if (!latVals || !lngVals) return undefined;
  let lat = latVals[0] + latVals[1] / 60 + latVals[2] / 3600;
  let lng = lngVals[0] + lngVals[1] / 60 + lngVals[2] / 3600;
  if (latRef.toUpperCase() === 'S') lat = -lat;
  if (lngRef.toUpperCase() === 'W') lng = -lng;
  if (!isFinite(lat) || !isFinite(lng)) return undefined;

  return {
    lat,
    lng,
    formatted: `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(5)}° ${lng >= 0 ? 'E' : 'W'}`,
  };
}

export function inspectImageMetadata(bytes: Uint8Array): ParsedExifReport {
  const isJpeg = bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8;
  const report: ParsedExifReport = {
    isJpeg,
    hasExif: false,
    hasGps: false,
    segmentsFound: [],
    allTags: [],
  };

  if (!isJpeg) return report;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 2;

  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    const marker = bytes[pos + 1];
    if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
    const segLen = view.getUint16(pos + 2, false);
    if (segLen < 2 || pos + 2 + segLen > bytes.length) break;

    if (marker === 0xe1) {
      const header = readAscii(bytes, pos + 4, 6);
      if (header === 'Exif') {
        report.hasExif = true;
        report.segmentsFound.push('APP1 (EXIF)');
        const tiffStart = pos + 10;
        if (tiffStart + 8 <= bytes.length) {
          const endianStr = String.fromCharCode(bytes[tiffStart], bytes[tiffStart + 1]);
          const le = endianStr === 'II';
          const firstIfdOffset = readU32(view, tiffStart + 4, le);
          const ifd0 = parseIfdEntries(bytes, view, tiffStart, firstIfdOffset, le, 'Camera / File', report.allTags);
          report.cameraMake = ifd0.rawMap[0x010f];
          report.cameraModel = ifd0.rawMap[0x0110];
          report.software = ifd0.rawMap[0x0131];
          report.dateTaken = ifd0.rawMap[0x0132];
          report.artist = ifd0.rawMap[0x013b];

          if (ifd0.exifOffset) {
            const exifIfd = parseIfdEntries(bytes, view, tiffStart, ifd0.exifOffset, le, 'EXIF Details', report.allTags);
            report.dateTaken = exifIfd.rawMap[0x9003] || report.dateTaken;
            report.iso = exifIfd.rawMap[0x8827];
          }
          if (ifd0.gpsOffset) {
            const gps = parseGpsBlock(bytes, view, tiffStart, ifd0.gpsOffset, le);
            if (gps) {
              report.hasGps = true;
              report.gpsCoords = gps;
              report.allTags.unshift({ group: 'Location (GPS)', tag: 'GPS Coordinates', value: gps.formatted });
            }
          }
        }
      } else {
        report.segmentsFound.push('APP1 (XMP / Metadata)');
      }
    } else if (marker === 0xed) {
      report.segmentsFound.push('APP13 (IPTC / Photoshop)');
    } else if (marker === 0xfe) {
      report.segmentsFound.push('COM (Comment)');
    } else if (marker >= 0xe2 && marker <= 0xef) {
      report.segmentsFound.push(`APP${marker - 0xe0}`);
    }

    pos += 2 + segLen;
  }

  return report;
}

/**
 * Losslessly removes EXIF, GPS, XMP, IPTC, and comment segments from JPEG binaries
 * without re-compressing image pixels.
 */
export function stripJpegMetadataLossless(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const kept: Uint8Array[] = [bytes.slice(0, 2)];
  let pos = 2;

  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) {
      kept.push(bytes.slice(pos));
      break;
    }
    const marker = bytes[pos + 1];
    if (marker === 0xda || marker === 0xd9) {
      kept.push(bytes.slice(pos));
      break;
    }
    const segLen = view.getUint16(pos + 2, false);
    if (segLen < 2 || pos + 2 + segLen > bytes.length) {
      kept.push(bytes.slice(pos));
      break;
    }

    // Keep APP0 (JFIF) and essential frame/table markers; drop APP1..APP15 & COM
    const shouldDrop = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!shouldDrop) {
      kept.push(bytes.slice(pos, pos + 2 + segLen));
    }

    pos += 2 + segLen;
  }

  const total = kept.reduce((acc, part) => acc + part.length, 0);
  const out = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const part of kept) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/**
 * Builds a clean sample JPEG containing synthetic Camera Make/Model & GPS EXIF APP1 headers
 * so users can test metadata inspection and stripping right away.
 */
export async function createSampleJpegWithExif(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 1200, 800);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e3a8a');
  grad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(930, 190, 75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('SAMPLE PHOTO WITH GPS & EXIF', 80, 680);

  const jpegBlob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.9));
  const raw = new Uint8Array(await jpegBlob.arrayBuffer());

  // Construct minimal valid EXIF APP1 block (Big-Endian 'MM')
  const makeStr = 'Apple\0';
  const modelStr = 'iPhone 15 Pro\0';
  const softStr = 'iOS 18.1\0';
  const dateStr = '2026:11:18 14:32:10\0';

  const buf = new ArrayBuffer(256);
  const v = new DataView(buf);
  const u8 = new Uint8Array(buf);
  const enc = (str: string, off: number) => {
    for (let i = 0; i < str.length; i++) u8[off + i] = str.charCodeAt(i);
  };

  // APP1 marker + placeholder length + 'Exif\0\0'
  v.setUint16(0, 0xffe1, false);
  enc('Exif\0\0', 4);
  const tiff = 10;
  // TIFF header: 'MM', 42, IFD0 offset = 8
  enc('MM', tiff);
  v.setUint16(tiff + 2, 42, false);
  v.setUint32(tiff + 4, 8, false);

  // IFD0 at tiff + 8: 5 entries
  const ifd0 = tiff + 8;
  v.setUint16(ifd0, 5, false);
  let dataPtr = ifd0 + 2 + 5 * 12 + 4; // relative to start of buf

  const writeIfdEntry = (idx: number, tag: number, type: number, cnt: number, valOrOffset: number) => {
    const e = ifd0 + 2 + idx * 12;
    v.setUint16(e, tag, false);
    v.setUint16(e + 2, type, false);
    v.setUint32(e + 4, cnt, false);
    v.setUint32(e + 8, valOrOffset, false);
  };

  enc(makeStr, dataPtr);
  writeIfdEntry(0, 0x010f, 2, makeStr.length, dataPtr - tiff);
  dataPtr += makeStr.length;

  enc(modelStr, dataPtr);
  writeIfdEntry(1, 0x0110, 2, modelStr.length, dataPtr - tiff);
  dataPtr += modelStr.length;

  enc(softStr, dataPtr);
  writeIfdEntry(2, 0x0131, 2, softStr.length, dataPtr - tiff);
  dataPtr += softStr.length;

  enc(dateStr, dataPtr);
  writeIfdEntry(3, 0x0132, 2, dateStr.length, dataPtr - tiff);
  dataPtr += dateStr.length;

  const gpsIfdPos = dataPtr;
  writeIfdEntry(4, 0x8825, 4, 1, gpsIfdPos - tiff);
  v.setUint32(ifd0 + 2 + 5 * 12, 0, false); // next IFD = 0

  // GPS IFD: 4 entries (LatRef N, Lat, LngRef W, Lng)
  v.setUint16(gpsIfdPos, 4, false);
  let gpsDataPtr = gpsIfdPos + 2 + 4 * 12 + 4;

  const writeGps = (idx: number, tag: number, type: number, cnt: number, val: number) => {
    const e = gpsIfdPos + 2 + idx * 12;
    v.setUint16(e, tag, false);
    v.setUint16(e + 2, type, false);
    v.setUint32(e + 4, cnt, false);
    v.setUint32(e + 8, val, false);
  };

  // LatRef 'N\0\0\0'
  writeGps(0, 1, 2, 2, 0x4e000000);
  // Lat: 37 deg, 46 min, 29.64 sec
  writeGps(1, 2, 5, 3, gpsDataPtr - tiff);
  v.setUint32(gpsDataPtr, 37, false); v.setUint32(gpsDataPtr + 4, 1, false);
  v.setUint32(gpsDataPtr + 8, 46, false); v.setUint32(gpsDataPtr + 12, 1, false);
  v.setUint32(gpsDataPtr + 16, 2964, false); v.setUint32(gpsDataPtr + 20, 100, false);
  gpsDataPtr += 24;

  // LngRef 'W\0\0\0'
  writeGps(2, 3, 2, 2, 0x57000000);
  // Lng: 122 deg, 25 min, 9.84 sec
  writeGps(3, 4, 5, 3, gpsDataPtr - tiff);
  v.setUint32(gpsDataPtr, 122, false); v.setUint32(gpsDataPtr + 4, 1, false);
  v.setUint32(gpsDataPtr + 8, 25, false); v.setUint32(gpsDataPtr + 12, 1, false);
  v.setUint32(gpsDataPtr + 16, 984, false); v.setUint32(gpsDataPtr + 20, 100, false);
  gpsDataPtr += 24;
  v.setUint32(gpsIfdPos + 2 + 4 * 12, 0, false);

  v.setUint16(2, gpsDataPtr - 2, false);
  const app1 = u8.slice(0, gpsDataPtr);

  const combined = new Uint8Array(new ArrayBuffer(2 + app1.length + (raw.length - 2)));
  combined.set(raw.slice(0, 2), 0);
  combined.set(app1, 2);
  combined.set(raw.slice(2), 2 + app1.length);

  return new File([combined], 'sample-iphone-photo-with-gps.jpg', { type: 'image/jpeg' });
}
