import { PDFDict, PDFDocument, PDFName } from 'pdf-lib';

export interface IncreasePdfResult {
  blob: Blob;
  pageCount: number;
  originalBytes: number;
  finalBytes: number;
  alreadyExceeded: boolean;
}

/**
 * Increases a PDF's file size cleanly inside a standards-compliant pdf-lib PDF
 * by embedding an uncompressed non-visual padding stream object while preserving
 * all original vector pages, selectable text, and hyperlinks intact.
 */
export async function increasePdfToTargetSize(
  file: File,
  targetBytes: number
): Promise<IncreasePdfResult> {
  const originalBuffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(originalBuffer, { ignoreEncryption: false });
  const pageCount = doc.getPageCount();

  // Ensure Info dictionary exists before computing baseline size
  if (!doc.context.trailerInfo.Info) {
    doc.setProducer('LocalKit.online');
  }

  const baseBytes = await doc.save({ useObjectStreams: false });
  if (baseBytes.length >= targetBytes) {
    const outBuf = new ArrayBuffer(baseBytes.length);
    new Uint8Array(outBuf).set(baseBytes);
    return {
      blob: new Blob([outBuf], { type: 'application/pdf' }),
      pageCount,
      originalBytes: file.size,
      finalBytes: baseBytes.length,
      alreadyExceeded: true,
    };
  }

  // Account for indirect stream object + xref row (~95 bytes)
  const streamOverhead = 96;
  const neededPayload = Math.max(16, targetBytes - baseBytes.length - streamOverhead);
  const payload = new Uint8Array(neededPayload);
  payload.fill(0x20);
  for (let i = 79; i < payload.length; i += 80) {
    payload[i] = 0x0a;
  }

  const paddingStream = doc.context.stream(payload, {
    Type: 'LocalKitPadding',
  });
  const streamRef = doc.context.register(paddingStream);

  const infoRef = doc.context.trailerInfo.Info;
  if (infoRef) {
    const infoDict = doc.context.lookup(infoRef);
    if (infoDict instanceof PDFDict) {
      infoDict.set(PDFName.of('LocalKitMeta'), streamRef);
    }
  }

  const paddedBytes = await doc.save({ useObjectStreams: false });
  const outBuf = new ArrayBuffer(paddedBytes.length);
  new Uint8Array(outBuf).set(paddedBytes);

  return {
    blob: new Blob([outBuf], { type: 'application/pdf' }),
    pageCount,
    originalBytes: file.size,
    finalBytes: paddedBytes.length,
    alreadyExceeded: false,
  };
}
