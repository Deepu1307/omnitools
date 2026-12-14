'use client';

import React, { useState, useRef } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import AdBanner from '@/components/AdBanner';
import {
  inspectImageMetadata,
  stripJpegMetadataLossless,
  createSampleJpegWithExif,
  type ParsedExifReport,
} from '@/lib/exifParser';
import { formatFileBytes } from '@/lib/imageCompression';
import { buildZipBlob } from '@/lib/zipBuilder';
import {
  ShieldCheck,
  ShieldAlert,
  Upload,
  Download,
  Sparkles,
  Trash2,
  Archive,
  MapPin,
  Camera,
  Eye,
} from 'lucide-react';

interface CleanedPhotoItem {
  id: string;
  originalName: string;
  cleanBaseName: string;
  ext: string;
  originalSize: number;
  cleanedSize: number;
  cleanedUrl: string;
  cleanedBlob: Blob;
  report: ParsedExifReport;
}

export default function ExifCleanerPage() {
  const [items, setItems] = useState<CleanedPhotoItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewItem, setPreviewItem] = useState<CleanedPhotoItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanFile = async (file: File): Promise<CleanedPhotoItem> => {
    const ab = await file.arrayBuffer();
    const bytes = new Uint8Array(ab);
    const report = inspectImageMetadata(bytes);
    const cleanBase = (file.name.replace(/\.[^.]+$/, '') || 'photo') + '-no-exif';

    if (report.isJpeg) {
      const strippedBytes = stripJpegMetadataLossless(bytes);
      const copyBuf = new ArrayBuffer(strippedBytes.byteLength);
      new Uint8Array(copyBuf).set(strippedBytes);
      const blob = new Blob([copyBuf], { type: 'image/jpeg' });
      return {
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        originalName: file.name,
        cleanBaseName: cleanBase,
        ext: 'jpg',
        originalSize: file.size,
        cleanedSize: blob.size,
        cleanedUrl: URL.createObjectURL(blob),
        cleanedBlob: blob,
        report,
      };
    }

    // PNG / WebP clean canvas re-encode strips all non-pixel chunks (tEXt/iTXt/eXIf/XMP)
    const srcUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new window.Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('Image decode failed'));
      i.src = srcUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    URL.revokeObjectURL(srcUrl);

    const outMime = file.type === 'image/webp' ? 'image/webp' : 'image/png';
    const outExt = outMime === 'image/webp' ? 'webp' : 'png';
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), outMime, 0.96));

    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      originalName: file.name,
      cleanBaseName: cleanBase,
      ext: outExt,
      originalSize: file.size,
      cleanedSize: blob.size,
      cleanedUrl: URL.createObjectURL(blob),
      cleanedBlob: blob,
      report,
    };
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;
    setIsProcessing(true);
    const cleaned: CleanedPhotoItem[] = [];
    for (const f of valid) {
      try {
        cleaned.push(await cleanFile(f));
      } catch {}
    }
    setItems((prev) => [...prev, ...cleaned]);
    setIsProcessing(false);
  };

  const handleSample = async () => {
    setIsProcessing(true);
    const sample = await createSampleJpegWithExif();
    const cleaned = await cleanFile(sample);
    setItems((prev) => [cleaned, ...prev]);
    setIsProcessing(false);
  };

  const handleDownloadAllZip = async () => {
    if (items.length === 0) return;
    const entries = await Promise.all(
      items.map(async (it) => ({
        filename: `${it.cleanBaseName.trim() || 'photo-clean'}.${it.ext}`,
        data: new Uint8Array(await it.cleanedBlob.arrayBuffer()),
      }))
    );
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-clean-photos-${Date.now()}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const removeItem = (id: string) => {
    const target = items.find((x) => x.id === id);
    if (target) URL.revokeObjectURL(target.cleanedUrl);
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Photo EXIF & GPS Metadata Cleaner" slug="exif-cleaner" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Lossless JPEG EXIF Strip • GPS &amp; Camera Detector • Batch ZIP</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Photo EXIF &amp; GPS Privacy Cleaner
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Inspect hidden GPS coordinates, camera serial/model, and timestamps inside photos, then scrub 100% of metadata losslessly before posting online.
        </p>
      </div>

      <div
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
        }}
        className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-3xl p-8 sm:p-10 text-center cursor-pointer bg-white transition-all shadow-sm"
      >
        <input
          type="file"
          multiple
          ref={fileInputRef}
          onChange={(e) => e.target.files?.length && handleFiles(e.target.files)}
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
        />
        <Upload className="w-9 h-9 text-indigo-600 mx-auto mb-3" />
        <h3 className="text-base sm:text-lg font-bold text-slate-900">
          {isProcessing ? 'Inspecting & Scrubbing Metadata Locally...' : 'Drop Photos to Inspect & Strip EXIF / GPS'}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          JPG/JPEG metadata is stripped losslessly with zero quality loss. Supports batch uploads.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow"
          >
            Select Photos
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSample();
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Try Sample Photo with GPS &amp; EXIF</span>
          </button>
        </div>
      </div>

      <AdBanner slot="in-tool" />

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <span className="text-xs font-bold text-slate-700">
              {items.length} {items.length === 1 ? 'photo scrubbed' : 'photos scrubbed'} (0 server uploads)
            </span>
            <div className="flex gap-2">
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadAllZip}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Download All Clean (.ZIP)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  items.forEach((i) => URL.revokeObjectURL(i.cleanedUrl));
                  setItems([]);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:text-rose-600"
              >
                Clear All
              </button>
            </div>
          </div>

          {items.map((item) => {
            const metadataFound = item.report.hasExif || item.report.segmentsFound.length > 0;
            const savedBytes = Math.max(0, item.originalSize - item.cleanedSize);

            return (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <img
                    src={item.cleanedUrl}
                    alt={item.cleanBaseName}
                    className="w-24 h-24 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0 w-full space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 truncate">{item.originalName}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatFileBytes(item.originalSize)} → Clean: <strong>{formatFileBytes(item.cleanedSize)}</strong>
                          {savedBytes > 0 && ` (Removed ${formatFileBytes(savedBytes)} metadata)`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.report.hasGps ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold">
                            <MapPin className="w-3 h-3" />
                            GPS Location Stripped
                          </span>
                        ) : metadataFound ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                            <ShieldAlert className="w-3 h-3" />
                            EXIF / Headers Stripped
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            Already Clean
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {item.report.allTags.length > 0 && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5" />
                          <span>Detected &amp; Removed Private Metadata</span>
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                          {item.report.allTags.map((t, idx) => (
                            <div key={idx} className="flex justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                              <span className="text-slate-500 font-medium">{t.tag}:</span>
                              <span className="font-bold text-slate-800 truncate">{t.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-end gap-2 pt-1">
                      <FilenameInput
                        value={item.cleanBaseName}
                        onChange={(next) =>
                          setItems((prev) =>
                            prev.map((x) => (x.id === item.id ? { ...x, cleanBaseName: next } : x))
                          )
                        }
                        extension={item.ext}
                        label="Clean Filename"
                        className="flex-1 min-w-[160px]"
                      />
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      <a
                        href={item.cleanedUrl}
                        download={`${item.cleanBaseName.trim() || 'photo-clean'}.${item.ext}`}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Clean Photo</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewItem && (
        <OutputPreviewModal
          isOpen={Boolean(previewItem)}
          onClose={() => setPreviewItem(null)}
          title="Metadata-Free Photo Preview"
          mediaType="image"
          previewUrl={previewItem.cleanedUrl}
          filename={previewItem.cleanBaseName}
          extension={previewItem.ext}
          onFilenameChange={(next) =>
            setItems((prev) =>
              prev.map((x) => (x.id === previewItem.id ? { ...x, cleanBaseName: next } : x))
            )
          }
          onDownload={() => {
            const a = document.createElement('a');
            a.href = previewItem.cleanedUrl;
            a.download = `${previewItem.cleanBaseName.trim() || 'photo-clean'}.${previewItem.ext}`;
            a.click();
          }}
          details={`EXIF & GPS Removed • ${formatFileBytes(previewItem.cleanedSize)}`}
        />
      )}
    </div>
  );
}
