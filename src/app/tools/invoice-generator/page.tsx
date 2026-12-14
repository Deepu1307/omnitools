'use client';

import React, { useState, useEffect, useRef } from 'react';
import BackToToolsLink from '@/components/BackToToolsLink';
import ShareToolButton from '@/components/ShareToolButton';
import AdBanner from '@/components/AdBanner';
import ToolFaqSection from '@/components/ToolFaqSection';
import OutputPreviewModal, { FilenameInput } from '@/components/OutputPreviewModal';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  Receipt,
  Plus,
  Trash2,
  Printer,
  Download,
  Eye,
  Save,
  BookmarkCheck,
  Upload,
  X,
  Check,
  Sliders,
  QrCode,
  Copy,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';

interface LineItem {
  id: string;
  description: string;
  sku: string;
  quantity: number;
  unit: string;
  price: number;
}

type PaperSizeId =
  | 'a4'
  | 'letter'
  | 'legal'
  | 'a3'
  | 'a5'
  | 'b5'
  | 'halfletter'
  | 'executive'
  | 'thermal80'
  | 'thermal58'
  | 'custom';
type PaperUnit = 'mm' | 'in';
type Orientation = 'portrait' | 'landscape';
type DocType = 'INVOICE' | 'TAX INVOICE' | 'PROFORMA INVOICE' | 'QUOTATION' | 'RECEIPT';
type StatusStamp = 'none' | 'PAID' | 'PARTIAL' | 'CREDIT / DEBT' | 'UNPAID' | 'OVERDUE';
type PaymentMethod =
  | 'UPI / Instant Transfer'
  | 'Cash'
  | 'Card (Debit / Credit)'
  | 'Bank Transfer / NEFT'
  | 'Cheque'
  | 'Credit / Debt (Udhar)'
  | 'Split (Cash + Online)';
type SettlementMode = 'full' | 'partial' | 'debt';

interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  taxId: string;
  address: string;
  logoDataUrl: string | null;
  bankDetails: string;
  upiId: string;
  signatoryName: string;
  currency: string;
  taxLabel: string;
  taxRate: number;
  accentColor: string;
}

interface ClientProfile {
  id: string;
  name: string;
  email: string;
  taxId: string;
  address: string;
}

const PAPER_SPECS: Record<
  PaperSizeId,
  {
    label: string;
    short: string;
    cssSize: string;
    maxWidthClass: string;
    ptWidth: number;
    ptHeight: number;
  }
> = {
  a4: {
    label: 'A4 (210 × 297 mm)',
    short: 'A4',
    cssSize: 'A4',
    maxWidthClass: 'max-w-4xl',
    ptWidth: 595.28,
    ptHeight: 841.89,
  },
  letter: {
    label: 'US Letter (8.5 × 11 in)',
    short: 'Letter',
    cssSize: 'letter',
    maxWidthClass: 'max-w-4xl',
    ptWidth: 612,
    ptHeight: 792,
  },
  legal: {
    label: 'US Legal (8.5 × 14 in)',
    short: 'Legal',
    cssSize: 'legal',
    maxWidthClass: 'max-w-4xl',
    ptWidth: 612,
    ptHeight: 1008,
  },
  a3: {
    label: 'A3 Ledger (297 × 420 mm)',
    short: 'A3',
    cssSize: 'A3',
    maxWidthClass: 'max-w-5xl',
    ptWidth: 841.89,
    ptHeight: 1190.55,
  },
  a5: {
    label: 'A5 Compact (148 × 210 mm)',
    short: 'A5',
    cssSize: 'A5',
    maxWidthClass: 'max-w-2xl',
    ptWidth: 419.53,
    ptHeight: 595.28,
  },
  b5: {
    label: 'B5 Statement (176 × 250 mm)',
    short: 'B5',
    cssSize: 'B5',
    maxWidthClass: 'max-w-3xl',
    ptWidth: 498.9,
    ptHeight: 708.66,
  },
  halfletter: {
    label: 'Half Letter / Statement (5.5 × 8.5 in)',
    short: 'Half Letter',
    cssSize: '5.5in 8.5in',
    maxWidthClass: 'max-w-2xl',
    ptWidth: 396,
    ptHeight: 612,
  },
  executive: {
    label: 'Executive (7.25 × 10.5 in)',
    short: 'Executive',
    cssSize: '7.25in 10.5in',
    maxWidthClass: 'max-w-3xl',
    ptWidth: 522,
    ptHeight: 756,
  },
  thermal80: {
    label: '80mm POS Receipt Roll',
    short: '80mm POS',
    cssSize: '80mm 210mm',
    maxWidthClass: 'max-w-md',
    ptWidth: 226.77,
    ptHeight: 620,
  },
  thermal58: {
    label: '58mm Mini POS Roll',
    short: '58mm POS',
    cssSize: '58mm 200mm',
    maxWidthClass: 'max-w-sm',
    ptWidth: 164.41,
    ptHeight: 580,
  },
  custom: {
    label: 'Custom Size (mm / in)',
    short: 'Custom',
    cssSize: '210mm 297mm',
    maxWidthClass: 'max-w-4xl',
    ptWidth: 595.28,
    ptHeight: 841.89,
  },
};

const ACCENT_PRESETS = [
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Obsidian', hex: '#0f172a' },
  { name: 'Sky', hex: '#0284c7' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Rose', hex: '#e11d48' },
];

const CURRENCY_OPTIONS = [
  { value: '₹', label: 'INR (₹)' },
  { value: '$', label: 'USD ($)' },
  { value: '€', label: 'EUR (€)' },
  { value: '£', label: 'GBP (£)' },
  { value: 'AED ', label: 'AED (د.إ)' },
  { value: 'SAR ', label: 'SAR (﷼)' },
  { value: 'C$', label: 'CAD (C$)' },
  { value: 'A$', label: 'AUD (A$)' },
  { value: 'S$', label: 'SGD (S$)' },
  { value: '¥', label: 'JPY (¥)' },
];

const INVOICE_FAQS = [
  {
    q: 'Can I save my company logo, GSTIN, and address so I do not retype them every time?',
    a: 'Yes. Click Save Business Profile to store one or multiple business profiles (logo, GSTIN/Tax ID, address, bank/UPI details, default tax rate, and brand color) locally inside your browser.',
  },
  {
    q: 'Which paper sizes and PDF export options are supported?',
    a: 'Switch between A4 (210×297 mm), US Letter (8.5×11 in), A5 Compact, and 80mm POS Receipt in Portrait or Landscape. You can preview the generated PDF before downloading with a custom filename.',
  },
  {
    q: 'How does the UPI / Payment QR code on the invoice work?',
    a: 'Enter your UPI ID (e.g. business@upi) or payment link to automatically embed a crisp scannable QR code on the invoice & exported PDF, pre-filled with the final balance due.',
  },
  {
    q: 'Are invoices, client contacts, or tax numbers uploaded to any server?',
    a: 'Never. Saved business profiles, client records, QR codes, and PDF generation run 100% locally in your browser memory and localStorage.',
  },
];

const BIZ_PROFILES_KEY = 'localkit_invoice_biz_profiles_v2';
const ACTIVE_BIZ_KEY = 'localkit_invoice_active_biz_v2';
const CLIENT_PROFILES_KEY = 'localkit_invoice_client_profiles_v2';

const getLocalDateString = (offsetDays = 0) => {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function hexToRgbUnit(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.31, 0.27, 0.9];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function pdfSafeText(text: string): string {
  return String(text || '')
    .replace(/₹/g, 'Rs. ')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/¥/g, 'JPY ')
    .replace(/×/g, 'x')
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export default function InvoiceGeneratorPage() {
  // Paper & Styling Studio
  const [paperSize, setPaperSize] = useState<PaperSizeId>('a4');
  const [customPaperWidth, setCustomPaperWidth] = useState<number>(180);
  const [customPaperHeight, setCustomPaperHeight] = useState<number>(250);
  const [customPaperUnit, setCustomPaperUnit] = useState<PaperUnit>('mm');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [docType, setDocType] = useState<DocType>('TAX INVOICE');
  const [accentColor, setAccentColor] = useState<string>('#4f46e5');
  const [statusStamp, setStatusStamp] = useState<StatusStamp>('none');
  const [showStudioDrawer, setShowStudioDrawer] = useState<boolean>(true);

  // Field toggles
  const [showLogo, setShowLogo] = useState<boolean>(true);
  const [showSkuCol, setShowSkuCol] = useState<boolean>(false);
  const [showPaymentQr, setShowPaymentQr] = useState<boolean>(true);
  const [showSignature, setShowSignature] = useState<boolean>(true);

  // Invoice Meta
  const [currency, setCurrency] = useState<string>('₹');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('INV-2026-001');
  const [invoiceDate, setInvoiceDate] = useState<string>(getLocalDateString(0));
  const [dueDate, setDueDate] = useState<string>(getLocalDateString(14));
  const [paymentTerms, setPaymentTerms] = useState<string>('Net 14 Days');

  // Business Details
  const [businessName, setBusinessName] = useState<string>('Apex Studio & Services');
  const [businessEmail, setBusinessEmail] = useState<string>('contact@apexstudio.com');
  const [businessPhone, setBusinessPhone] = useState<string>('+91 98765 43210');
  const [businessTaxId, setBusinessTaxId] = useState<string>('GSTIN: 27AABCU9603R1ZM');
  const [businessAddress, setBusinessAddress] = useState<string>(
    '124 Market Street, Suite 400\nMumbai, MH 400001'
  );
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [bankDetails, setBankDetails] = useState<string>(
    'Bank: HDFC Bank • A/C: 50200012345678 • IFSC: HDFC0000123\nUPI: apexstudio@okhdfcbank'
  );
  const [upiId, setUpiId] = useState<string>('apexstudio@okhdfcbank');
  const [signatoryName, setSignatoryName] = useState<string>('Authorized Signatory');

  // Client Details
  const [clientName, setClientName] = useState<string>('Acme Corp India Pvt Ltd');
  const [clientEmail, setClientEmail] = useState<string>('billing@acmecorp.com');
  const [clientTaxId, setClientTaxId] = useState<string>('');
  const [clientAddress, setClientAddress] = useState<string>(
    '500 Enterprise Way, Whitefield\nBengaluru, KA 560066'
  );

  // Line Items & Adjustments
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: 'Brand Identity & Web Design', sku: 'SRV-101', quantity: 1, unit: 'project', price: 15000 },
    { id: '2', description: 'Cloud Infrastructure Maintenance', sku: 'CLD-204', quantity: 2, unit: 'months', price: 4500 },
  ]);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxLabel, setTaxLabel] = useState<string>('GST');
  const [taxRate, setTaxRate] = useState<number>(18);
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [previousDebt, setPreviousDebt] = useState<number>(0);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI / Instant Transfer');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [settlementMode, setSettlementMode] = useState<SettlementMode>('debt');
  const [notes, setNotes] = useState<string>(
    'Thank you for your business! Please quote Invoice # during bank or UPI transfer.'
  );

  // Saved Profiles & Modals
  const [savedBusinesses, setSavedBusinesses] = useState<BusinessProfile[]>([]);
  const [savedClients, setSavedClients] = useState<ClientProfile[]>([]);
  const [saveToast, setSaveToast] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [outputFilename, setOutputFilename] = useState<string>('INV-2026-001-Acme-Corp');
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Load saved business & client profiles on mount
  useEffect(() => {
    try {
      const rawBiz = localStorage.getItem(BIZ_PROFILES_KEY);
      const bizList: BusinessProfile[] = rawBiz ? JSON.parse(rawBiz) : [];
      setSavedBusinesses(bizList);

      const activeId = localStorage.getItem(ACTIVE_BIZ_KEY);
      const toLoad = bizList.find((b) => b.id === activeId) || bizList[0];
      if (toLoad) {
        applyBusinessProfile(toLoad);
      }

      const rawClients = localStorage.getItem(CLIENT_PROFILES_KEY);
      if (rawClients) setSavedClients(JSON.parse(rawClients));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Financial math
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.price) || 0),
    0
  );
  const safeDiscount = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === 'percent' ? (subtotal * Math.min(100, safeDiscount)) / 100 : Math.min(subtotal, safeDiscount);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const taxAmount = (taxableAmount * safeTaxRate) / 100;
  const safeShipping = Math.max(0, Number(shippingFee) || 0);
  const safePreviousDebt = Math.max(0, Number(previousDebt) || 0);
  const grandTotal = taxableAmount + taxAmount + safeShipping;
  const netPayableTotal = grandTotal + safePreviousDebt;
  const safePaid = Math.max(0, Number(amountPaid) || 0);
  const balanceDue = Math.max(0, netPayableTotal - safePaid);

  const handleApplySettlement = (mode: SettlementMode) => {
    setSettlementMode(mode);
    if (mode === 'full') {
      setAmountPaid(Number(netPayableTotal.toFixed(2)));
      setStatusStamp('PAID');
      if (paymentMethod === 'Credit / Debt (Udhar)') {
        setPaymentMethod('Cash');
      }
    } else if (mode === 'debt') {
      setAmountPaid(0);
      setStatusStamp('CREDIT / DEBT');
      setPaymentMethod('Credit / Debt (Udhar)');
    } else {
      setStatusStamp('PARTIAL');
      if (amountPaid === 0 || amountPaid >= netPayableTotal) {
        setAmountPaid(Number((netPayableTotal * 0.5).toFixed(2)));
      }
    }
  };

  // Auto-update suggested filename when Invoice # or Client Name changes
  useEffect(() => {
    const cleanInv = (invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9-_]+/g, '-');
    const cleanClient = (clientName || 'client')
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .join('-')
      .replace(/[^a-zA-Z0-9-_]+/g, '');
    setOutputFilename(cleanClient ? `${cleanInv}-${cleanClient}` : cleanInv);
  }, [invoiceNumber, clientName]);

  // Generate UPI / Payment QR Code when enabled
  useEffect(() => {
    if (!showPaymentQr || !upiId.trim()) {
      setQrDataUrl('');
      return;
    }
    const val = upiId.trim();
    const payload = val.startsWith('http')
      ? val
      : `upi://pay?pa=${encodeURIComponent(val)}&pn=${encodeURIComponent(businessName || 'Business')}&am=${balanceDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent(invoiceNumber)}`;
    QRCode.toDataURL(payload, { width: 180, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [showPaymentQr, upiId, businessName, balanceDue, invoiceNumber]);

  const showFlash = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(''), 2400);
  };

  const applyBusinessProfile = (p: BusinessProfile) => {
    setBusinessName(p.name);
    setBusinessEmail(p.email);
    setBusinessPhone(p.phone);
    setBusinessTaxId(p.taxId);
    setBusinessAddress(p.address);
    setLogoDataUrl(p.logoDataUrl);
    setBankDetails(p.bankDetails);
    setUpiId(p.upiId);
    setSignatoryName(p.signatoryName);
    setCurrency(p.currency || '₹');
    setTaxLabel(p.taxLabel || 'GST');
    setTaxRate(p.taxRate ?? 18);
    setAccentColor(p.accentColor || '#4f46e5');
    try {
      localStorage.setItem(ACTIVE_BIZ_KEY, p.id);
    } catch {}
  };

  const handleSaveBusinessProfile = () => {
    const cleanName = businessName.trim() || 'My Business';
    const existing = savedBusinesses.find(
      (b) => b.name.toLowerCase() === cleanName.toLowerCase()
    );
    const entry: BusinessProfile = {
      id: existing ? existing.id : `biz-${Date.now()}`,
      name: cleanName,
      email: businessEmail,
      phone: businessPhone,
      taxId: businessTaxId,
      address: businessAddress,
      logoDataUrl,
      bankDetails,
      upiId,
      signatoryName,
      currency,
      taxLabel,
      taxRate: safeTaxRate,
      accentColor,
    };
    const next = existing
      ? savedBusinesses.map((b) => (b.id === existing.id ? entry : b))
      : [entry, ...savedBusinesses].slice(0, 6);
    setSavedBusinesses(next);
    try {
      localStorage.setItem(BIZ_PROFILES_KEY, JSON.stringify(next));
      localStorage.setItem(ACTIVE_BIZ_KEY, entry.id);
    } catch {}
    showFlash(`Saved business profile: ${cleanName}`);
  };

  const handleDeleteBusinessProfile = (id: string) => {
    const next = savedBusinesses.filter((b) => b.id !== id);
    setSavedBusinesses(next);
    try {
      localStorage.setItem(BIZ_PROFILES_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleSaveClientProfile = () => {
    const cleanClient = clientName.trim();
    if (!cleanClient) return;
    const existing = savedClients.find(
      (c) => c.name.toLowerCase() === cleanClient.toLowerCase()
    );
    const entry: ClientProfile = {
      id: existing ? existing.id : `cli-${Date.now()}`,
      name: cleanClient,
      email: clientEmail,
      taxId: clientTaxId,
      address: clientAddress,
    };
    const next = existing
      ? savedClients.map((c) => (c.id === existing.id ? entry : c))
      : [entry, ...savedClients].slice(0, 10);
    setSavedClients(next);
    try {
      localStorage.setItem(CLIENT_PROFILES_KEY, JSON.stringify(next));
    } catch {}
    showFlash(`Saved client: ${cleanClient}`);
  };

  const handleLogoUpload = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      // Compress logo to max 360px wide so localStorage stays lightweight
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 360 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setLogoDataUrl(canvas.toDataURL('image/png'));
          setShowLogo(true);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const incrementInvoiceNo = () => {
    const m = invoiceNumber.match(/^(.*?)(\d+)$/);
    if (!m) {
      setInvoiceNumber(`${invoiceNumber}-002`);
      return;
    }
    const nextNum = String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0');
    setInvoiceNumber(`${m[1]}${nextNum}`);
  };

  const addItem = () => {
    setItems([
      ...items,
      { id: `${Date.now()}-${Math.random()}`, description: 'New Service or Item', sku: '', quantity: 1, unit: 'pcs', price: 0 },
    ]);
  };

  const duplicateItem = (item: LineItem) => {
    setItems([...items, { ...item, id: `${Date.now()}-${Math.random()}` }]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof LineItem, val: string | number) => {
    setItems(items.map((item) => (item.id === id ? { ...item, [field]: val } : item)));
  };

  // Vector PDF Builder via pdf-lib respecting selected Paper Size & Orientation
  const generatePdfUrl = async (): Promise<string> => {
    const spec = PAPER_SPECS[paperSize];
    const unitToPt = customPaperUnit === 'in' ? 72 : 2.83464567;
    const basePtW =
      paperSize === 'custom'
        ? Math.max(140, Math.min(2000, (Number(customPaperWidth) || 210) * unitToPt))
        : spec.ptWidth;
    const basePtH =
      paperSize === 'custom'
        ? Math.max(180, Math.min(2600, (Number(customPaperHeight) || 297) * unitToPt))
        : spec.ptHeight;

    const isRollPaper = paperSize === 'thermal80' || paperSize === 'thermal58';
    const pageW = isRollPaper
      ? basePtW
      : orientation === 'landscape'
      ? basePtH
      : basePtW;
    const pageH = isRollPaper
      ? Math.max(540, 380 + items.length * 24)
      : orientation === 'landscape'
      ? basePtW
      : basePtH;

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([pageW, pageH]);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const [ar, ag, ab] = hexToRgbUnit(accentColor);
    const accent = rgb(ar, ag, ab);
    const dark = rgb(0.06, 0.09, 0.16);
    const muted = rgb(0.39, 0.45, 0.55);
    const lightBg = rgb(0.97, 0.98, 0.99);
    const borderCol = rgb(0.88, 0.9, 0.94);

    const isNarrow = isRollPaper || pageW < 340;
    const margin = isNarrow ? 14 : paperSize === 'a5' || pageW < 450 ? 26 : 38;
    const contentW = pageW - margin * 2;

    // Top accent stripe
    page.drawRectangle({
      x: 0,
      y: pageH - (isNarrow ? 6 : 10),
      width: pageW,
      height: isNarrow ? 6 : 10,
      color: accent,
    });

    let y = pageH - margin - (isNarrow ? 6 : 10);

    // Optional Logo
    let headerTextStartX = margin;
    if (showLogo && logoDataUrl && !isNarrow) {
      try {
        const res = await fetch(logoDataUrl);
        const bytes = await res.arrayBuffer();
        const embeddedLogo = logoDataUrl.includes('image/jpeg')
          ? await pdfDoc.embedJpg(bytes)
          : await pdfDoc.embedPng(bytes);
        const maxH = 42;
        const scale = Math.min(maxH / embeddedLogo.height, 96 / embeddedLogo.width);
        const lw = embeddedLogo.width * scale;
        const lh = embeddedLogo.height * scale;
        page.drawImage(embeddedLogo, {
          x: margin,
          y: y - lh + 10,
          width: lw,
          height: lh,
        });
        headerTextStartX = margin + lw + 12;
      } catch {}
    }

    // Header: Business Name & Doc Type
    page.drawText(pdfSafeText(businessName || 'Business Name'), {
      x: headerTextStartX,
      y,
      size: isNarrow ? 11 : 16,
      font: fontBold,
      color: dark,
    });

    if (!isNarrow) {
      const docW = fontBold.widthOfTextAtSize(docType, 18);
      page.drawText(docType, {
        x: pageW - margin - docW,
        y,
        size: 18,
        font: fontBold,
        color: accent,
      });
    } else {
      y -= 14;
      page.drawText(docType, { x: margin, y, size: 11, font: fontBold, color: accent });
    }

    y -= 15;
    const contactLine = [businessEmail, businessPhone].filter(Boolean).join(' • ');
    if (contactLine) {
      page.drawText(pdfSafeText(contactLine), {
        x: headerTextStartX,
        y,
        size: isNarrow ? 7.5 : 8.5,
        font: fontRegular,
        color: muted,
      });
      y -= 11;
    }
    if (businessTaxId) {
      page.drawText(pdfSafeText(businessTaxId), {
        x: headerTextStartX,
        y,
        size: isNarrow ? 7.5 : 8.5,
        font: fontBold,
        color: dark,
      });
      y -= 11;
    }

    const addrLines = (businessAddress || '').split('\n').slice(0, 3);
    addrLines.forEach((line) => {
      page.drawText(pdfSafeText(line), {
        x: headerTextStartX,
        y,
        size: isNarrow ? 7 : 8.5,
        font: fontRegular,
        color: muted,
      });
      y -= 10;
    });

    // Invoice Meta right column (for standard papers)
    if (!isNarrow) {
      let metaY = pageH - margin - 26;
      const metaRows = [
        ['No:', invoiceNumber],
        ['Date:', invoiceDate],
        ['Due:', dueDate],
        ['Terms:', paymentTerms],
      ];
      metaRows.forEach(([k, v]) => {
        const line = pdfSafeText(`${k} ${v}`);
        const w = fontRegular.widthOfTextAtSize(line, 8.5);
        page.drawText(line, {
          x: pageW - margin - w,
          y: metaY,
          size: 8.5,
          font: fontRegular,
          color: dark,
        });
        metaY -= 12;
      });
      y = Math.min(y, metaY) - 6;
    } else {
      y -= 4;
      page.drawText(pdfSafeText(`# ${invoiceNumber}  |  ${invoiceDate}`), {
        x: margin,
        y,
        size: 7.5,
        font: fontBold,
        color: dark,
      });
      y -= 12;
    }

    // Divider
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageW - margin, y },
      thickness: 1,
      color: borderCol,
    });
    y -= 16;

    // Billed To box
    const boxH = isNarrow ? 46 : 62;
    page.drawRectangle({
      x: margin,
      y: y - boxH + 10,
      width: isNarrow ? contentW : contentW * 0.56,
      height: boxH,
      color: lightBg,
      borderColor: borderCol,
      borderWidth: 0.75,
    });
    page.drawText('BILLED TO:', { x: margin + 10, y: y - 2, size: 7, font: fontBold, color: muted });
    page.drawText(pdfSafeText(clientName || 'Client'), {
      x: margin + 10,
      y: y - 14,
      size: isNarrow ? 9 : 10.5,
      font: fontBold,
      color: dark,
    });
    const clientSub = [clientEmail, clientTaxId].filter(Boolean).join(' • ');
    if (clientSub) {
      page.drawText(pdfSafeText(clientSub), {
        x: margin + 10,
        y: y - 26,
        size: isNarrow ? 7 : 8,
        font: fontRegular,
        color: muted,
      });
    }
    const cAddr = (clientAddress || '').replace(/\n/g, ', ');
    if (cAddr) {
      page.drawText(pdfSafeText(cAddr).slice(0, isNarrow ? 34 : 62), {
        x: margin + 10,
        y: y - 37,
        size: isNarrow ? 7 : 8,
        font: fontRegular,
        color: muted,
      });
    }

    // Status Stamp badge on right if active
    if (statusStamp !== 'none' && !isNarrow) {
      const stampColor =
        statusStamp === 'PAID'
          ? rgb(0.02, 0.59, 0.41)
          : statusStamp === 'OVERDUE'
          ? rgb(0.88, 0.11, 0.28)
          : statusStamp === 'CREDIT / DEBT'
          ? rgb(0.76, 0.25, 0.05)
          : rgb(0.85, 0.47, 0.02);
      const sw = statusStamp.length > 8 ? 106 : 88;
      page.drawRectangle({
        x: pageW - margin - sw,
        y: y - 28,
        width: sw,
        height: 26,
        borderColor: stampColor,
        borderWidth: 1.5,
      });
      const stW = fontBold.widthOfTextAtSize(statusStamp, 10);
      page.drawText(statusStamp, {
        x: pageW - margin - sw + (sw - stW) / 2,
        y: y - 19,
        size: 10,
        font: fontBold,
        color: stampColor,
      });
    }

    y -= boxH + 14;

    // Table Header
    const rowH = isNarrow ? 16 : 20;
    page.drawRectangle({ x: margin, y: y - 4, width: contentW, height: rowH, color: accent });
    const thY = y + 2;
    page.drawText('ITEM / DESCRIPTION', { x: margin + 6, y: thY, size: isNarrow ? 6.5 : 8, font: fontBold, color: rgb(1, 1, 1) });
    if (!isNarrow) {
      page.drawText('QTY', { x: margin + contentW * 0.56, y: thY, size: 8, font: fontBold, color: rgb(1, 1, 1) });
      page.drawText('PRICE', { x: margin + contentW * 0.69, y: thY, size: 8, font: fontBold, color: rgb(1, 1, 1) });
    }
    const totLabel = 'TOTAL';
    const totLW = fontBold.widthOfTextAtSize(totLabel, isNarrow ? 6.5 : 8);
    page.drawText(totLabel, { x: pageW - margin - totLW - 6, y: thY, size: isNarrow ? 6.5 : 8, font: fontBold, color: rgb(1, 1, 1) });

    y -= rowH + 2;

    // Line items
    items.forEach((item, idx) => {
      if (y < 140) return;
      if (idx % 2 === 1) {
        page.drawRectangle({ x: margin, y: y - 4, width: contentW, height: rowH, color: lightBg });
      }
      const label = showSkuCol && item.sku ? `[${item.sku}] ${item.description}` : item.description;
      page.drawText(pdfSafeText(label).slice(0, isNarrow ? 26 : 54), {
        x: margin + 6,
        y: y + 2,
        size: isNarrow ? 7 : 8.5,
        font: fontRegular,
        color: dark,
      });
      if (!isNarrow) {
        page.drawText(pdfSafeText(`${item.quantity} ${item.unit || ''}`.trim()), {
          x: margin + contentW * 0.56,
          y: y + 2,
          size: 8.5,
          font: fontRegular,
          color: dark,
        });
        page.drawText(pdfSafeText(`${currency}${(Number(item.price) || 0).toFixed(2)}`), {
          x: margin + contentW * 0.69,
          y: y + 2,
          size: 8.5,
          font: fontRegular,
          color: dark,
        });
      }
      const lineTotal = pdfSafeText(`${currency}${((Number(item.quantity) || 0) * (Number(item.price) || 0)).toFixed(2)}`);
      const ltW = fontBold.widthOfTextAtSize(lineTotal, isNarrow ? 7 : 8.5);
      page.drawText(lineTotal, {
        x: pageW - margin - ltW - 6,
        y: y + 2,
        size: isNarrow ? 7 : 8.5,
        font: fontBold,
        color: dark,
      });
      y -= rowH;
    });

    y -= 12;
    page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, thickness: 0.75, color: borderCol });
    y -= 16;

    // Totals column on right
    const totColX = isNarrow ? margin : margin + contentW * 0.55;
    const drawSummaryRow = (label: string, val: string, bold = false, highlight = false) => {
      const f = bold ? fontBold : fontRegular;
      const sz = bold ? (isNarrow ? 9 : 11) : isNarrow ? 7.5 : 8.5;
      page.drawText(pdfSafeText(label), { x: totColX, y, size: sz, font: f, color: highlight ? accent : dark });
      const vw = f.widthOfTextAtSize(pdfSafeText(val), sz);
      page.drawText(pdfSafeText(val), { x: pageW - margin - vw, y, size: sz, font: f, color: highlight ? accent : dark });
      y -= bold ? 16 : 13;
    };

    const startTotalsY = y;
    drawSummaryRow('Subtotal:', `${currency}${subtotal.toFixed(2)}`);
    if (discountAmount > 0) {
      drawSummaryRow(
        discountType === 'percent' ? `Discount (${safeDiscount}%):` : 'Discount:',
        `-${currency}${discountAmount.toFixed(2)}`
      );
    }
    if (safeTaxRate > 0) {
      drawSummaryRow(`${taxLabel} (${safeTaxRate}%):`, `+${currency}${taxAmount.toFixed(2)}`);
    }
    if (safeShipping > 0) {
      drawSummaryRow('Shipping / Fee:', `+${currency}${safeShipping.toFixed(2)}`);
    }
    drawSummaryRow('Current Invoice:', `${currency}${grandTotal.toFixed(2)}`, true, safePreviousDebt === 0 && safePaid === 0);
    if (safePreviousDebt > 0) {
      drawSummaryRow('Previous Debt / Dues:', `+${currency}${safePreviousDebt.toFixed(2)}`);
      drawSummaryRow('Net Payable:', `${currency}${netPayableTotal.toFixed(2)}`, true, false);
    }
    if (safePaid > 0) {
      drawSummaryRow(`Paid (${paymentMethod.split(' ')[0]}):`, `-${currency}${safePaid.toFixed(2)}`);
    }
    drawSummaryRow(
      balanceDue === 0 ? 'Balance Due (Settled):' : 'Balance / Debt Due:',
      `${currency}${balanceDue.toFixed(2)}`,
      true,
      true
    );

    // Left column: Bank / Notes + Payment QR
    if (!isNarrow) {
      let leftY = startTotalsY;
      page.drawText('PAYMENT MODE:', { x: margin, y: leftY, size: 7.5, font: fontBold, color: muted });
      page.drawText(
        pdfSafeText(
          `${paymentMethod}${paymentReference ? ` • Ref: ${paymentReference}` : ''} (${
            balanceDue === 0 ? 'Full Payment' : safePaid > 0 ? 'Partial Payment' : 'On Credit / Debt'
          })`
        ).slice(0, 62),
        { x: margin + 74, y: leftY, size: 7.5, font: fontBold, color: dark }
      );
      leftY -= 14;
      if (qrDataUrl && showPaymentQr) {
        try {
          const res = await fetch(qrDataUrl);
          const qrBytes = await res.arrayBuffer();
          const qrImg = await pdfDoc.embedPng(qrBytes);
          page.drawImage(qrImg, { x: margin, y: leftY - 56, width: 58, height: 58 });
          page.drawText('Scan to Pay (UPI / Link)', {
            x: margin + 66,
            y: leftY - 8,
            size: 7.5,
            font: fontBold,
            color: dark,
          });
          page.drawText(pdfSafeText(upiId).slice(0, 32), {
            x: margin + 66,
            y: leftY - 20,
            size: 7.5,
            font: fontRegular,
            color: muted,
          });
          leftY -= 68;
        } catch {}
      }
      if (bankDetails.trim()) {
        page.drawText('PAYMENT DETAILS:', { x: margin, y: leftY, size: 7.5, font: fontBold, color: muted });
        leftY -= 11;
        bankDetails
          .split('\n')
          .slice(0, 3)
          .forEach((line) => {
            page.drawText(pdfSafeText(line).slice(0, 62), { x: margin, y: leftY, size: 7.5, font: fontRegular, color: dark });
            leftY -= 10;
          });
        leftY -= 6;
      }
      if (notes.trim()) {
        page.drawText('NOTES:', { x: margin, y: leftY, size: 7.5, font: fontBold, color: muted });
        leftY -= 11;
        page.drawText(pdfSafeText(notes).slice(0, 68), { x: margin, y: leftY, size: 7.5, font: fontRegular, color: muted });
      }
      if (showSignature) {
        const sigText = pdfSafeText(signatoryName || 'Authorized Signatory');
        const sigW = fontBold.widthOfTextAtSize(sigText, 8);
        page.drawLine({
          start: { x: pageW - margin - 130, y: margin + 22 },
          end: { x: pageW - margin, y: margin + 22 },
          thickness: 0.75,
          color: muted,
        });
        page.drawText(sigText, {
          x: pageW - margin - sigW,
          y: margin + 10,
          size: 8,
          font: fontBold,
          color: muted,
        });
      }
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes as any], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  };

  const handlePreviewPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const url = await generatePdfUrl();
      if (previewPdfUrl) URL.revokeObjectURL(previewPdfUrl);
      setPreviewPdfUrl(url);
      setIsPreviewOpen(true);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async (existingUrl?: string | null) => {
    setIsGeneratingPdf(true);
    try {
      const url = existingUrl || (await generatePdfUrl());
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(outputFilename || invoiceNumber || 'invoice').trim()}.pdf`;
      a.click();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const activePaper = PAPER_SPECS[paperSize];
  const isRollPaper = paperSize === 'thermal80' || paperSize === 'thermal58';
  const customMmWidth =
    customPaperUnit === 'in' ? (Number(customPaperWidth) || 8.5) * 25.4 : Number(customPaperWidth) || 180;
  const activePaperLabel =
    paperSize === 'custom'
      ? `Custom (${customPaperWidth} × ${customPaperHeight} ${customPaperUnit})`
      : activePaper.label;
  const activePaperShort =
    paperSize === 'custom'
      ? `${customPaperWidth}×${customPaperHeight}${customPaperUnit}`
      : activePaper.short;

  const printPageCss = isRollPaper
    ? `@page { size: ${activePaper.cssSize}; margin: 4mm; }`
    : paperSize === 'custom'
    ? `@page { size: ${
        orientation === 'landscape'
          ? `${customPaperHeight}${customPaperUnit} ${customPaperWidth}${customPaperUnit}`
          : `${customPaperWidth}${customPaperUnit} ${customPaperHeight}${customPaperUnit}`
      }; margin: 10mm; }`
    : `@page { size: ${activePaper.cssSize} ${orientation}; margin: 0; }`;

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
      {/* Dynamic Print Page Size Rule */}
      <style dangerouslySetInnerHTML={{ __html: `@media print { ${printPageCss} }` }} />

      {/* Top Navigation & Actions */}
      <div className="print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <BackToToolsLink className="" />
          <ShareToolButton toolName="Instant Professional Invoice Maker" slug="invoice-generator" />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 mb-3">
              <Receipt className="w-3.5 h-3.5" />
              <span>Saved Profiles • Paper Sizes • UPI QR &amp; PDF Preview</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Professional Invoice &amp; Tax Bill Studio
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Save your business profile locally, choose A4 / Letter / A5 / 80mm paper, attach logo &amp; UPI QR, preview PDF, and rename before download.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="w-48">
              <FilenameInput
                value={outputFilename}
                onChange={setOutputFilename}
                extension="pdf"
                label="Output PDF Name"
              />
            </div>
            <button
              type="button"
              onClick={handlePreviewPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-2xs transition-colors"
            >
              <Eye className="w-4 h-4 text-indigo-600" />
              <span>Preview PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf()}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPdf ? 'Building...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Customization & Saved Profiles Studio Panel */}
        <div className="mb-6 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowStudioDrawer(!showStudioDrawer)}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase tracking-wider"
            >
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Customize Layout, Paper Size &amp; Saved Profiles</span>
              <span className="text-indigo-600 text-[11px] font-bold">
                ({showStudioDrawer ? 'Hide' : 'Show'})
              </span>
            </button>
            {saveToast && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <Check className="w-3.5 h-3.5" />
                {saveToast}
              </span>
            )}
          </div>

          {showStudioDrawer && (
            <div className="p-4 sm:p-5 space-y-4">
              {/* Row 1: Paper Size, Orientation, Document Title, Status Stamp, Currency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Paper Size
                  </label>
                  <select
                    value={paperSize}
                    onChange={(e) => setPaperSize(e.target.value as PaperSizeId)}
                    aria-label="Paper Size"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                  >
                    {Object.entries(PAPER_SPECS).map(([key, spec]) => (
                      <option key={key} value={key}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Orientation
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['portrait', 'landscape'] as Orientation[]).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setOrientation(o)}
                        disabled={isRollPaper}
                        className={`py-2 rounded-xl border font-bold capitalize text-xs transition-colors disabled:opacity-40 ${
                          orientation === o
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Document Type
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocType)}
                    aria-label="Document Type"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                  >
                    <option value="TAX INVOICE">TAX INVOICE</option>
                    <option value="INVOICE">INVOICE</option>
                    <option value="PROFORMA INVOICE">PROFORMA INVOICE</option>
                    <option value="QUOTATION">QUOTATION / ESTIMATE</option>
                    <option value="RECEIPT">PAYMENT RECEIPT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Status Stamp
                  </label>
                  <select
                    value={statusStamp}
                    onChange={(e) => setStatusStamp(e.target.value as StatusStamp)}
                    aria-label="Status Stamp"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                  >
                    <option value="none">No Stamp</option>
                    <option value="PAID">PAID Stamp</option>
                    <option value="PARTIAL">PARTIAL Stamp</option>
                    <option value="CREDIT / DEBT">CREDIT / DEBT Stamp</option>
                    <option value="UNPAID">UNPAID Stamp</option>
                    <option value="OVERDUE">OVERDUE Stamp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    aria-label="Currency"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-800"
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.label} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {paperSize === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-1">
                      Custom Width ({customPaperUnit})
                    </label>
                    <input
                      type="number"
                      min={customPaperUnit === 'in' ? 2 : 50}
                      max={customPaperUnit === 'in' ? 24 : 600}
                      step={customPaperUnit === 'in' ? 0.25 : 5}
                      value={customPaperWidth}
                      onChange={(e) => setCustomPaperWidth(Math.max(1, Number(e.target.value)))}
                      aria-label="Custom Paper Width"
                      className="w-full px-3 py-1.5 rounded-lg border border-indigo-200 bg-white font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-1">
                      Custom Height ({customPaperUnit})
                    </label>
                    <input
                      type="number"
                      min={customPaperUnit === 'in' ? 3 : 60}
                      max={customPaperUnit === 'in' ? 36 : 900}
                      step={customPaperUnit === 'in' ? 0.25 : 5}
                      value={customPaperHeight}
                      onChange={(e) => setCustomPaperHeight(Math.max(1, Number(e.target.value)))}
                      aria-label="Custom Paper Height"
                      className="w-full px-3 py-1.5 rounded-lg border border-indigo-200 bg-white font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-1">
                      Paper Unit
                    </label>
                    <select
                      value={customPaperUnit}
                      onChange={(e) => setCustomPaperUnit(e.target.value as PaperUnit)}
                      aria-label="Custom Paper Unit"
                      className="w-full px-3 py-1.5 rounded-lg border border-indigo-200 bg-white font-bold text-slate-900"
                    >
                      <option value="mm">Millimeters (mm)</option>
                      <option value="in">Inches (in)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Row 2: Accent Color, Feature Toggles, & Saved Profiles */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Theme:</span>
                  {ACCENT_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setAccentColor(c.hex)}
                      title={c.name}
                      style={{ backgroundColor: c.hex }}
                      className={`w-5 h-5 rounded-full border-2 transition-transform ${
                        accentColor === c.hex ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                      }`}
                    />
                  ))}
                  <label
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                    title="Pick any custom brand color"
                  >
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      aria-label="Custom accent color"
                      className="w-4 h-4 rounded-full cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span>Custom ({accentColor.toUpperCase()})</span>
                  </label>

                  <span className="text-slate-300 mx-1">|</span>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={showLogo}
                      onChange={(e) => setShowLogo(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <span>Logo</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={showSkuCol}
                      onChange={(e) => setShowSkuCol(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <span>HSN / SKU</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={showPaymentQr}
                      onChange={(e) => setShowPaymentQr(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <span>UPI / Pay QR</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={showSignature}
                      onChange={(e) => setShowSignature(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <span>Signature</span>
                  </label>
                </div>

                {/* Save Business & Client Profile Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveBusinessProfile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Business Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveClientProfile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Save Client</span>
                  </button>
                </div>
              </div>

              {/* Saved Business Profiles & Saved Clients Bars */}
              {(savedBusinesses.length > 0 || savedClients.length > 0) && (
                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {savedBusinesses.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                        Saved Business Profiles (Click to Load):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {savedBusinesses.map((b) => (
                          <div
                            key={b.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                applyBusinessProfile(b);
                                showFlash(`Loaded business: ${b.name}`);
                              }}
                              className="hover:underline"
                            >
                              {b.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBusinessProfile(b.id)}
                              className="text-indigo-400 hover:text-rose-600"
                              aria-label={`Remove ${b.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {savedClients.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                        Saved Clients (Click to Fill):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {savedClients.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setClientName(c.name);
                              setClientEmail(c.email);
                              setClientTaxId(c.taxId);
                              setClientAddress(c.address);
                              showFlash(`Filled client: ${c.name}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors"
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Live Printable Invoice Paper */}
      <div
        className={`mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none print:rounded-none print:max-w-none transition-all ${
          paperSize === 'custom'
            ? customMmWidth <= 95
              ? 'max-w-sm'
              : customMmWidth <= 165
              ? 'max-w-2xl'
              : 'max-w-4xl'
            : orientation === 'landscape' && !isRollPaper
            ? 'max-w-5xl'
            : activePaper.maxWidthClass
        }`}
      >
        {/* Top Accent Strip */}
        <div className="h-2.5 w-full" style={{ backgroundColor: accentColor }} />

        <div className={`${isRollPaper ? 'p-5 space-y-5' : 'p-6 sm:p-10 space-y-7'} relative`}>
          {/* Optional Status Stamp */}
          {statusStamp !== 'none' && (
            <div
              className={`inline-flex sm:absolute sm:top-8 sm:right-48 px-3 py-1 rounded-lg border-2 font-black text-xs tracking-widest uppercase sm:-rotate-6 select-none ${
                statusStamp === 'PAID'
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50/70'
                  : statusStamp === 'OVERDUE'
                  ? 'border-rose-600 text-rose-700 bg-rose-50/70'
                  : 'border-amber-600 text-amber-700 bg-amber-50/70'
              }`}
            >
              {statusStamp}
            </div>
          )}

          {/* Header: Business Info + Logo & Invoice Meta */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-slate-100 pb-6">
            <div className="flex items-start gap-4 flex-1 min-w-0 w-full">
              {showLogo && (
                <div className="shrink-0">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                  />
                  {logoDataUrl ? (
                    <div className="relative group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoDataUrl}
                        alt="Business Logo"
                        className="w-16 h-16 object-contain rounded-xl border border-slate-200 bg-white p-1"
                      />
                      <button
                        type="button"
                        onClick={() => setLogoDataUrl(null)}
                        className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow print:hidden"
                        title="Remove logo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-400 flex flex-col items-center justify-center text-[10px] font-bold text-slate-400 hover:text-indigo-600 transition-colors print:hidden"
                    >
                      <Upload className="w-4 h-4 mb-0.5" />
                      <span>Logo</span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-1 flex-1 min-w-0">
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight w-full border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none"
                  placeholder="Your Business Name"
                />
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <input
                    type="text"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    className="text-xs text-slate-500 min-w-[160px] flex-1 border-b border-transparent hover:border-slate-300 focus:outline-none"
                    placeholder="contact@business.com"
                  />
                  <input
                    type="text"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    className="text-xs text-slate-500 w-36 border-b border-transparent hover:border-slate-300 focus:outline-none"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <input
                  type="text"
                  value={businessTaxId}
                  onChange={(e) => setBusinessTaxId(e.target.value)}
                  className="text-xs font-bold text-slate-700 w-full border-b border-transparent hover:border-slate-300 focus:outline-none"
                  placeholder="GSTIN / Tax ID / PAN (optional)"
                />
                <textarea
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  rows={2}
                  className="text-xs text-slate-400 w-full border-b border-transparent hover:border-slate-300 focus:outline-none resize-none"
                  placeholder="Business Street, City, PIN/ZIP"
                />
              </div>
            </div>

            <div className="sm:text-right space-y-1.5 shrink-0 w-full sm:w-auto">
              <span
                className="text-2xl sm:text-3xl font-black uppercase tracking-wider block"
                style={{ color: accentColor }}
              >
                {docType}
              </span>
              <div className="text-xs space-y-1">
                <div className="flex sm:justify-end items-center gap-1.5">
                  <span className="text-slate-400">No #:</span>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="font-bold text-slate-800 sm:text-right w-28 border-b border-transparent hover:border-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={incrementInvoiceNo}
                    title="Auto-increment invoice number"
                    className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 print:hidden"
                  >
                    +1
                  </button>
                </div>
                <div className="flex sm:justify-end items-center gap-2">
                  <span className="text-slate-400">Date:</span>
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="text-slate-800 sm:text-right border-b border-transparent hover:border-slate-300 focus:outline-none bg-transparent"
                  />
                </div>
                <div className="flex sm:justify-end items-center gap-2">
                  <span className="text-slate-400">Due:</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="text-slate-800 sm:text-right border-b border-transparent hover:border-slate-300 focus:outline-none bg-transparent"
                  />
                </div>
                <div className="flex sm:justify-end items-center gap-2">
                  <span className="text-slate-400">Terms:</span>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="text-slate-700 font-semibold sm:text-right w-28 border-b border-transparent hover:border-slate-300 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Client Box & Quick Paper Indicator */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-end">
            <div className="sm:col-span-8 space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Billed To (Client):
              </span>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="text-sm font-bold text-slate-900 w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                placeholder="Client or Company Name"
              />
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className="text-xs text-slate-500 flex-1 min-w-[140px] bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                  placeholder="client@company.com"
                />
                <input
                  type="text"
                  value={clientTaxId}
                  onChange={(e) => setClientTaxId(e.target.value)}
                  className="text-xs font-semibold text-slate-600 w-44 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                  placeholder="Client GSTIN / Tax ID (optional)"
                />
              </div>
              <textarea
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                rows={2}
                className="text-xs text-slate-400 w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none resize-none"
                placeholder="Client Address"
              />
            </div>

            <div className="sm:col-span-4 text-left sm:text-right space-y-1 text-xs text-slate-400 print:hidden">
              <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-bold text-[11px]">
                Sheet: {activePaperShort} ({isRollPaper ? 'Roll' : orientation})
              </span>
              <p className="text-[11px] text-slate-400">All fields click-to-edit inline</p>
            </div>
          </div>

          {/* Line Items Table (Mobile Stacked Cards + Desktop/Print Table) */}
          <div className="sm:hidden print:hidden space-y-2.5 mb-2">
            {items.map((item, idx) => (
              <div key={item.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Item #{idx + 1}
                  </span>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => duplicateItem(item)}
                      title="Duplicate item"
                      className="text-slate-400 hover:text-indigo-600"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      title="Remove item"
                      className="text-slate-400 hover:text-rose-500 disabled:opacity-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Item description"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
                />
                {showSkuCol && (
                  <input
                    type="text"
                    placeholder="HSN / SKU"
                    value={item.sku}
                    onChange={(e) => updateItem(item.id, 'sku', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none"
                  />
                )}
                <div className="grid grid-cols-3 gap-2 items-center">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-0.5">Qty</label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, 'quantity', Math.max(0, Number(e.target.value)))}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-0.5">Unit</label>
                    <input
                      type="text"
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                      placeholder="unit"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-0.5">Price ({currency})</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.price}
                      onChange={(e) => updateItem(item.id, 'price', Math.max(0, Number(e.target.value)))}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end text-xs font-extrabold text-slate-900 pt-1 border-t border-slate-200/70">
                  Total: {currency}{(item.quantity * item.price).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="hidden sm:table print:table w-full text-xs">
              <thead>
                <tr
                  className="text-white font-bold uppercase text-[10px] text-left"
                  style={{ backgroundColor: accentColor }}
                >
                  <th className="py-2.5 px-3 rounded-tl-lg">Description</th>
                  {showSkuCol && <th className="py-2.5 px-2 w-24">HSN / SKU</th>}
                  <th className="py-2.5 px-2 w-24 text-center">Qty / Unit</th>
                  <th className="py-2.5 px-2 w-28 text-right">Price</th>
                  <th className="py-2.5 px-3 w-28 text-right rounded-tr-lg print:rounded-tr-lg">Total</th>
                  <th className="py-2.5 px-2 w-14 text-center print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="group hover:bg-slate-50/70">
                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        className="w-full min-w-[160px] text-xs font-medium text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                      />
                    </td>
                    {showSkuCol && (
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={item.sku}
                          onChange={(e) => updateItem(item.id, 'sku', e.target.value)}
                          placeholder="SKU"
                          className="w-20 text-xs text-slate-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                        />
                      </td>
                    )}
                    <td className="py-2.5 px-2 text-center">
                      <div className="inline-flex items-center gap-1">
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, 'quantity', Math.max(0, Number(e.target.value)))}
                          className="w-12 text-center text-xs font-semibold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                          className="w-10 text-[11px] text-slate-400 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                          placeholder="unit"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <span className="text-slate-400">{currency}</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) => updateItem(item.id, 'price', Math.max(0, Number(e.target.value)))}
                          className="w-20 text-right text-xs font-semibold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:outline-none"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                      {currency}
                      {(item.quantity * item.price).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2 text-center print:hidden">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateItem(item)}
                          title="Duplicate item"
                          className="text-slate-300 hover:text-indigo-600 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={items.length === 1}
                          title="Remove item"
                          className="text-slate-300 hover:text-rose-500 disabled:opacity-0 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <button
              type="button"
              onClick={addItem}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors print:hidden"
              style={{ color: accentColor, borderColor: `${accentColor}40`, backgroundColor: `${accentColor}0D` }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Line Item</span>
            </button>
          </div>

          {/* Bottom Split: Payment Method + Bank + UPI QR + Notes | Totals + Debt + Amount Paid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-7 pt-5 border-t border-slate-100">
            <div className="space-y-4">
              {/* Payment Method, Settlement & Txn Reference */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Payment Settlement &amp; Mode
                  </span>
                  <div className="flex flex-wrap gap-1 print:hidden">
                    <button
                      type="button"
                      onClick={() => handleApplySettlement('full')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${
                        settlementMode === 'full' && balanceDue === 0
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      Full Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySettlement('partial')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${
                        settlementMode === 'partial'
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-amber-50'
                      }`}
                    >
                      Partial
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplySettlement('debt')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${
                        settlementMode === 'debt' && safePaid === 0
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50'
                      }`}
                    >
                      Credit / Debt
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Method (Cash / UPI / Debt)
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      aria-label="Payment Method"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-800 text-xs"
                    >
                      <option value="UPI / Instant Transfer">UPI / Instant Transfer</option>
                      <option value="Cash">Cash</option>
                      <option value="Credit / Debt (Udhar)">Credit / Debt (Udhar)</option>
                      <option value="Card (Debit / Credit)">Card (Debit / Credit)</option>
                      <option value="Bank Transfer / NEFT">Bank Transfer / NEFT</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Split (Cash + Online)">Split (Cash + Online)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Txn / Cheque / Split Ref
                    </label>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="UTR # / Cash / Split note"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {showPaymentQr && (
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qrDataUrl} alt="Payment QR" className="w-16 h-16 rounded-lg bg-white p-1 border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <QrCode className="w-6 h-6 text-slate-300" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      UPI ID or Payment Link (QR Auto-Updates):
                    </span>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis or https://..."
                      className="w-full text-xs font-bold text-slate-800 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Bank / Payment Details:
                </label>
                <textarea
                  value={bankDetails}
                  onChange={(e) => setBankDetails(e.target.value)}
                  rows={2}
                  className="w-full text-xs text-slate-600 p-2.5 rounded-xl border border-slate-200 bg-slate-50 resize-none focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Notes &amp; Terms:
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full text-xs text-slate-600 p-2.5 rounded-xl border border-slate-200 bg-slate-50 resize-none focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between py-1">
                <span>Subtotal:</span>
                <span className="font-semibold text-slate-800">
                  {currency}
                  {subtotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 gap-2">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span>Discount:</span>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                    className="border rounded px-1 py-0.5 text-[11px] bg-white print:hidden"
                    aria-label="Discount type"
                  >
                    <option value="percent">%</option>
                    <option value="fixed">{currency}</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
                    className="w-16 text-center border rounded px-1 py-0.5 text-xs print:hidden"
                  />
                </span>
                <span className="font-semibold text-slate-800">
                  -{currency}
                  {discountAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 gap-2">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <input
                    type="text"
                    value={taxLabel}
                    onChange={(e) => setTaxLabel(e.target.value)}
                    aria-label="Tax Label"
                    className="w-16 font-semibold text-slate-700 border-b border-transparent hover:border-slate-300 focus:outline-none"
                  />
                  <span>({safeTaxRate}%):</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value)))}
                    className="w-14 text-center border rounded px-1 py-0.5 text-xs print:hidden"
                  />
                </span>
                <span className="font-semibold text-slate-800">
                  +{currency}
                  {taxAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 gap-2">
                <span className="flex items-center gap-1.5">
                  <span>Shipping / Extra:</span>
                  <input
                    type="number"
                    min="0"
                    value={shippingFee}
                    onChange={(e) => setShippingFee(Math.max(0, Number(e.target.value)))}
                    className="w-20 text-center border rounded px-1 py-0.5 text-xs print:hidden"
                  />
                </span>
                <span className="font-semibold text-slate-800">
                  +{currency}
                  {safeShipping.toFixed(2)}
                </span>
              </div>

              <div
                className="flex justify-between items-center py-2.5 border-t-2 text-sm font-black text-slate-900"
                style={{ borderColor: accentColor }}
              >
                <span>Total Invoice:</span>
                <span>
                  {currency}
                  {grandTotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center py-1 gap-2">
                <span className="flex items-center gap-1.5">
                  <span>Previous Debt / Dues:</span>
                  <input
                    type="number"
                    min="0"
                    value={previousDebt}
                    onChange={(e) => setPreviousDebt(Math.max(0, Number(e.target.value)))}
                    aria-label="Previous Debt"
                    className="w-20 text-center border rounded px-1 py-0.5 text-xs print:hidden"
                  />
                </span>
                <span className="font-semibold text-amber-700">
                  +{currency}
                  {safePreviousDebt.toFixed(2)}
                </span>
              </div>

              {safePreviousDebt > 0 && (
                <div className="flex justify-between py-1 font-bold text-slate-800">
                  <span>Net Payable Total:</span>
                  <span>
                    {currency}
                    {netPayableTotal.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center py-1 gap-2">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span>Amount Paid ({paymentMethod.split(' ')[0]}):</span>
                  <input
                    type="number"
                    min="0"
                    value={amountPaid}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value));
                      setAmountPaid(val);
                      if (val >= netPayableTotal && netPayableTotal > 0) {
                        setSettlementMode('full');
                      } else if (val > 0) {
                        setSettlementMode('partial');
                      } else {
                        setSettlementMode('debt');
                      }
                    }}
                    aria-label="Amount Paid"
                    className="w-24 text-center border rounded px-1 py-0.5 text-xs print:hidden"
                  />
                </span>
                <span className="font-semibold text-emerald-700">
                  -{currency}
                  {safePaid.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900 text-white text-sm sm:text-base font-black">
                <span>{balanceDue === 0 ? 'Balance Due (Settled):' : 'Balance / Debt Due:'}</span>
                <span className={balanceDue === 0 ? 'text-emerald-400' : 'text-amber-300'}>
                  {currency}
                  {balanceDue.toFixed(2)}
                </span>
              </div>

              {showSignature && (
                <div className="pt-8 text-right">
                  <div className="inline-block border-t border-slate-400 pt-1.5 min-w-[160px]">
                    <input
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="text-xs font-bold text-slate-700 text-right w-full bg-transparent focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* PDF Output Preview Modal */}
      <OutputPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={`Invoice PDF Preview (${activePaperShort})`}
        mediaType="pdf"
        previewUrl={previewPdfUrl}
        filename={outputFilename}
        extension="pdf"
        onFilenameChange={setOutputFilename}
        onDownload={() => {
          handleDownloadPdf(previewPdfUrl);
          setIsPreviewOpen(false);
        }}
        details={`${activePaperLabel} • ${isRollPaper ? 'POS Roll' : orientation} • Balance ${currency}${balanceDue.toFixed(2)}`}
      />

      <div className="print:hidden">
        <ToolFaqSection faqs={INVOICE_FAQS} />
        <AdBanner slot="in-tool" className="mt-8" />
      </div>
    </div>
  );
}
