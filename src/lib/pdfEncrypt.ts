import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFString,
} from 'pdf-lib';

export interface PdfProtectPermissions {
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}

export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  permissions: PdfProtectPermissions;
}

// Standard 32-byte PDF encryption padding string (ISO 32000-1 Section 7.6.3.3)
const PDF_PADDING = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0
);

function md5(input: Uint8Array): Uint8Array {
  const bitLen = input.length * 8;
  const padLen = ((56 - ((input.length + 1) % 64)) + 64) % 64;
  const msg = new Uint8Array(input.length + 1 + padLen + 8);
  msg.set(input, 0);
  msg[input.length] = 0x80;

  const dv = new DataView(msg.buffer);
  dv.setUint32(msg.length - 8, bitLen >>> 0, true);
  dv.setUint32(msg.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < msg.length; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      M[j] = dv.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      F = (F + A + MD5_K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      const rot = MD5_S[i];
      B = (B + ((F << rot) | (F >>> (32 - rot)))) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return out;
}

function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i % key.length]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }

  const out = new Uint8Array(data.length);
  let x = 0;
  let y = 0;
  for (let k = 0; k < data.length; k++) {
    x = (x + 1) & 0xff;
    y = (y + S[x]) & 0xff;
    const tmp = S[x];
    S[x] = S[y];
    S[y] = tmp;
    out[k] = data[k] ^ S[(S[x] + S[y]) & 0xff];
  }
  return out;
}

function padPassword(password: string): Uint8Array {
  const encoded = new TextEncoder().encode(password);
  const out = new Uint8Array(32);
  const copyLen = Math.min(32, encoded.length);
  out.set(encoded.subarray(0, copyLen), 0);
  if (copyLen < 32) {
    out.set(PDF_PADDING.subarray(0, 32 - copyLen), copyLen);
  }
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function computePermissionBits(perms: PdfProtectPermissions): number {
  // Base PDF permission mask: reserved bits 7-8 and 13-32 set to 1
  let p = -3904; // 0xFFFFF0C0
  if (perms.allowPrinting) {
    p |= 1 << 2; // Bit 3: Print
    p |= 1 << 11; // Bit 12: High-quality print
  }
  if (perms.allowModifying) {
    p |= 1 << 3; // Bit 4: Modify contents
    p |= 1 << 5; // Bit 6: Annotations / forms
    p |= 1 << 8; // Bit 9: Fill forms
    p |= 1 << 10; // Bit 11: Assemble doc
  }
  if (perms.allowCopying) {
    p |= 1 << 4; // Bit 5: Copy / extract
    p |= 1 << 9; // Bit 10: Accessibility extraction
  }
  return p | 0;
}

function encryptNestedStrings(obj: unknown, objKey: Uint8Array): unknown {
  if (obj instanceof PDFString || obj instanceof PDFHexString) {
    const encrypted = rc4(objKey, obj.asBytes());
    return PDFHexString.of(toHex(encrypted));
  }
  if (obj instanceof PDFArray) {
    for (let i = 0; i < obj.size(); i++) {
      const child = obj.get(i);
      const replaced = encryptNestedStrings(child, objKey);
      if (replaced !== child) {
        obj.set(i, replaced as never);
      }
    }
    return obj;
  }
  if (obj instanceof PDFDict) {
    for (const [k, v] of obj.entries()) {
      const replaced = encryptNestedStrings(v, objKey);
      if (replaced !== v) {
        obj.set(k, replaced as never);
      }
    }
    return obj;
  }
  return obj;
}

/**
 * Encrypts a PDF document using PDF Standard Security Handler (RC4-128, V=2, R=3)
 * entirely inside the browser, compatible with Adobe Acrobat, Chrome, Edge, and macOS Preview.
 */
export async function protectPdfWithPassword(
  file: File,
  options: ProtectPdfOptions
): Promise<{ blob: Blob; pageCount: number }> {
  const srcBytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: false });
  const pageCount = srcDoc.getPageCount();

  // Normalize without object streams so every stream becomes PDFRawStream for PDF 1.4 RC4 encryption
  const normalizedBytes = await srcDoc.save({ useObjectStreams: false });
  const doc = await PDFDocument.load(normalizedBytes, { updateMetadata: false });

  const fileIdBytes = new Uint8Array(16);
  crypto.getRandomValues(fileIdBytes);

  const userPass = options.userPassword || '';
  const ownerPass = options.ownerPassword?.trim() ? options.ownerPassword : userPass;
  const P = computePermissionBits(options.permissions);

  // Algorithm 3: Compute /O (32 bytes)
  const oPad = padPassword(ownerPass);
  let oHash = md5(oPad);
  for (let i = 0; i < 50; i++) {
    oHash = md5(oHash);
  }
  const ownerKey = oHash.subarray(0, 16);
  let oEntry = rc4(ownerKey, padPassword(userPass));
  for (let i = 1; i <= 19; i++) {
    const stepKey = ownerKey.map((b) => b ^ i);
    oEntry = rc4(stepKey, oEntry);
  }

  // Algorithm 2: Compute 16-byte File Encryption Key
  const pBytes = new Uint8Array([
    P & 0xff,
    (P >>> 8) & 0xff,
    (P >>> 16) & 0xff,
    (P >>> 24) & 0xff,
  ]);
  let keyHash = md5(concatBytes(padPassword(userPass), oEntry, pBytes, fileIdBytes));
  for (let i = 0; i < 50; i++) {
    keyHash = md5(keyHash.subarray(0, 16));
  }
  const fileKey = keyHash.subarray(0, 16);

  // Algorithm 5: Compute /U (32 bytes)
  let uHash = md5(concatBytes(PDF_PADDING, fileIdBytes));
  let uHead = rc4(fileKey, uHash);
  for (let i = 1; i <= 19; i++) {
    const stepKey = fileKey.map((b) => b ^ i);
    uHead = rc4(stepKey, uHead);
  }
  const uTail = new Uint8Array(16);
  crypto.getRandomValues(uTail);
  const uEntry = concatBytes(uHead, uTail);

  // Create and register /Encrypt dictionary AFTER computing keys, before object encryption loop
  const encryptDict = PDFDict.withContext(doc.context);
  encryptDict.set(PDFName.of('Filter'), PDFName.of('Standard'));
  encryptDict.set(PDFName.of('V'), PDFNumber.of(2));
  encryptDict.set(PDFName.of('R'), PDFNumber.of(3));
  encryptDict.set(PDFName.of('Length'), PDFNumber.of(128));
  encryptDict.set(PDFName.of('P'), PDFNumber.of(P));
  encryptDict.set(PDFName.of('O'), PDFHexString.of(toHex(oEntry)));
  encryptDict.set(PDFName.of('U'), PDFHexString.of(toHex(uEntry)));
  const encryptRef = doc.context.register(encryptDict);

  // Encrypt all indirect objects except /Encrypt itself
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (ref === encryptRef) continue;
    const objKeyInput = concatBytes(
      fileKey,
      new Uint8Array([
        ref.objectNumber & 0xff,
        (ref.objectNumber >>> 8) & 0xff,
        (ref.objectNumber >>> 16) & 0xff,
        ref.generationNumber & 0xff,
        (ref.generationNumber >>> 8) & 0xff,
      ])
    );
    const objKey = md5(objKeyInput).subarray(0, 16);

    if (obj instanceof PDFRawStream) {
      encryptNestedStrings(obj.dict, objKey);
      const encryptedStream = rc4(objKey, obj.contents);
      doc.context.assign(ref, PDFRawStream.of(obj.dict, encryptedStream));
    } else {
      const replaced = encryptNestedStrings(obj, objKey);
      if (replaced !== obj) {
        doc.context.assign(ref, replaced as never);
      }
    }
  }

  // Attach trailer /ID and /Encrypt (trailer strings remain unencrypted per spec)
  const idArray = PDFArray.withContext(doc.context);
  const idHex = PDFHexString.of(toHex(fileIdBytes));
  idArray.push(idHex);
  idArray.push(PDFHexString.of(toHex(fileIdBytes)));
  doc.context.trailerInfo.ID = idArray;
  doc.context.trailerInfo.Encrypt = encryptRef;

  const finalBytes = await doc.save({ useObjectStreams: false });
  const outBuf = new ArrayBuffer(finalBytes.length);
  new Uint8Array(outBuf).set(finalBytes);

  return {
    blob: new Blob([outBuf], { type: 'application/pdf' }),
    pageCount,
  };
}
