'use client';

import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface OutputPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  mediaType: 'image' | 'pdf' | 'video';
  previewUrl: string | null;
  filename: string;
  extension: string;
  onFilenameChange: (nextName: string) => void;
  onDownload: () => void;
  details?: string;
  transparentGrid?: boolean;
}

export function FilenameInput({
  value,
  onChange,
  extension,
  label = 'Output Filename',
  className = '',
}: {
  value: string;
  onChange: (next: string) => void;
  extension: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </label>
      <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="custom-filename"
          aria-label={label}
          className="flex-1 min-w-0 px-3 py-2 text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
        />
        <span className="px-2.5 py-2 bg-slate-100 border-l border-slate-200 text-[11px] font-mono font-bold text-slate-500 shrink-0">
          .{extension.replace(/^\./, '')}
        </span>
      </div>
    </div>
  );
}

export default function OutputPreviewModal({
  isOpen,
  onClose,
  title = 'Output File Preview',
  mediaType,
  previewUrl,
  filename,
  extension,
  onFilenameChange,
  onDownload,
  details,
  transparentGrid = false,
}: OutputPreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [checker, setChecker] = useState(transparentGrid);

  useEffect(() => {
    setChecker(transparentGrid);
    setZoom(1);
  }, [isOpen, transparentGrid]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !previewUrl) return null;

  const cleanExt = extension.replace(/^\./, '');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex flex-col p-3 sm:p-6 gap-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Modal Header */}
      <div
        className="w-full max-w-5xl mx-auto bg-white rounded-2xl px-4 py-3 shadow-xl flex flex-wrap items-center justify-between gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
            {mediaType === 'pdf' ? <FileText className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 truncate">{title}</h3>
            {details && <p className="text-[11px] text-slate-500 truncate">{details}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mediaType === 'image' && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white transition-colors"
                title="Zoom Out"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono font-bold px-1.5 text-slate-700">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.2).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white transition-colors"
                title="Zoom In"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-white transition-colors"
                title="Reset Zoom"
                aria-label="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {mediaType === 'image' && (
            <button
              type="button"
              onClick={() => setChecker((c) => !c)}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
                checker
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {checker ? 'Grid BG' : 'Solid BG'}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            title="Close Preview (Esc)"
            aria-label="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Preview Body */}
      <div
        className="flex-1 w-full max-w-5xl mx-auto overflow-auto rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {mediaType === 'image' && (
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
              backgroundImage: checker
                ? 'conic-gradient(#cbd5e1 90deg, #ffffff 90deg 180deg, #cbd5e1 180deg 270deg, #ffffff 270deg)'
                : undefined,
              backgroundSize: checker ? '18px 18px' : undefined,
              backgroundColor: checker ? undefined : '#ffffff',
            }}
            className="rounded-xl shadow-2xl p-2 transition-transform duration-150"
          >
            <img
              src={previewUrl}
              alt={title}
              className="max-h-[65vh] w-auto h-auto object-contain block mx-auto"
            />
          </div>
        )}

        {mediaType === 'pdf' && (
          <iframe
            src={previewUrl}
            title={title}
            className="w-full h-[68vh] rounded-xl bg-white border-0"
          />
        )}

        {mediaType === 'video' && (
          <video
            src={previewUrl}
            controls
            autoPlay
            className="max-h-[68vh] max-w-full rounded-xl shadow-2xl"
          />
        )}
      </div>

      {/* Bottom Rename & Download Bar */}
      <div
        className="w-full max-w-5xl mx-auto bg-white rounded-2xl px-4 py-3 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <FilenameInput
          value={filename}
          onChange={onFilenameChange}
          extension={cleanExt}
          label="Rename File Before Download"
          className="flex-1"
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download .{cleanExt}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
