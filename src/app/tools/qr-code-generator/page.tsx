'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import QRCode from 'qrcode';
import {
  QrCode,
  Download,
  Copy,
  Check,
  Wifi,
  Globe,
  Type,
  Eye,
  Contact,
  Layers,
  Archive,
} from 'lucide-react';
import { buildZipBlob } from '@/lib/zipBuilder';
import AdBanner from '@/components/AdBanner';

export default function QrCodeGeneratorPage() {
  const [qrType, setQrType] = useState<'url' | 'wifi' | 'vcard' | 'text' | 'batch'>('url');
  const [urlInput, setUrlInput] = useState<string>('https://localkit.online');
  const [textInput, setTextInput] = useState<string>('Hello from LocalKit.online!');
  const [filenameBase, setFilenameBase] = useState<string>('localkit-qrcode');
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState<boolean>(false);

  // WiFi fields
  const [wifiSsid, setWifiSsid] = useState<string>('MyHomeWiFi');
  const [wifiPassword, setWifiPassword] = useState<string>('');
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState<boolean>(false);

  // vCard fields
  const [vcName, setVcName] = useState<string>('Alex Morgan');
  const [vcPhone, setVcPhone] = useState<string>('+1 555 234 5678');
  const [vcEmail, setVcEmail] = useState<string>('alex@example.com');
  const [vcOrg, setVcOrg] = useState<string>('Studio / Company');
  const [vcUrl, setVcUrl] = useState<string>('https://localkit.online');

  // Batch lines
  const [batchText, setBatchText] = useState<string>(
    'https://localkit.online/tools/age-calculator\nhttps://localkit.online/tools/invoice-generator\nWIFI:S:GuestWiFi;T:WPA;P:Welcome123;;'
  );
  const [batchResults, setBatchResults] = useState<{ label: string; dataUrl: string }[]>([]);
  const [isBatchGenerating, setIsBatchGenerating] = useState<boolean>(false);

  // Customization
  const [fgColor, setFgColor] = useState<string>('#0f172a');
  const [bgColor, setBgColor] = useState<string>('#ffffff');
  const [qrSize, setQrSize] = useState<number>(320);

  const [dataUrl, setDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const getPayload = (): string => {
    if (qrType === 'url') return urlInput || 'https://';
    if (qrType === 'text') return textInput;
    if (qrType === 'wifi') {
      const h = wifiHidden ? 'H:true;' : '';
      return `WIFI:S:${wifiSsid};T:${wifiEncryption};P:${wifiPassword};${h};`;
    }
    if (qrType === 'vcard') {
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${vcName.trim()}`,
        vcOrg.trim() ? `ORG:${vcOrg.trim()}` : '',
        vcPhone.trim() ? `TEL;TYPE=CELL:${vcPhone.trim()}` : '',
        vcEmail.trim() ? `EMAIL:${vcEmail.trim()}` : '',
        vcUrl.trim() ? `URL:${vcUrl.trim()}` : '',
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return '';
  };

  const generateQRCode = async () => {
    if (qrType === 'batch') return;
    const payload = getPayload();
    if (!payload) return;

    try {
      const [url, svg] = await Promise.all([
        QRCode.toDataURL(payload, {
          width: qrSize,
          margin: 2,
          color: { dark: fgColor, light: bgColor },
          errorCorrectionLevel: 'H',
        }),
        QRCode.toString(payload, {
          type: 'svg',
          width: qrSize,
          margin: 2,
          color: { dark: fgColor, light: bgColor },
          errorCorrectionLevel: 'H',
        }),
      ]);
      setDataUrl(url);
      setSvgMarkup(svg);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    generateQRCode();
  }, [
    qrType,
    urlInput,
    textInput,
    wifiSsid,
    wifiPassword,
    wifiEncryption,
    wifiHidden,
    vcName,
    vcPhone,
    vcEmail,
    vcOrg,
    vcUrl,
    fgColor,
    bgColor,
    qrSize,
  ]);

  const handleGenerateBatch = async () => {
    const lines = batchText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 100);
    if (lines.length === 0) return;
    setIsBatchGenerating(true);
    const out: { label: string; dataUrl: string }[] = [];
    for (const line of lines) {
      try {
        const url = await QRCode.toDataURL(line, {
          width: qrSize,
          margin: 2,
          color: { dark: fgColor, light: bgColor },
          errorCorrectionLevel: 'M',
        });
        out.push({ label: line, dataUrl: url });
      } catch {}
    }
    setBatchResults(out);
    setIsBatchGenerating(false);
  };

  const handleDownloadBatchZip = async () => {
    if (batchResults.length === 0) return;
    const entries = await Promise.all(
      batchResults.map(async (item, idx) => {
        const res = await fetch(item.dataUrl);
        const ab = await res.arrayBuffer();
        const safeSlug = item.label.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 28) || 'item';
        return {
          filename: `qr-${String(idx + 1).padStart(2, '0')}-${safeSlug}.png`,
          data: new Uint8Array(ab),
        };
      })
    );
    const zip = buildZipBlob(entries);
    const url = URL.createObjectURL(zip);
    const a = document.createElement('a');
    a.href = url;
    a.download = `localkit-batch-qr-${batchResults.length}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyImage = async () => {
    if (!dataUrl) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      try {
        await navigator.clipboard.writeText(getPayload());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (_) {}
    }
  };

  return (
    <div className="max-w-[2200px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <BackToToolsLink className="" />
        <ShareToolButton toolName="Custom QR Code Studio" slug="qr-code-generator" />
      </div>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
          <QrCode className="w-3.5 h-3.5" />
          <span>High Resolution • Vector SVG & PNG • 100% Free</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Custom QR Code Studio</h1>
        <p className="text-sm text-slate-500 mt-1">Generate custom-styled QR codes for websites, WiFi credentials, and text with custom colors.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Controls Column */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-sm">
          {/* Type Selector */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-2">QR Code Mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {([
                { id: 'url', label: 'URL', icon: Globe },
                { id: 'wifi', label: 'WiFi', icon: Wifi },
                { id: 'vcard', label: 'vCard', icon: Contact },
                { id: 'text', label: 'Text', icon: Type },
                { id: 'batch', label: 'Batch ZIP', icon: Layers },
              ] as const).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setQrType(item.id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      qrType === item.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Content */}
          {qrType === 'url' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-2">Destination Website URL</label>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {qrType === 'wifi' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">Network Name (SSID)</label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="Home-WiFi"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">Password</label>
                  <input
                    type="text"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="WiFi Password"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-1">Security</label>
                  <select
                    value={wifiEncryption}
                    onChange={(e) => setWifiEncryption(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No Password (Open)</option>
                  </select>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="accent-indigo-600"
                />
                <span>Hidden SSID network</span>
              </label>
            </div>
          )}

          {qrType === 'vcard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Full Name</label>
                <input type="text" value={vcName} onChange={(e) => setVcName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Phone Number</label>
                <input type="tel" value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Email</label>
                <input type="email" value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Company / Role</label>
                <input type="text" value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Website</label>
                <input type="url" value={vcUrl} onChange={(e) => setVcUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800" />
              </div>
            </div>
          )}

          {qrType === 'batch' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Batch URLs / Payloads (1 per line, up to 100)
                </label>
              </div>
              <textarea
                rows={4}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-slate-800"
              />
              <button
                type="button"
                disabled={isBatchGenerating}
                onClick={handleGenerateBatch}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                {isBatchGenerating ? 'Generating Batch...' : 'Generate Batch QR Codes'}
              </button>
            </div>
          )}

          {qrType === 'text' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-2">Message or Plain Text</label>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                rows={3}
                placeholder="Enter text..."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Color & Styling Customization */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3">Color & Styling</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-600 block mb-1">Pattern Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-slate-600">{fgColor}</span>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1">Background Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-slate-600">{bgColor}</span>
                </div>
              </div>

              <div className="col-span-2">
                <span className="text-xs text-slate-600 block mb-1">Export Resolution</span>
                <div className="grid grid-cols-4 gap-2">
                  {[256, 320, 512, 1024].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setQrSize(sz)}
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        qrSize === sz ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview & Download Column */}
        <div className="md:col-span-1 flex flex-col justify-between bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center">
          {qrType === 'batch' ? (
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                Batch Output ({batchResults.length} QRs)
              </span>
              {batchResults.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                    {batchResults.map((b, i) => (
                      <div key={i} className="p-2 rounded-xl border border-slate-200 bg-slate-50 text-center">
                        <img src={b.dataUrl} alt={b.label} className="w-20 h-20 mx-auto rounded" />
                        <p className="text-[10px] text-slate-600 truncate mt-1">{b.label}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadBatchZip}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Download All ({batchResults.length}) .ZIP</span>
                  </button>
                </>
              ) : (
                <p className="text-xs text-slate-400 py-12">
                  Click &ldquo;Generate Batch QR Codes&rdquo; on the left to build all QR PNGs into a single ZIP.
                </p>
              )}
            </div>
          ) : (
            <>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-4">Live Preview</span>
                <div className="flex items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                  {dataUrl ? (
                    <img
                      src={dataUrl}
                      alt="Generated QR Code"
                      className="w-48 h-48 rounded-lg shadow-sm"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-slate-300 text-xs">
                      Generating...
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 mt-6 text-left">
                {dataUrl && (
                  <>
                    <FilenameInput
                      value={filenameBase}
                      onChange={setFilenameBase}
                      extension="png"
                      label="QR Filename"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPreviewModalOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Preview</span>
                      </button>
                      <a
                        href={dataUrl}
                        download={`${filenameBase.trim() || 'localkit-qrcode'}.png`}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>PNG</span>
                      </a>
                    </div>

                    {svgMarkup && (
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${filenameBase.trim() || 'localkit-qrcode'}.svg`;
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1000);
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Vector (.SVG)</span>
                      </button>
                    )}

                    <button
                      onClick={handleCopyImage}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied to Clipboard!' : 'Copy to Clipboard'}</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <OutputPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title="QR Code High-Res Preview"
        mediaType="image"
        previewUrl={dataUrl || null}
        filename={filenameBase}
        extension="png"
        onFilenameChange={setFilenameBase}
        onDownload={() => {
          if (!dataUrl) return;
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `${filenameBase.trim() || 'localkit-qrcode'}.png`;
          a.click();
        }}
        details={`${qrSize} × ${qrSize} px PNG`}
      />

      <AdBanner slot="in-tool" className="mt-8" />
    </div>
  );
}
