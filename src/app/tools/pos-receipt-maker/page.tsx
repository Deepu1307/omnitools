'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt,
  Plus,
  Trash2,
  Printer,
  Download,
  Save,
  Check,
  ShieldCheck,
  RotateCcw,
  Maximize2,
  Minimize2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import { FilenameInput } from '@/components/OutputPreviewModal';

type PaperPreset = '58mm' | '76mm' | '80mm' | '104mm' | '112mm' | 'a5' | 'a4' | 'custom';

interface PosItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  gstPct: number;
  discountPct?: number;
}

interface ShopProfile {
  shopName: string;
  subtitle: string;
  address: string;
  gstin: string;
  countryCode: string;
  phone: string;
  website: string;
  cashier: string;
  footerNote: string;
}

const STORAGE_KEY = 'localkit_pos_shop_profile_v4';
const BILL_NO_STORAGE_KEY = 'localkit_pos_last_bill_no';
const BILL_HISTORY_KEY = 'localkit_pos_bill_history_v1';

interface SavedBillSnapshot {
  billNo: string;
  billTitle: string;
  enableTax: boolean;
  tableNo: string;
  billDateTime: string;
  items: PosItem[];
  discount: number;
  received: number;
  grandTotal: number;
}

const PRESET_COUNTRY_CODES = ['+91', '+1', '+44', '+971', '+61', '+65', '+49'];

function formatNowDateTime(): string {
  const now = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  const hrs = now.getHours();
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 || 12;
  return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(h12)}:${pad(now.getMinutes())} ${ampm}`;
}

const DEFAULT_PROFILE: ShopProfile = {
  shopName: 'LocalKit Demo Store',
  subtitle: 'Retail & Local Services',
  address: '123 Main Market Road, Suite 4',
  gstin: '',
  countryCode: '+91',
  phone: '0000000000',
  website: 'localkit.online',
  cashier: 'Counter-1',
  footerNote: 'Thank you! Visit Again',
};

const DEFAULT_ITEMS: PosItem[] = [
  { id: '1', name: 'Sample Product A', price: 250, qty: 1, gstPct: 0 },
  { id: '2', name: 'Standard Service Fee', price: 100, qty: 1, gstPct: 0 },
];

const FAQS = [
  {
    q: 'Are GST Summary slabs (CGST / SGST) calculated automatically?',
    a: 'Yes. Each item can have its own GST % (0%, 5%, 12%, 18%, 28%). The receipt automatically groups Sale Value, CGST, and SGST by tax slab just like standard POS billing software.',
  },
  {
    q: 'Does my shop billing data go to any cloud server?',
    a: 'Never. Everything runs locally in your browser with zero logins or monthly fees.',
  },
];

function numberToWordsInr(amount: number): string {
  const n = Math.round(amount);
  if (n <= 0) return 'Rupees Zero Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Thirteen', 'Eighteen', 'Nineteen'];
  ones[17] = 'Seventeen';
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;

  const convert = (num: number): string => {
    if (num < 100) return twoDigits(num);
    if (num < 1000) return `${ones[Math.floor(num / 100)]} Hundred${num % 100 ? ' ' + convert(num % 100) : ''}`;
    if (num < 100000) return `${convert(Math.floor(num / 1000))} Thousand${num % 1000 ? ' ' + convert(num % 1000) : ''}`;
    if (num < 10000000) return `${convert(Math.floor(num / 100000))} Lakh${num % 100000 ? ' ' + convert(num % 100000) : ''}`;
    return `${convert(Math.floor(num / 10000000))} Crore${num % 10000000 ? ' ' + convert(num % 10000000) : ''}`;
  };

  return `Rupees ${convert(n)} Only`;
}

export default function PosReceiptMakerPage() {
  const [profile, setProfile] = useState<ShopProfile>(DEFAULT_PROFILE);
  const [savedNotice, setSavedNotice] = useState(false);

  const [billNo, setBillNo] = useState<string>('43001');
  const [billTitle, setBillTitle] = useState<string>('Invoice');
  const [enableTax, setEnableTax] = useState<boolean>(false);
  const [tableNo, setTableNo] = useState<string>('');
  const [billDateTime, setBillDateTime] = useState<string>('');
  const [taxInclusive, setTaxInclusive] = useState<boolean>(true);
  const [discount, setDiscount] = useState<number>(0);
  const [received, setReceived] = useState<number>(500);
  const [items, setItems] = useState<PosItem[]>(DEFAULT_ITEMS);

  const [paperPreset, setPaperPreset] = useState<PaperPreset>('80mm');
  const [customMm, setCustomMm] = useState<number>(72);
  const [customFilename, setCustomFilename] = useState<string>('pos-bill-43001');
  const [billHistory, setBillHistory] = useState<SavedBillSnapshot[]>([]);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [showPreview, setShowPreview] = useState<boolean>(true);

  useEffect(() => {
    setBillDateTime(formatNowDateTime());
    const clockTimer = window.setInterval(() => {
      setBillDateTime(formatNowDateTime());
    }, 30_000);

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setProfile((prev) => ({ ...prev, ...parsed }));
      }
      const savedBillNo = localStorage.getItem(BILL_NO_STORAGE_KEY);
      if (savedBillNo) {
        setBillNo(savedBillNo);
        setCustomFilename(`pos-bill-${savedBillNo}`);
      }
      const rawHistory = localStorage.getItem(BILL_HISTORY_KEY);
      if (rawHistory) {
        const parsedHist = JSON.parse(rawHistory);
        if (Array.isArray(parsedHist)) setBillHistory(parsedHist);
      }
    } catch (_) {}

    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMaximized) setIsMaximized(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMaximized]);

  const saveShopProfile = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } catch (_) {}
  };

  const paperWidthMm =
    paperPreset === '58mm'
      ? 58
      : paperPreset === '76mm'
      ? 76
      : paperPreset === '80mm'
      ? 80
      : paperPreset === '104mm'
      ? 104
      : paperPreset === '112mm'
      ? 112
      : paperPreset === 'a5'
      ? 148
      : paperPreset === 'a4'
      ? 210
      : Math.max(48, Math.min(250, customMm));

  const totals = useMemo(() => {
    let totalQty = 0;
    let netAmount = 0;
    let totalCgst = 0;
    let totalSgst = 0;

    let totalItemDiscount = 0;
    const slabMap = new Map<number, { saleValue: number; cgst: number; sgst: number }>();

    items.forEach((it) => {
      const rawGross = Math.max(0, it.price) * Math.max(0, it.qty);
      const discPct = Math.max(0, Math.min(100, it.discountPct || 0));
      const itemDiscAmt = (rawGross * discPct) / 100;
      totalItemDiscount += itemDiscAmt;
      const lineGross = Math.max(0, rawGross - itemDiscAmt);
      totalQty += Math.max(0, it.qty);
      const rate = enableTax ? Math.max(0, it.gstPct) : 0;

      let saleVal = lineGross;
      let taxVal = 0;
      if (enableTax && taxInclusive && rate > 0) {
        saleVal = lineGross / (1 + rate / 100);
        taxVal = lineGross - saleVal;
      } else if (enableTax && !taxInclusive && rate > 0) {
        taxVal = (lineGross * rate) / 100;
      }

      const halfTax = taxVal / 2;
      netAmount += enableTax && !taxInclusive ? lineGross + taxVal : lineGross;
      totalCgst += halfTax;
      totalSgst += halfTax;

      if (enableTax) {
        const prev = slabMap.get(rate) || { saleValue: 0, cgst: 0, sgst: 0 };
        prev.saleValue += saleVal;
        prev.cgst += halfTax;
        prev.sgst += halfTax;
        slabMap.set(rate, prev);
      }
    });

    const totalDiscountShown = totalItemDiscount + Math.max(0, discount);
    const grandTotal = Math.max(0, netAmount - Math.max(0, discount));
    const returnAmt = Math.max(0, received - grandTotal);
    const slabs = Array.from(slabMap.entries()).sort((a, b) => a[0] - b[0]);

    return { totalQty, netAmount, totalItemDiscount, totalDiscountShown, totalCgst, totalSgst, grandTotal, returnAmt, slabs };
  }, [items, enableTax, taxInclusive, discount, received]);

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `${Date.now()}`, name: 'New Item', price: 50, qty: 1, gstPct: 5 },
    ]);
  };

  const saveCurrentBillToHistory = () => {
    const snap: SavedBillSnapshot = {
      billNo,
      billTitle,
      enableTax,
      tableNo,
      billDateTime,
      items: items.map((i) => ({ ...i })),
      discount,
      received,
      grandTotal: totals.grandTotal,
    };
    setBillHistory((prev) => {
      const filtered = prev.filter((b) => b.billNo !== billNo);
      const next = [snap, ...filtered].slice(0, 20);
      try {
        localStorage.setItem(BILL_HISTORY_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  const loadBillFromHistory = (targetBillNo: string) => {
    const found = billHistory.find((b) => b.billNo === targetBillNo);
    if (!found) return;
    setBillNo(found.billNo);
    setBillTitle(found.billTitle);
    setEnableTax(found.enableTax);
    setTableNo(found.tableNo);
    setBillDateTime(found.billDateTime);
    setItems(found.items.map((i) => ({ ...i })));
    setDiscount(found.discount);
    setReceived(found.received);
    setCustomFilename(`pos-bill-${found.billNo}`);
  };

  const handlePrint = () => {
    saveCurrentBillToHistory();
    window.print();
  };

  const handleNewBill = () => {
    saveCurrentBillToHistory();
    const nextNum = (Number(billNo) || 43000) + 1;
    const nextStr = String(nextNum);
    setBillNo(nextStr);
    setBillDateTime(formatNowDateTime());
    setCustomFilename(`pos-bill-${nextStr}`);
    try {
      localStorage.setItem(BILL_NO_STORAGE_KEY, nextStr);
    } catch (_) {}
    setItems([{ id: `${Date.now()}`, name: '', price: 0, qty: 1, gstPct: 5 }]);
    setDiscount(0);
    setReceived(0);
  };

  const handleDownloadPdf = async () => {
    const doc = await PDFDocument.create();
    const ptPerMm = 2.83465;
    const wPt = paperWidthMm * ptPerMm;
    const estHeightPt = Math.max(320, 250 + items.length * 16 + totals.slabs.length * 14);
    const page = doc.addPage([wPt, estHeightPt]);

    const fontReg = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

    const isCompact = paperWidthMm <= 62;
    const pad = isCompact ? 10 : 14;
    const baseSize = isCompact ? 7.5 : paperWidthMm <= 85 ? 8.5 : 10;
    let y = estHeightPt - pad - 10;

    const drawCentered = (txt: string, size: number, bold = false) => {
      if (!txt.trim()) return;
      const f = bold ? fontBold : fontReg;
      const tw = f.widthOfTextAtSize(txt, size);
      page.drawText(txt, {
        x: Math.max(pad, (wPt - tw) / 2),
        y,
        size,
        font: f,
        color: rgb(0.08, 0.08, 0.08),
      });
      y -= size + 3;
    };

    const drawLR = (left: string, right: string, size = baseSize, bold = false) => {
      const f = bold ? fontBold : fontReg;
      page.drawText(left, { x: pad, y, size, font: f, color: rgb(0.08, 0.08, 0.08) });
      const rw = f.widthOfTextAtSize(right, size);
      page.drawText(right, { x: Math.max(pad, wPt - pad - rw), y, size, font: f, color: rgb(0.08, 0.08, 0.08) });
      y -= size + 3.5;
    };

    const drawLine = () => {
      page.drawLine({
        start: { x: pad, y: y + 2 },
        end: { x: wPt - pad, y: y + 2 },
        thickness: 0.6,
        color: rgb(0.3, 0.3, 0.3),
      });
      y -= 6;
    };

    drawCentered(profile.shopName || 'Shop Name', baseSize + 3, true);
    drawCentered(profile.subtitle, baseSize, false);
    drawCentered(profile.address, baseSize - 0.5, false);
    if (enableTax && profile.gstin) drawCentered(`GST: ${profile.gstin}`, baseSize - 0.5, false);
    if (profile.phone) {
      const fullPhone = profile.countryCode ? `${profile.countryCode} ${profile.phone}` : profile.phone;
      drawCentered(`Mob: ${fullPhone}`, baseSize - 0.5, false);
    }
    if (profile.website) drawCentered(profile.website, baseSize - 0.5, false);
    drawLine();

    drawLR(billTitle.toUpperCase(), `Bill No: ${billNo}`, baseSize, true);
    drawLR(`Date: ${billDateTime}`, tableNo ? `Table: ${tableNo}` : '', baseSize - 0.5, false);
    drawLine();

    drawLR('Description', 'Price  Qty  Amt', baseSize - 0.5, true);
    items.forEach((it) => {
      const rawGross = it.price * it.qty;
      const discPct = Math.max(0, Math.min(100, it.discountPct || 0));
      const amt = (rawGross * (1 - discPct / 100)).toFixed(2);
      const name = `${(it.name || 'Item').slice(0, isCompact ? 13 : 20)}${discPct > 0 ? ` (-${discPct}%)` : ''}`;
      drawLR(name, `${it.price.toFixed(0)} x${it.qty}  ${amt}`, baseSize - 0.5, false);
    });
    drawLine();

    drawLR('Net Amount', totals.netAmount.toFixed(2), baseSize, false);
    if (totals.totalDiscountShown > 0) drawLR('Discount', `-${totals.totalDiscountShown.toFixed(2)}`, baseSize, false);
    if (enableTax) {
      drawLR('CGST', totals.totalCgst.toFixed(2), baseSize - 0.5, false);
      drawLR('SGST', totals.totalSgst.toFixed(2), baseSize - 0.5, false);
    }
    drawLR(`Total (Qty: ${totals.totalQty})`, totals.grandTotal.toFixed(2), baseSize + 1.5, true);
    drawCentered(numberToWordsInr(totals.grandTotal), baseSize - 1, false);
    drawLine();

    if (enableTax && totals.slabs.length > 0) {
      drawLR('GST %   Sale Value', 'CGST    SGST', baseSize - 1, true);
      totals.slabs.forEach(([rate, s]) => {
        drawLR(
          `${rate.toFixed(2)}%   ${s.saleValue.toFixed(2)}`,
          `${s.cgst.toFixed(2)}   ${s.sgst.toFixed(2)}`,
          baseSize - 1,
          false
        );
      });
      drawLine();
    }
    drawLR(`Received: ${received.toFixed(2)}`, `Return: ${totals.returnAmt.toFixed(2)}`, baseSize - 0.5, false);
    if (profile.cashier) drawCentered(`By: ${profile.cashier}`, baseSize - 1, false);
    if (profile.footerNote) drawCentered(profile.footerNote, baseSize - 0.5, true);

    const bytes = await doc.save();
    const outBuf = new ArrayBuffer(bytes.length);
    new Uint8Array(outBuf).set(bytes);
    const blob = new Blob([outBuf], { type: 'application/pdf' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `${(customFilename || `pos-bill-${billNo}`).trim()}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #pos-receipt-print-area, #pos-receipt-print-area * { visibility: visible !important; }
          #pos-receipt-print-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: ${paperWidthMm}mm !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          @page {
            size: ${paperWidthMm}mm auto;
            margin: 2mm;
          }
        }
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 mb-5 print:hidden">
        <BackToToolsLink />
        <ShareToolButton toolName="POS Receipt & Thermal Bill Maker" slug="pos-receipt-maker" />
      </div>

      <div className="text-center max-w-2xl mx-auto mb-7 print:hidden">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold mb-3">
          <Receipt className="w-3.5 h-3.5" />
          <span>58mm &amp; 80mm Thermal • A5 / A4 • Saved Shop Profile</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          POS Receipt &amp; Thermal Bill Maker
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-2">
          Simple counter billing for local shops, clinics, labs, cafes, salons, and retail stores—optional GST summary, saved business profile, and adaptive thermal printer sizing.
        </p>
      </div>

      <div
        className={
          isMaximized
            ? 'fixed inset-0 z-50 bg-slate-100 overflow-y-auto p-4 sm:p-6'
            : ''
        }
      >
        {isMaximized && (
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 mb-4 print:hidden">
            <span className="text-sm font-extrabold text-slate-900">
              POS Counter Mode — {profile.shopName || 'LocalKit POS'}
            </span>
            <button
              type="button"
              onClick={() => setIsMaximized(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Minimize (Esc)</span>
            </button>
          </div>
        )}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${isMaximized ? 'max-w-7xl mx-auto' : ''}`}>
          {/* Left: Clean Fast Counter Form */}
          <div className={`${showPreview ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-5 print:hidden`}>
            {/* Paper Size Selector */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-bold text-slate-700">
                  Printer / Paper Size
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPreview((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                    title={showPreview ? 'Hide live receipt preview to give form full width' : 'Show live receipt preview'}
                  >
                    {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showPreview ? 'Hide Preview' : 'Show Preview'}</span>
                  </button>
                  {!isMaximized && (
                    <button
                      type="button"
                      onClick={() => setIsMaximized(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                      title="Expand POS workspace full screen"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Maximize</span>
                    </button>
                  )}
                </div>
              </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['58mm', '58mm (2" Mini / Sunmi)'],
                  ['76mm', '76mm (3" Kitchen / U220)'],
                  ['80mm', '80mm (3" Epson / TVS / Star)'],
                  ['104mm', '104mm (4" Zebra / Field)'],
                  ['112mm', '112mm (4.4" Wholesale / Lab)'],
                  ['a5', 'A5 (148mm)'],
                  ['a4', 'A4 (210mm)'],
                  ['custom', 'Custom mm'],
                ] as [PaperPreset, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaperPreset(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    paperPreset === id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {label}
                </button>
              ))}
              {paperPreset === 'custom' && (
                <input
                  type="number"
                  min={48}
                  max={250}
                  value={customMm}
                  onChange={(e) => setCustomMm(Math.max(48, Number(e.target.value) || 72))}
                  aria-label="Custom paper width in mm"
                  className="w-24 px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800"
                />
              )}
            </div>
          </div>

          {/* Shop Details (Saveable) */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Shop / Restaurant Details
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfile(DEFAULT_PROFILE);
                    try {
                      localStorage.removeItem(STORAGE_KEY);
                    } catch (_) {}
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-600"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={saveShopProfile}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                >
                  {savedNotice ? <Check className="w-3 h-3 text-emerald-400" /> : <Save className="w-3 h-3" />}
                  <span>{savedNotice ? 'Saved!' : 'Save Shop Info'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={profile.shopName}
                onChange={(e) => setProfile({ ...profile, shopName: e.target.value })}
                placeholder="Shop / Restaurant Name"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800"
              />
              <input
                type="text"
                value={profile.subtitle}
                onChange={(e) => setProfile({ ...profile, subtitle: e.target.value })}
                placeholder="Subtitle (e.g. Family Restaurant)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800"
              />
              <input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                placeholder="Address"
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800"
              />
              <input
                type="text"
                value={profile.gstin}
                onChange={(e) => setProfile({ ...profile, gstin: e.target.value })}
                placeholder="GSTIN (Optional)"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono font-semibold text-slate-800"
              />
              <div className="flex rounded-xl border border-slate-300 bg-white overflow-hidden">
                <select
                  value={PRESET_COUNTRY_CODES.includes(profile.countryCode) ? profile.countryCode : '__other__'}
                  onChange={(e) => {
                    const v = e.target.value;
                    setProfile({ ...profile, countryCode: v === '__other__' ? '+' : v });
                  }}
                  aria-label="Country code"
                  className="px-2 py-2 bg-slate-100 border-r border-slate-200 text-xs font-bold text-slate-700 shrink-0"
                >
                  <option value="+91">+91 (IN)</option>
                  <option value="+1">+1 (US/CA)</option>
                  <option value="+44">+44 (UK)</option>
                  <option value="+971">+971 (AE)</option>
                  <option value="+61">+61 (AU)</option>
                  <option value="+65">+65 (SG)</option>
                  <option value="+49">+49 (DE)</option>
                  <option value="__other__">Other</option>
                </select>
                {!PRESET_COUNTRY_CODES.includes(profile.countryCode) && (
                  <input
                    type="text"
                    value={profile.countryCode}
                    onChange={(e) => setProfile({ ...profile, countryCode: e.target.value })}
                    placeholder="+Code"
                    aria-label="Custom country code"
                    className="w-16 px-2 py-2 border-r border-slate-200 text-xs font-bold text-slate-800 focus:outline-none"
                  />
                )}
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  placeholder="Phone number"
                  aria-label="Phone number"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={profile.website}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                placeholder="Website (Optional, e.g. myshop.com)"
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800"
              />
            </div>
          </div>

          {/* Bill Meta & Tax Mode */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Receipt Header</label>
              <select
                value={billTitle}
                onChange={(e) => setBillTitle(e.target.value)}
                aria-label="Receipt header title"
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value="Invoice">Invoice</option>
                <option value="Tax Invoice">Tax Invoice</option>
                <option value="Bill / Receipt">Bill / Receipt</option>
                <option value="Cash Memo">Cash Memo</option>
                <option value="Order Slip">Order Slip</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Bill No.</label>
              <input
                type="text"
                value={billNo}
                onChange={(e) => {
                  setBillNo(e.target.value);
                  setCustomFilename(`pos-bill-${e.target.value || 'receipt'}`);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Token / Table / Ref</label>
              <input
                type="text"
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                placeholder="Optional"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Cashier / Counter</label>
              <input
                type="text"
                value={profile.cashier}
                onChange={(e) => setProfile({ ...profile, cashier: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={enableTax}
                onChange={(e) => {
                  const next = e.target.checked;
                  setEnableTax(next);
                  if (!next && billTitle === 'Tax Invoice') setBillTitle('Invoice');
                  if (next && billTitle === 'Invoice') setBillTitle('Tax Invoice');
                }}
                className="w-4 h-4 text-indigo-600 rounded"
              />
              <span className="text-xs font-bold text-slate-700">Include GST / Tax Summary</span>
            </label>
            {enableTax && (
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={taxInclusive}
                  onChange={(e) => setTaxInclusive(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <span className="text-xs font-bold text-slate-700">Prices Include GST</span>
              </label>
            )}
          </div>

          {/* Line Items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Bill Items ({items.length})
              </span>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200"
                >
                  <input
                    type="text"
                    value={it.name}
                    onChange={(e) =>
                      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder="Item name"
                    className={`col-span-12 ${enableTax ? 'sm:col-span-5' : 'sm:col-span-7'} px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800`}
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.price}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === it.id ? { ...x, price: Number(e.target.value) || 0 } : x))
                      )
                    }
                    aria-label="Item price"
                    className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === it.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))
                      )
                    }
                    aria-label="Item quantity"
                    className="col-span-3 sm:col-span-1 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={it.discountPct || 0}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === it.id
                            ? { ...x, discountPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }
                            : x
                        )
                      )
                    }
                    title="Item Discount %"
                    placeholder="Disc%"
                    aria-label="Item discount percentage"
                    className="col-span-3 sm:col-span-1 px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                  />
                  {enableTax && (
                    <select
                      value={it.gstPct}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === it.id ? { ...x, gstPct: Number(e.target.value) } : x))
                        )
                      }
                      aria-label="GST percentage"
                      className="col-span-2 sm:col-span-2 px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                    >
                      <option value={0}>0% GST</option>
                      <option value={5}>5% GST</option>
                      <option value={12}>12% GST</option>
                      <option value={18}>18% GST</option>
                      <option value={28}>28% GST</option>
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                    aria-label="Delete item"
                    className="col-span-2 sm:col-span-1 p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Discount & Cash Tendered */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Discount (₹)</label>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Cash / UPI Received (₹)</label>
              <input
                type="number"
                min={0}
                value={received}
                onChange={(e) => setReceived(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Footer Note</label>
              <input
                type="text"
                value={profile.footerNote}
                onChange={(e) => setProfile({ ...profile, footerNote: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <FilenameInput
              value={customFilename}
              onChange={setCustomFilename}
              extension="pdf"
            />
            <div className="flex flex-wrap gap-2">
              {billHistory.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) loadBillFromHistory(e.target.value);
                  }}
                  aria-label="Jump to previous bill"
                  className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                >
                  <option value="">Previous Bills ({billHistory.length})</option>
                  {billHistory.map((b) => (
                    <option key={b.billNo} value={b.billNo}>
                      #{b.billNo} — ₹{b.grandTotal.toFixed(0)} ({b.billDateTime.split(' ')[0]})
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleNewBill}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Next Bill</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4" />
                <span>Print ({paperWidthMm}mm)</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Save PDF ({paperWidthMm}mm)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Adaptive Live Thermal / Paper Receipt Preview */}
        <div className={`${showPreview ? 'lg:col-span-5 flex' : 'hidden print:flex'} flex-col items-center bg-slate-100 rounded-2xl border border-slate-200 p-4 sm:p-6 overflow-x-auto`}>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3 print:hidden">
            Live {paperWidthMm}mm Print Preview
          </p>

          <div
            id="pos-receipt-print-area"
            style={{ width: `${Math.min(440, Math.max(220, paperWidthMm * 3.78))}px` }}
            className={`bg-white text-slate-900 shadow-lg border border-slate-200 p-4 font-mono leading-snug ${
              paperWidthMm <= 62 ? 'text-[10px]' : paperWidthMm <= 85 ? 'text-[11px]' : 'text-xs'
            }`}
          >
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
              <p className="font-extrabold text-sm tracking-tight">{profile.shopName || 'Shop Name'}</p>
              {profile.subtitle && <p className="font-semibold">{profile.subtitle}</p>}
              {profile.address && <p className="text-[10px] text-slate-700">{profile.address}</p>}
              {enableTax && profile.gstin && <p className="text-[10px] font-semibold">GST: {profile.gstin}</p>}
              {profile.phone && (
                <p className="text-[10px]">
                  Mob: {profile.countryCode ? `${profile.countryCode} ` : ''}{profile.phone}
                </p>
              )}
              {profile.website && <p className="text-[10px]">{profile.website}</p>}
            </div>

            {/* Invoice Banner */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="bg-slate-900 text-white font-bold px-2 py-0.5 text-[10px]">
                {billTitle}
              </span>
              <span className="font-bold">Bill No. {billNo}</span>
            </div>
            <div className="flex justify-between text-[10px] border-b border-dashed border-slate-400 pb-2 mb-2">
              <span>Date: {billDateTime}</span>
              {tableNo && <span className="font-bold">Table: {tableNo}</span>}
            </div>

            {/* Items Table */}
            <table className="w-full border-collapse mb-2">
              <thead>
                <tr className="border-b border-dashed border-slate-400 text-left font-bold">
                  <th className="py-1">Description</th>
                  <th className="py-1 text-right">Price</th>
                  <th className="py-1 text-right">Qty</th>
                  <th className="py-1 text-right">Amt</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const discPct = Math.max(0, Math.min(100, it.discountPct || 0));
                  const lineNet = it.price * it.qty * (1 - discPct / 100);
                  return (
                    <tr key={it.id} className="align-top">
                      <td className="py-0.5 pr-1">
                        {it.name || 'Item'}
                        {discPct > 0 && <span className="text-[9px] text-slate-600"> (-{discPct}%)</span>}
                      </td>
                      <td className="py-0.5 text-right">{it.price.toFixed(0)}</td>
                      <td className="py-0.5 text-right">{it.qty}</td>
                      <td className="py-0.5 text-right font-bold">{lineNet.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Totals */}
            <div className="border-t border-dashed border-slate-400 pt-1.5 space-y-0.5">
              <div className="flex justify-between">
                <span>Net Amount</span>
                <span className="font-bold">{totals.netAmount.toFixed(2)}</span>
              </div>
              {totals.totalDiscountShown > 0 && (
                <div className="flex justify-between">
                  <span>Dis Amount</span>
                  <span>-{totals.totalDiscountShown.toFixed(2)}</span>
                </div>
              )}
              {enableTax && (
                <>
                  <div className="flex justify-between text-[10px]">
                    <span>CGST</span>
                    <span>{totals.totalCgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span>SGST</span>
                    <span>{totals.totalSgst.toFixed(2)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between border-t border-b border-dashed border-slate-400 py-1.5 my-1 font-extrabold text-xs">
                <span>
                  Qty: <span className="bg-slate-900 text-white px-1.5 py-0.5">{totals.totalQty}</span> Total
                </span>
                <span>{totals.grandTotal.toFixed(2)}</span>
              </div>
              <p className="text-[10px] italic">{numberToWordsInr(totals.grandTotal)}</p>
            </div>

            {/* GST Summary */}
            {enableTax && (
              <div className="border-t border-dashed border-slate-400 mt-2 pt-1.5">
                <p className="font-bold text-[10px] mb-1">GST Summary :</p>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="text-left border-b border-slate-300">
                      <th>GST(%)</th>
                      <th className="text-right">Sale Val</th>
                      <th className="text-right">CGST</th>
                      <th className="text-right">SGST</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.slabs.map(([rate, s]) => (
                      <tr key={rate}>
                        <td>{rate.toFixed(2)}</td>
                        <td className="text-right">{s.saleValue.toFixed(2)}</td>
                        <td className="text-right">{s.cgst.toFixed(2)}</td>
                        <td className="text-right">{s.sgst.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Cash & Footer */}
            <div className="border-t border-dashed border-slate-400 mt-2 pt-1.5 text-[10px] space-y-1">
              <div className="flex justify-between font-bold">
                <span>Received: {received.toFixed(2)}</span>
                <span>Return: {totals.returnAmt.toFixed(2)}</span>
              </div>
              {profile.cashier && <p className="text-center">Bill Generated By: {profile.cashier}</p>}
              {profile.footerNote && <p className="text-center font-bold pt-1">{profile.footerNote}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 mt-4 print:hidden">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>100% browser billing • Shop details saved locally</span>
          </div>
        </div>
      </div>
      </div>

      <div className="my-8 print:hidden">
        <AdBanner slot="in-tool" />
      </div>

      <div className="print:hidden">
        <ToolFaqSection faqs={FAQS} />
      </div>
    </div>
  );
}
