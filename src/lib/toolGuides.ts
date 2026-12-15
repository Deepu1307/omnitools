import { TOOLS, type Tool } from '@/types/tools';

export interface ToolGuideContent {
  summary: string;
  steps: string[];
  examples: { title: string; detail: string }[];
  relatedSlugs: string[];
}

export const CURATED_TOOL_GUIDES: Record<string, ToolGuideContent> = {
  'age-calculator': {
    summary:
      'Use LocalKit.online Age Calculator to check your exact chronological age in years, months, days, weeks, hours, and live seconds from any date of birth. Includes a live birthday countdown, Islamic Hijri birth date & lunar age conversion, 18th/21st adulthood milestones, 10,000-day & 1-billion-second trackers, and an Age Gap Comparison mode—running 100% privately in your browser for US, UK, EU, Middle East, and global users.',
    steps: [
      'Select your Date of Birth (DOB) in the calendar picker or enter YYYY-MM-DD directly.',
      'Leave "Calculate Age As Of" on today or select a custom future/past date for official age cutoff verification.',
      'View exact chronological age, Hijri lunar age, total days/weeks/minutes lived, and zodiac/milestone dates.',
      'Switch to Compare Two Ages to measure the exact age gap between two people or save recurring birthday countdowns locally.',
    ],
    examples: [
      {
        title: 'Official Cutoff, School Admission & Eligibility Dates',
        detail:
          'Set any custom "As Of" target date to compute exact chronological age down to calendar leap days for school enrollment, insurance applications, pension eligibility, or visa forms.',
      },
      {
        title: 'Gregorian, Hijri Lunar & Milestone Calculators Combined',
        detail:
          'Automatically converts birth dates into the Umm al-Qura Hijri calendar alongside 10,000-day, 20,000-day, and 1-billion-second milestones.',
      },
    ],
    relatedSlugs: ['date-calculator', 'bmi-calculator', 'calorie-calculator'],
  },
  'cloud-cost-calculator': {
    summary:
      'Compare cloud object storage, outbound internet egress bandwidth, API request operations (PUT/GET), and cloud logging ingestion costs side by side across Cloudflare R2 ($0 egress), Backblaze B2, AWS S3 & CloudWatch Logs, Google Cloud Storage & Cloud Logging, and Azure Blob & Monitor—in USD, EUR, GBP, CAD, AUD, or INR.',
    steps: [
      'Select a workload preset (SaaS Startup, Media / CDN App, AI / ML Dataset, Log Archive) or drag sliders for Storage TB and Egress TB.',
      'Adjust monthly PUT/GET API operations plus Cloud Logging Ingestion (GB/mo) and Log Retention Days.',
      'Compare ranked monthly, 1-year, and 3-year totals across providers to spot bandwidth savings immediately.',
      'Save scenarios locally in your browser or copy a formatted Markdown cost breakdown for architecture proposals.',
    ],
    examples: [
      {
        title: 'Zero-Egress Savings for SaaS & Video/Media Apps',
        detail:
          'High-traffic apps storing 10 TB and serving 35 TB outbound traffic pay steep egress fees on AWS S3 ($0.09/GB) and GCS ($0.12/GB), whereas Cloudflare R2 bills $0.00 for outbound internet egress.',
      },
      {
        title: 'Cloud Logging Ingestion vs Long-Term Archive',
        detail:
          'Compare managed log ingestion ($0.50+/GB in CloudWatch or Google Cloud Logging) against compressed object storage archiving over 30 to 365 days.',
      },
    ],
    relatedSlugs: ['json-to-types', 'billable-hours-calculator', 'profit-margin-calculator'],
  },
  'billable-hours-calculator': {
    summary:
      'Calculate accurate attorney, consultant, agency, and freelancer billing using a live session stopwatch, selectable 1-minute exact, 6-minute (0.1 hour) legal, or 15-minute consulting rounding increments, sales tax / VAT / GST, upfront retainer balances, and instant CSV/PDF fee slip export in USD, GBP, EUR, CAD, AUD, or INR.',
    steps: [
      'Load a quick preset (Legal 6-Min or Consulting 15-Min) or enter your client name, currency, and hourly rate.',
      'Track active tasks with the live work timer or add itemized tasks manually in hours and minutes.',
      'Apply optional Tax % and subtract any advance retainer paid to compute net balance due or remaining credit.',
      'Export itemized CSV timesheets or print/save a client-ready PDF statement directly inside your browser.',
    ],
    examples: [
      {
        title: 'Standard 6-Minute (0.1 hr) Attorney Increment Chart',
        detail:
          'Intervals of 1–6 minutes bill at 0.1 hr, 7–12 minutes at 0.2 hr, 25–30 minutes at 0.5 hr, and 55–60 minutes at 1.0 hr using the conversion chart directly below the calculator.',
      },
      {
        title: 'Retainer Drawdown & Multi-Currency Invoicing',
        detail:
          'Supports USD, GBP, EUR, CAD, AUD, JPY, CHF, AED, SAR, and INR with zero client data ever leaving your browser.',
      },
    ],
    relatedSlugs: ['invoice-generator', 'profit-margin-calculator', 'loan-emi-calculator'],
  },
  'loan-emi-calculator': {
    summary:
      'Model mortgages, auto loans, personal loans, student loans, and Loan-to-Loan balance transfer refinancing across USD, EUR, GBP, CAD, AUD, and INR. Calculate monthly EMI/payments, extra annual or monthly prepayments, interest saved, breakeven months after refinancing fees, and export full yearly/monthly CSV amortization schedules.',
    steps: [
      'Choose a quick preset (Home Mortgage, Auto Loan, Personal, Education) and pick your preferred currency.',
      'Enter Principal, Annual Interest Rate (%), and Tenure in Years or Months.',
      'Enable Advanced Mode for monthly extra prepayments, annual lump sums, and processing fees, or switch to Loan-to-Loan Refinance Comparison.',
      'Inspect the principal-vs-interest breakdown chart and download the full amortization table as CSV.',
    ],
    examples: [
      {
        title: 'Mortgage & Loan Refinance Breakeven Analysis',
        detail:
          'Compare Loan A against a lower-rate Loan B side-by-side—factoring in closing/refinance fees—to see exact monthly savings and which month you break even.',
      },
      {
        title: 'Prepayment Impact on Total Interest',
        detail:
          'Adding even one extra monthly payment per year can shave 3–5 years off a 20–30 year home loan and save tens of thousands in interest.',
      },
    ],
    relatedSlugs: ['compound-interest-calculator', 'profit-margin-calculator', 'billable-hours-calculator'],
  },
  'passport-photo-maker': {
    summary:
      'Create official US Passport & Green Card (2 × 2 inch), UK / Schengen / EU (35 × 45 mm), Canada, India Passport/PAN/OCI, Stamp/Exam size, or custom millimeter/pixel portrait photos at 150, 300, or 600 DPI and arrange print-ready 4×6, 5×7, A4, A5, or US Letter sheets privately in your browser.',
    steps: [
      'Pick an official country preset (US 2×2 in, UK/Schengen 35×45 mm, India/PAN, Stamp) or enter Custom Size in mm or px at 150/300/600 DPI.',
      'Upload a portrait photo, align eyes/chin using the Head Alignment Guide, straighten tilt, and refine lighting with Auto Studio Enhance.',
      'Select paper size (4×6, 5×7, A4, A5, US Letter), tap Max Fit or set exact copies, and adjust cut lines & gap spacing.',
      'Check Preview Sheet or Preview Single, rename your filename, and download print-ready PNG/JPG or print directly.',
    ],
    examples: [
      {
        title: 'Official International Print Dimensions @ 300 DPI',
        detail:
          'US / OCI Visa 2×2 in outputs at 600 × 600 px (1200 × 1200 px at 600 DPI); UK / EU / Schengen / India 35 × 45 mm outputs at 413 × 531 px (300 DPI).',
      },
      {
        title: 'Save Money Printing 4×6 or Letter Sheets at Any Store',
        detail:
          'Pack 6–8 photos on a standard 4×6 photo sheet or 30+ on A4/Letter to print at pharmacy kiosks or home printers for pennies.',
      },
    ],
    relatedSlugs: ['background-remover', 'image-resizer', 'image-cropper'],
  },
  'background-remover': {
    summary:
      'Remove backgrounds cleanly from portraits, passport photos, e-commerce products, and signatures directly inside your browser. Includes 1-click Auto-Crop Card detection for desk shots, Redmean perceptual Edge-Barrier flood-fill that protects hair & white shirts, multi-sample color removal, halo de-fringe, and manual Erase/Restore touch-up brushes.',
    steps: [
      'Upload any JPG, PNG, or WebP photo—for photos clicked on a table, click Auto-Crop Card & Remove BG in one click.',
      'Or clip tight using 1. Crop / Clip, then click background areas with 2. Pick BG Color (Shift+Click adds multiple samples).',
      'Adjust Color Tolerance, Edge Barrier, Trim Print Border, and Protect Shirt / Subject toggles.',
      'Choose a Transparent, White, Sky Blue, or custom backdrop, preview your cutout, rename, and download.',
    ],
    examples: [
      {
        title: 'Protects White Shirts, Hair & Fine Product Details',
        detail:
          'Sobel gradient Edge Barriers stop background flood-fill at clothing collars and seams while interior hole protection heals enclosed highlights.',
      },
      {
        title: 'E-Commerce Listings & Passport Backdrops',
        detail:
          'Swap cluttered backgrounds to pure #FFFFFF white or transparent PNG for Amazon, Shopify, LinkedIn, or visa portals with zero uploads.',
      },
    ],
    relatedSlugs: ['passport-photo-maker', 'image-watermark-eraser', 'image-resizer'],
  },
  'invoice-generator': {
    summary:
      'Create tax-compliant commercial invoices, proforma quotes, service bills, and POS receipts with locally saved Business & Client profiles, custom company logo, 10 global paper sizes (A4, US Letter, US Legal, A3, A5, B5, Half Letter, Executive, 80mm & 58mm thermal POS) plus Custom mm/in dimensions, Cash/Card/Bank/UPI/Credit Debt (Partial & Full Settlement), payment QR codes, and vector PDF preview.',
    steps: [
      'Enter or load your saved Business Profile (company name, Tax ID/VAT/EIN/GSTIN, address, logo, bank/payment details, and theme accent).',
      'Pick any paper size—US Letter, A4, 80mm/58mm POS Roll, or Custom mm/in—and Portrait or Landscape orientation.',
      'Add itemized services/products with units, HSN/SKU codes, % or fixed discounts, tax labels (VAT/Sales Tax/GST), shipping, and prior balance dues.',
      'Mark Full Payment, Partial, or Credit/Debt (Cash, Card, Bank, UPI, Split), click Preview PDF, rename the file, and download or print.',
    ],
    examples: [
      {
        title: 'Global Currency & Tax Flexibility',
        detail:
          'Switch instantly between USD ($), EUR (€), GBP (£), CAD, AUD, AED, SAR, SGD, JPY, and INR while customizing any tax label (VAT, Sales Tax, HST, GST).',
      },
      {
        title: 'Partial Deposits, Cash & Credit Ledger Tracking',
        detail:
          'Record partial payments or previous customer balances cleanly with PAID, PARTIAL, UNPAID, OVERDUE, or CREDIT / DEBT status stamps.',
      },
    ],
    relatedSlugs: ['billable-hours-calculator', 'profit-margin-calculator', 'qr-code-generator'],
  },
  'pdf-splitter': {
    summary:
      'Extract selected pages or split large PDF files into smaller documents 100% locally using client-side PDF-lib—ideal for separating contracts, invoices, statements, and multi-page scans without cloud uploads.',
    steps: [
      'Upload or drag & drop your PDF file directly in the browser.',
      'Specify page ranges (such as 1-3, 5, 8-10) to keep.',
      'Click Extract Pages, inspect the output inside Preview PDF, rename your filename, and download.',
    ],
    examples: [
      {
        title: 'Confidential Financial & Legal Page Extraction',
        detail:
          'Share only signature pages or individual statement months cleanly without exposing private documents to remote PDF servers.',
      },
    ],
    relatedSlugs: ['pdf-merger', 'compress-pdf', 'unlock-pdf'],
  },
  'compress-pdf': {
    summary:
      'Reduce PDF file sizes cleanly in your browser to satisfy strict 100 KB, 200 KB, or 500 KB upload limits on job portals, government applications, visa forms, and email attachments—with instant PDF preview and file renaming.',
    steps: [
      'Select or drop your PDF document (never uploaded to any server).',
      'Pick <100 KB, <200 KB, <500 KB, or set a custom KB target.',
      'Click Compress PDF Now, inspect readability in Preview, rename, and save.',
    ],
    examples: [
      {
        title: 'Zero Privacy Exposure for Scanned IDs & Resumes',
        detail:
          'All optimization runs inside browser memory so passports, resumes, tax filings, and contracts remain strictly on your device.',
      },
    ],
    relatedSlugs: ['pdf-splitter', 'doc-scanner', 'jpg-to-pdf'],
  },
  'compress-image-to-kb': {
    summary:
      'Compress JPG, PNG, and WebP photos down to exact portal KB targets—20 KB, 50 KB, 100 KB, 200 KB, or any custom limit—inside your browser with batch processing, PX/CM/MM/Inch resize units, individual previews, and single-click ZIP download.',
    steps: [
      'Drop one or multiple photos onto the dropzone or load the built-in sample landscape image.',
      'Select Exact Target KB mode and pick a quick preset (20 KB, 50 KB, 100 KB) or type your own KB/MB threshold.',
      'Optionally adjust pixel, cm, mm, or inch dimensions at 96 or 300 DPI while keeping aspect ratio locked.',
      'Inspect output KB savings, rename files cleanly, and download one by one or all together as a ZIP archive.',
    ],
    examples: [
      {
        title: 'Government, Visa & Exam Portal File Limits',
        detail:
          'Satisfy strict 20 KB signature limits or 50 KB–100 KB portrait upload rules cleanly without uploading sensitive identity documents.',
      },
      {
        title: 'Batch Website & E-Commerce Product Optimization',
        detail:
          'Shrink dozens of product photos to consistent dimensions and lightweight file sizes in one pass and export a single ZIP.',
      },
    ],
    relatedSlugs: ['image-resizer', 'passport-photo-maker', 'photo-signature-merger'],
  },
  'body-fat-calculator': {
    summary:
      'Estimate body fat percentage, fat mass, lean body mass, and waist-to-height ratio privately using the US Navy circumference method in metric (cm/kg) or imperial (in/lbs) units synced locally across LocalKit health calculators.',
    steps: [
      'Pick Metric (cm/kg) or Imperial (in/lbs) and select Male or Female.',
      'Enter height, weight, neck circumference, and waist at navel (plus hip circumference for women).',
      'Read your live body fat percentage, fitness category bar, lean vs fat mass split, and waist-to-height ratio.',
    ],
    examples: [
      {
        title: 'Tracking Lean Muscle vs Fat Loss Over Time',
        detail:
          'Scale weight alone misses body recomposition; measuring neck and waist tracks fat mass reduction vs lean tissue retention.',
      },
    ],
    relatedSlugs: ['bmi-calculator', 'calorie-calculator', 'running-pace-calculator'],
  },
  'sleep-calculator': {
    summary:
      'Calculate optimal bedtimes and morning wake-up alarms around complete 90-minute REM and deep-sleep cycles plus personal fall-asleep latency so you wake refreshed rather than mid-cycle.',
    steps: [
      'Choose whether you want to calculate bedtimes from a target wake-up time or alarms from a bedtime.',
      'Set your fall-asleep latency slider (default 15 minutes) or tap Calculate Alarm If I Sleep Right Now.',
      'Pick a recommended 5-cycle (7.5 hr) or 6-cycle (9 hr) target for consistent restorative rest.',
    ],
    examples: [
      {
        title: 'Avoiding Sleep Inertia on Early Flights & Shifts',
        detail:
          'Planning sleep around 4 (6 hr) or 5 (7.5 hr) full cycles minimizes grogginess compared to waking in the middle of deep slow-wave sleep.',
      },
    ],
    relatedSlugs: ['calorie-calculator', 'bmi-calculator', 'age-calculator'],
  },
  'running-pace-calculator': {
    summary:
      'Calculate per-kilometer and per-mile running pace, speed in km/h and mph, projected 5K, 10K, Half Marathon, and Marathon finish times, plus personalized 5-zone aerobic heart rate ranges.',
    steps: [
      'Select kilometers or miles and tap a preset race distance (5K, 10K, Half, Marathon) or enter custom distance.',
      'Enter your target or recent finish time in hours, minutes, and seconds plus age for HR zones.',
      'Review per-km/per-mi pace splits, race finish projections, and Zone 1–Zone 5 heart rate targets live.',
    ],
    examples: [
      {
        title: 'Zone 2 Aerobic Base vs Threshold Training',
        detail:
          'Syncs your age locally from other LocalKit health calculators to compute Tanaka max heart rate and 50%–100% training zones.',
      },
    ],
    relatedSlugs: ['calorie-calculator', 'body-fat-calculator', 'bmi-calculator'],
  },
  'signature-maker': {
    summary:
      'Draw a handwritten digital signature with mouse or touch or type a calligraphy style signature, trim blank whitespace automatically, and export transparent PNGs or portal-ready JPGs under 20 KB.',
    steps: [
      'Choose Draw Signature to sign freehand (adjust ink color and stroke thickness) or Type Signature to pick a script style.',
      'Keep Auto-Trim checked so excess blank padding is cropped cleanly around your strokes.',
      'Pick Transparent PNG for contracts/documents or select Under 20 KB for strict job and exam upload forms.',
    ],
    examples: [
      {
        title: 'Sign Contracts, Invoices & Form Submissions',
        detail:
          'Use transparent signature PNGs inside LocalKit Sign PDF or join directly with your portrait in Merge Photo & Signature.',
      },
    ],
    relatedSlugs: ['sign-pdf', 'photo-signature-merger', 'compress-image-to-kb'],
  },
  'photo-signature-merger': {
    summary:
      'Combine your passport photo and handwritten signature vertically or side-by-side onto a clean bordered white canvas and export under 50 KB or 100 KB directly in your browser.',
    steps: [
      'Upload your portrait photo and signature image (or try the built-in sample pair).',
      'Select Photo Above Sign or Side-by-Side layout, spacing gap, and optional frame borders.',
      'Choose your max KB limit (50 KB, 100 KB, 200 KB, or Unlimited), preview, rename, and download.',
    ],
    examples: [
      {
        title: 'Single-File Portal Photo + Signature Uploads',
        detail:
          'Meet recruitment and admission portal rules requiring photo and signature merged into one compact JPEG under 100 KB.',
      },
    ],
    relatedSlugs: ['passport-photo-maker', 'signature-maker', 'compress-image-to-kb'],
  },
  'circle-cropper': {
    summary:
      'Crop profile photos, team headshots, and brand logos into clean circular transparent PNG avatars with zoom/pan controls, colored profile ring borders, and retina 400×400 to 1024×1024 px export.',
    steps: [
      'Upload a portrait or square logo (or test with the built-in sample avatar).',
      'Center your subject using Zoom, Horizontal Pan, and Vertical Pan controls.',
      'Adjust optional ring border thickness/color, pick output resolution, preview transparent corners, and download PNG.',
    ],
    examples: [
      {
        title: 'LinkedIn, GitHub, Discord & Team Bio Avatars',
        detail:
          'Export sharp circular transparent PNG badges that blend seamlessly on light or dark page backgrounds.',
      },
    ],
    relatedSlugs: ['background-remover', 'image-cropper', 'favicon-generator'],
  },
  'audio-cutter': {
    summary:
      'Trim MP3, WAV, M4A, OGG, and AAC audio clips inside your browser using native Web Audio API waveform rendering, customizable start/end range sliders, playback speed, volume boost, fade in/out, and 16-bit WAV export.',
    steps: [
      'Load an audio file from your device or generate the built-in 6-second test clip.',
      'Drag Trim Start and Trim End sliders while watching the highlighted waveform region.',
      'Fine-tune speed (0.75× to 1.5×), gain volume, fade in/out durations, audition with Play Selection, and download WAV.',
    ],
    examples: [
      {
        title: 'Podcast Intros, Voice Memos & Clean Ringtones',
        detail:
          'Trim dead silence and add smooth 0.2s–0.4s fades cleanly in browser RAM without uploading private voice recordings.',
      },
    ],
    relatedSlugs: ['video-clipper', 'image-resizer', 'compress-image-to-kb'],
  },
  'exif-cleaner': {
    summary:
      'Inspect hidden EXIF, XMP, camera serial/model details, timestamps, and exact GPS latitude/longitude coordinates embedded in photos, then strip 100% of metadata losslessly inside your browser before posting or sharing.',
    steps: [
      'Drop one or multiple JPEG, PNG, or WebP photos—or load the sample iPhone GPS test photo.',
      'Review detected GPS coordinates, camera make/model, and software headers.',
      'Download individual cleaned files or export all scrubbed photos together as a ZIP archive.',
    ],
    examples: [
      {
        title: 'Safe Marketplace, Real Estate & Social Sharing',
        detail:
          'Prevent strangers from reading your home GPS coordinates from phone photos uploaded to classifieds or forums.',
      },
    ],
    relatedSlugs: ['heic-converter', 'compress-image-to-kb', 'background-remover'],
  },
  'heic-converter': {
    summary:
      'Convert Apple iPhone and iPad .HEIC / .HEIF images into universal JPG, PNG, or compressed WebP files directly in browser memory—with adjustable quality, output renaming, preview modal, and batch ZIP download.',
    steps: [
      'Pick JPG, PNG, or WebP as your target output format and set optional quality.',
      'Select or drop single or multiple .heic / .heif photos onto the converter.',
      'Inspect converted images in Preview, customize names, or download all at once in a ZIP.',
    ],
    examples: [
      {
        title: 'Upload iPhone Photos Anywhere',
        detail:
          'Bypass unsupported .heic upload errors on government forms, Windows PCs, CMS dashboards, and web portals safely offline.',
      },
    ],
    relatedSlugs: ['exif-cleaner', 'compress-image-to-kb', 'image-resizer'],
  },
  'video-to-gif': {
    summary:
      'Turn MP4 and WebM screen recordings or clips into looping GIF89a animations locally in your browser—choose 8–15 FPS, 320–640 px width, trim start/end points, and export without watermarks.',
    steps: [
      'Select or drop an MP4/WebM video (or click Generate Sample GIF to test output).',
      'Adjust Start and End seconds, frame rate (8–15 FPS), and output width.',
      'Convert locally, preview the looping animation, rename, and save your GIF.',
    ],
    examples: [
      {
        title: 'GitHub PR Demos, Slack Clips & Social Previews',
        detail:
          'Share smooth UI walkthrough GIFs without external cloud video-conversion upload delays or branding stamps.',
      },
    ],
    relatedSlugs: ['video-clipper', 'audio-cutter', 'compress-image-to-kb'],
  },
  'increase-image-size': {
    summary:
      'Safely increase JPG, PNG, or WebP photo file size cleanly up to 20KB, 50KB, 100KB, 1MB, or custom upload thresholds in your browser without blurring pixels or changing portal aspect ratios.',
    steps: [
      'Drop one or multiple photos from your phone or computer.',
      'Select a target minimum preset (20KB, 50KB, 100KB, 1MB) or enter a custom KB/MB threshold.',
      'Optionally enable Resolution Boost if small images should scale up smoothly too.',
      'Preview the output, customize filenames, and download single images or a batch ZIP.',
    ],
    examples: [
      {
        title: 'Pass Strict Minimum-KB Portal Validations',
        detail:
          'Many visa, KYC, and job forms reject photos under 20KB or 50KB—this tool adds standards-compliant JPEG COM or PNG tEXt padding so dimensions stay sharp.',
      },
    ],
    relatedSlugs: ['compress-image-to-kb', 'passport-photo-maker', 'bulk-image-resizer'],
  },
  'increase-pdf-size': {
    summary:
      'Increase PDF file size locally to hit 100KB, 200KB, 500KB, 1MB, or custom portal minimums while keeping all vector fonts, diagrams, and clickable hyperlinks untouched.',
    steps: [
      'Drop or choose your PDF document inside the browser.',
      'Select a preset (100KB, 200KB, 500KB, 1MB) or type any exact target KB/MB size.',
      'Click Increase PDF Size, inspect the PDF preview modal, rename if needed, and download.',
    ],
    examples: [
      {
        title: 'Clean Vector PDF Upload Compliance',
        detail:
          'Avoid printing and re-scanning crisp digital resumes or forms just to clear minimum file-weight checks.',
      },
    ],
    relatedSlugs: ['compress-pdf', 'protect-pdf', 'organize-crop-pdf'],
  },
  'bulk-image-resizer': {
    summary:
      'Batch resize, compress under max KB, convert JPG/PNG/WebP formats, and pattern-rename dozens of photos simultaneously inside your browser with instant ZIP download.',
    steps: [
      'Drop 10, 50, or 100+ photos at once with no artificial batch cap.',
      'Pick Max Box (Keep Ratio), Scale %, Exact Dimensions (px/cm/mm/in @ DPI), or Target Max KB.',
      'Set optional filename pattern ({name}-resized or photo-{n}) and format conversion.',
      'Resize the batch locally, preview any photo, and download individual files or one ZIP.',
    ],
    examples: [
      {
        title: 'E-Commerce Product Galleries & Real Estate Listings',
        detail:
          'Normalize mixed camera photos to consistent 1200px WebP or JPG assets under 100KB before uploading to Shopify, WooCommerce, or property portals.',
      },
    ],
    relatedSlugs: ['compress-image-to-kb', 'heic-converter', 'exif-cleaner'],
  },
  'protect-pdf': {
    summary:
      'Encrypt PDF documents with standard 128-bit RC4 opening passwords and optional owner permission controls (printing, text copying, editing) completely offline inside your browser.',
    steps: [
      'Select a PDF document locally in your browser.',
      'Enter and confirm an Opening Password (plus optional separate Owner Password).',
      'Choose viewer permissions for printing, copying, and editing.',
      'Encrypt, test-open in the preview modal, rename, and save your locked PDF.',
    ],
    examples: [
      {
        title: 'Tax Filings, Payslips & Client Contracts',
        detail:
          'Add password protection before emailing bank statements, salary slips, or legal agreements without trusting external upload servers.',
      },
    ],
    relatedSlugs: ['unlock-pdf', 'organize-crop-pdf', 'watermark-pdf'],
  },
  'organize-crop-pdf': {
    summary:
      'Reorder PDF pages visually, delete blank pages, rotate sideways scans, and trim page borders using true vector PDF CropBox coordinates inside your browser.',
    steps: [
      'Upload a PDF to view page thumbnails locally.',
      'Reorder pages with Left/Right arrows, rotate sideways pages 90°, or toggle unwanted pages off.',
      'Select any page in the Margin Cropper sidebar to trim top/right/bottom/left borders (or apply to all pages).',
      'Export, preview, rename, and download your updated PDF with crisp vector text preserved.',
    ],
    examples: [
      {
        title: 'Clean Scanned Booklets & Remove Blank Pages',
        detail:
          'Cut extra scanner margins and delete cover/blank pages in seconds without blurry screenshot re-exports.',
      },
    ],
    relatedSlugs: ['pdf-merger', 'pdf-splitter', 'protect-pdf'],
  },
  'photo-effects-studio': {
    summary:
      'Drag privacy Blur, Mosaic Pixelate, or Solid Censor boxes over faces, plates, and ID numbers, sharpen blurry details, adjust contrast/brightness, round corners (PNG), and add borders locally.',
    steps: [
      'Upload any JPG, PNG, or WebP photo directly on the canvas.',
      'Pick Gaussian Blur, Pixelate Mosaic, or Solid Censor and drag over sensitive regions.',
      'Fine-tune Brightness, Contrast, Saturation (0% = B&W), Sharpen, Round Corners, or Border frame.',
      'Hold Original to compare before/after, preview full size, rename, and save.',
    ],
    examples: [
      {
        title: 'Privacy Redaction for Social Screenshots & Listings',
        detail:
          'Hide license plates on car ads, blur faces on event photos, or censor bank/ID numbers before sharing.',
      },
    ],
    relatedSlugs: ['exif-cleaner', 'image-watermark-eraser', 'circle-cropper'],
  },
  'photo-collage-grid': {
    summary:
      'Create multi-photo collages (2x2, 3x3, 1+2), join screenshots vertically or horizontally, and slice photos into numbered 3x3 Instagram grid or 3x1 carousel tiles in one ZIP archive.',
    steps: [
      'Choose Collage Grid, Join Images Vertically/Horizontally, or Instagram 3x3 Splitter.',
      'Drop your photos and arrange order or customize gap, corner radius, aspect ratio, and background color.',
      'Preview the stitched composite or visual grid cut lines live.',
      'Rename your output and download PNG, JPG, or numbered ZIP tiles.',
    ],
    examples: [
      {
        title: 'Before/After Transformations & Stitched Long Receipts',
        detail:
          'Combine side-by-side results or stack multiple mobile chat/payment screenshots seamlessly with automatic width matching.',
      },
    ],
    relatedSlugs: ['image-cropper', 'photo-signature-merger', 'photo-effects-studio'],
  },
  'shipping-label-cropper': {
    summary:
      'Crop multi-page A4 seller shipping PDFs for Flipkart, Meesho, Amazon Easy Ship, and Shopify into clean 4×6 thermal stickers or 4-labels-per-A4 sheets inside your browser with crisp barcodes.',
    steps: [
      'Upload your bulk multi-page shipping label PDF downloaded from Seller Central / Supplier Panel.',
      'Select Flipkart, Meesho, Amazon, or Custom and verify the indigo crop overlay on Page 1.',
      'Choose 4×6 Thermal PDF, 4-Labels-per-A4 Sheet, or Tight Vector Crop.',
      'Preview the generated PDF, customize the filename, and print directly.',
    ],
    examples: [
      {
        title: 'Save 75% Paper on Inkjet & Laser Printers',
        detail:
          'Use the 4-Labels-per-A4 mode when printing without a thermal printer so four cropped shipping stickers fit cleanly per sheet.',
      },
    ],
    relatedSlugs: ['organize-crop-pdf', 'invoice-generator', 'pdf-merger'],
  },
  'text-to-handwriting': {
    summary:
      'Convert typed assignments, essays, and study notes into realistic handwritten pages on ruled notebook, grid, or ivory paper with ballpoint ink colors, pen jitter, and A4 PDF export.',
    steps: [
      'Type or paste your assignment text and optional top-right date.',
      'Pick handwriting style, paper template (Ruled / Grid / Ivory / Plain), and pen ink color.',
      'Preview paginated sheets live across multiple pages and optionally toggle Scanned Shadow.',
      'Export the full assignment as an A4 PDF or download crisp PNG pages (ZIP).',
    ],
    examples: [
      {
        title: 'Study Notes, Lab Records & Handwritten Letters',
        detail:
          'Automatically wraps paragraphs across numbered A4 pages without cutting words mid-line.',
      },
    ],
    relatedSlugs: ['word-counter', 'doc-scanner', 'jpg-to-pdf'],
  },
  'pdf-page-bates-numbers': {
    summary:
      'Add sharp vector page numbers (Page 1 of N, 1 / N, Roman numerals) or sequential legal Bates numbers (EXH-000001) to any corner of a PDF privately in your browser.',
    steps: [
      'Upload your PDF report, contract, or court discovery bundle.',
      'Choose Standard Page Numbers or Legal Bates Numbering and pick format/prefix/digits.',
      'Select one of 6 top/bottom positions, font, size, color, and optional Skip Cover Page.',
      'Stamp all pages locally, check the PDF preview, and download.',
    ],
    examples: [
      {
        title: 'Legal Exhibit & Court Discovery Bundles',
        detail:
          'Apply EXH-000001 sequential numbering across multi-page PDF filings using Helvetica, Times Roman, or Courier vector fonts.',
      },
    ],
    relatedSlugs: ['organize-crop-pdf', 'protect-pdf', 'watermark-pdf'],
  },
  'latex-to-image': {
    summary:
      'Render LaTeX math expressions, fractions, integrals, summations, and matrices into infinite-scale SVG vectors or 1x–4x high-DPI transparent PNGs offline in your browser.',
    steps: [
      'Type or insert LaTeX syntax using the clickable equation symbols or formula presets.',
      'Inspect the rendered math SVG preview live as you type.',
      'Choose Transparent, White, or Dark background, ink color, and PNG DPI scale (1x–4x).',
      'Copy raw SVG markup or download crisp .png or .svg files.',
    ],
    examples: [
      {
        title: 'Slides, Notion Docs & Technical Papers',
        detail:
          'Drop crisp 3x transparent PNG formulas into Google Slides, Word, or PowerPoint without blurry screenshots.',
      },
    ],
    relatedSlugs: ['whiteboard', 'image-color-picker', 'word-counter'],
  },
  'image-color-picker': {
    summary:
      'Inspect exact pixel HEX, RGB, and HSL codes from any photo or logo, check WCAG AA/AAA text contrast, auto-extract dominant brand colors, and export CSS variables or PNG swatch cards.',
    steps: [
      'Upload an image, brand logo, or UI screenshot (or click Try Sample Image).',
      'Hover over any pixel and click to lock its HEX, RGB, HSL, and WCAG contrast ratio.',
      'Browse the auto-extracted 6-color dominant palette and copy individual HEX codes or :root CSS variables.',
      'Preview and save a visual PNG color palette card.',
    ],
    examples: [
      {
        title: 'Extract Brand Colors & Check Accessibility Contrast',
        detail:
          'Verify whether a sampled brand shade achieves 4.5:1 WCAG AA readability against white or black before coding CSS.',
      },
    ],
    relatedSlugs: ['favicon-generator', 'image-cropper', 'photo-effects-studio'],
  },
  'audio-merger-studio': {
    summary:
      'Join multiple MP3, WAV, M4A, or OGG tracks with adjustable crossfade, boost volume up to 300%, dial in 3-band Bass/Mid/Treble EQ, adjust playback speed, normalize loudness, and trim silence offline.',
    steps: [
      'Add two or more audio tracks (or load demo tracks to test immediately).',
      'Reorder sequence with Up/Down controls and set 0–5s crossfade overlap.',
      'Adjust Volume Boost, Bass/Mid/Treble EQ, Speed, and optional Silence Trim or Reverse.',
      'Play your mix preview live and export a clean 16-bit WAV file.',
    ],
    examples: [
      {
        title: 'Podcast Intros, Voiceovers & Mashup Clips',
        detail:
          'Blend music beds smoothly into voice intros and auto-normalize quiet mic recordings in seconds.',
      },
    ],
    relatedSlugs: ['audio-cutter', 'voice-recorder-noise-gen', 'video-clipper'],
  },
  'voice-recorder-noise-gen': {
    summary:
      'Record microphone voice memos locally with a real-time waveform meter and WAV export, or stream and download White/Pink/Brown noise, gentle rain, and Binaural focus beats.',
    steps: [
      'Pick Voice & Mic Recorder to capture clean audio directly from your microphone.',
      'Or switch to Focus Noise & Binaural Beats to play continuous Brown/Pink/White noise or 40 Hz Gamma focus tones.',
      'Export 10s, 30s, or 60s WAV audio loops for offline focus playlists.',
    ],
    examples: [
      {
        title: 'Distraction Blocking & Deep Work Audio',
        detail:
          'Generate smooth brown noise or 40 Hz focus binaural beats without YouTube ads or streaming bandwidth.',
      },
    ],
    relatedSlugs: ['audio-merger-studio', 'audio-cutter', 'sleep-calculator'],
  },
  'gif-compressor-discord': {
    summary:
      'Shrink animated GIFs under 256KB, 512KB, or 10MB for Discord Emoji (128×128), Discord Stickers (320×320), Slack, and web—with reverse, boomerang, and frame thinning.',
    steps: [
      'Upload an animated GIF (or try the built-in sample GIF).',
      'Click Discord Emoji (256 KB), Discord Sticker (512 KB), Discord/Slack (10 MB), or Custom.',
      'Optionally enable Reverse, Boomerang, or Every-2nd-Frame optimization.',
      'Preview the compressed animation, rename, and save.',
    ],
    examples: [
      {
        title: 'Pass Strict 256 KB Discord Animated Emoji Uploads',
        detail:
          'Automatically center-crops to 128×128 px and tunes frame density until your animated emote clears Discord limits.',
      },
    ],
    relatedSlugs: ['gif-maker-frame-extractor', 'video-to-gif', 'compress-image-to-kb'],
  },
  'gif-maker-frame-extractor': {
    summary:
      'Create looping animated GIFs from multiple PNG/JPG/WebP photos with bold meme top/bottom captions and boomerang mode, or extract every frame of any GIF into PNGs inside a ZIP.',
    steps: [
      'Use Images to Animated GIF to drop 2+ slides, reorder frames, set frame delay, and add optional captions.',
      'Or switch to Extract GIF Frames to unpack every frame from a GIF into numbered PNG thumbnails.',
      'Preview your animation or download all extracted PNG frames together in a ZIP.',
    ],
    examples: [
      {
        title: 'Product Demos, Meme GIFs & Sprite Extraction',
        detail:
          'Build clean product showcase loops without watermarks or export individual frames for editing.',
      },
    ],
    relatedSlugs: ['gif-compressor-discord', 'video-to-gif', 'photo-collage-grid'],
  },
  'pdf-base64-converter': {
    summary:
      'Encode PDF files to Base64 Data URIs and HTML <iframe> embed snippets, or decode Base64 strings back into previewable and downloadable PDF documents locally.',
    steps: [
      'Drop any PDF under PDF → Base64 to generate raw Base64, Data URI, and <iframe> markup.',
      'Or switch to Base64 → PDF, paste your Base64 string, preview the decoded document, and save.',
    ],
    examples: [
      {
        title: 'API Payloads & Embedded Document Previews',
        detail:
          'Inspect Base64 PDF payloads returned from REST/GraphQL APIs offline without pasting private documents into third-party sites.',
      },
    ],
    relatedSlugs: ['image-base64-converter', 'file-base64-validator', 'encoder-hash'],
  },
  'image-base64-converter': {
    summary:
      'Convert PNG, JPG, WebP, and SVG graphics into Base64 Data URIs, <img> tags, and CSS background-image snippets—or decode Base64 back to images with automatic format detection.',
    steps: [
      'Upload PNG, JPG, WebP, or SVG to copy Data URI, raw Base64, <img>, or CSS rules.',
      'For SVG icons, compare Base64 vs smaller UTF-8 URL-encoded Data URI sizes.',
    ],
    examples: [
      {
        title: 'Inline CSS Icons & Email Signatures',
        detail:
          'Embed lightweight icons or logos directly inside CSS stylesheets and HTML emails without external CDN requests.',
      },
    ],
    relatedSlugs: ['pdf-base64-converter', 'file-base64-validator', 'image-color-picker'],
  },
  'file-base64-validator': {
    summary:
      'Encode MP3, WAV, font, or binary files into Base64 Data URIs (with <audio> HTML snippets), or validate, clean URL-safe characters, and repair Base64 padding offline.',
    steps: [
      'Drop any audio or binary file to generate Data URI, raw Base64, and <audio> snippets.',
      'Or open Base64 Validator & Repair to inspect decoded byte length, UTF-8 text preview, and download binary output.',
    ],
    examples: [
      {
        title: 'Debug Truncated or URL-Safe Base64 Strings',
        detail:
          'Automatically normalize - and _ characters, strip whitespace, and restore missing = padding.',
      },
    ],
    relatedSlugs: ['pdf-base64-converter', 'image-base64-converter', 'jwt-debugger'],
  },
  'pos-receipt-maker': {
    summary:
      'Create fast, authentic restaurant, cafe, and retail counter receipts with saved shop profile, auto-incrementing bill numbers, GST slab summaries (CGST/SGST), cash/return calculation, and adaptive 58mm/80mm/A5/A4 thermal printing or PDF export.',
    steps: [
      'Select your printer roll width (58mm, 80mm, A5, A4, or custom mm).',
      'Enter your Shop/Restaurant Name, Address, GSTIN, and Phone once and click Save Shop Info.',
      'Add line items with Price, Qty, and per-item GST % (0–28%).',
      'Click Print or Save PDF matching your exact thermal paper width.',
    ],
    examples: [
      {
        title: 'Restaurants, Cafes & Retail Counters',
        detail:
          'Print authentic 80mm/58mm bills with Table No., Amount in Words, and GST Summary slabs without paying monthly POS software fees.',
      },
    ],
    relatedSlugs: ['invoice-generator', 'gst-calculator', 'profit-margin-calculator'],
  },
  'heart-rate-zones-calculator': {
    summary:
      'Heart Rate Zones Calculator on LocalKit.online computes all 5 cardio training zones (Recovery, Fat Burn, Aerobic, Lactate Threshold, and VO2 Max) using either the Karvonen Heart Rate Reserve (HRR) formula or Standard % Max HR—100% locally in your browser.',
    steps: [
      'Enter your Age and morning Resting Heart Rate (or leave Resting HR at the default if unknown).',
      'Optionally enter a lab-tested or watch-measured Custom Max HR.',
      'Choose Karvonen (HRR) for personalized intensity targets or Standard % Max HR.',
      'Use Zone 2 for fat burn and endurance runs, or Zone 4–5 for threshold and HIIT intervals.',
    ],
    examples: [
      {
        title: 'Marathon & Zone 2 Fat-Burn Base Training',
        detail: 'Pinpoint your exact 60–70% HRR Zone 2 bpm window to build aerobic endurance without overtraining.',
      },
      {
        title: 'VO2 Max & Lactate Threshold Intervals',
        detail: 'Target Zone 4 (80–90%) and Zone 5 (90–100%) bpm targets for 5K/10K speed workouts.',
      },
    ],
    relatedSlugs: ['running-pace-calculator', 'bmi-calculator', 'calorie-calculator'],
  },
  'audio-pitch-changer': {
    summary:
      'Audio Pitch & Key Changer lets musicians, singers, and content creators shift song pitch in semitones (-12 to +12) and adjust playback speed directly in the browser using Web Audio API—with live preview and WAV export and zero server uploads.',
    steps: [
      'Upload an MP3, WAV, M4A, or OGG audio file from your device.',
      'Drag the Pitch / Key slider (-12 to +12 semitones) to transpose the song up or down.',
      'Adjust the Playback Speed slider (0.50x to 2.00x) if needed and click Play Preview.',
      'Click Export WAV to render and save your transposed track cleanly.',
    ],
    examples: [
      {
        title: 'Karaoke & Vocal Key Transposition',
        detail: 'Drop a backing track by -2 or -3 semitones so it sits comfortably in your vocal range.',
      },
      {
        title: 'Slow-Down Practice for Musicians',
        detail: 'Slow tricky guitar or piano solos to 0.75x speed in-browser without uploading copyrighted tracks.',
      },
    ],
    relatedSlugs: ['audio-cutter', 'audio-merger-studio', 'voice-recorder-noise-gen'],
  },
  'pathology-lab-report-generator': {
    summary:
      'Pathology Lab Report Generator helps diagnostic centres and clinics produce clean, multi-page A4 printable PDF lab reports with one-click CBC, Lipid, LFT, KFT, Blood Sugar, and Thyroid templates, custom header/footer banners, separate logos, and abnormal High/Low flags.',
    steps: [
      'Click any Quick Test Panel (CBC, Lipid, LFT, KFT, Sugar, Thyroid) or combine multiple panels.',
      'Customize Lab Details, upload your Lab Logo / Header Banner / Footer Banner / Signature, and click Save Lab Info.',
      'Fill in Patient & Sample details and edit test values, units, reference ranges, or OK/H/L flags.',
      'Click Print / Save A4 Lab Report PDF for clean borderless multi-page printing.',
    ],
    examples: [
      {
        title: 'Diagnostic Centre Daily Workflow',
        detail: 'Save your NABL/ISO lab profile, letterhead banner, and pathologist signature locally so every patient report takes under 30 seconds.',
      },
      {
        title: 'Privacy-First Local Clinic Billing & Reporting',
        detail: 'Patient names, sample IDs, and clinical results never leave the lab computer.',
      },
    ],
    relatedSlugs: ['pos-receipt-maker', 'invoice-generator', 'bmi-calculator'],
  },
  'clickable-photo-link-maker': {
    summary:
      'Clickable Photo Link & QR Overlay Maker lets creators and businesses attach destination links to social photos—via scannable QR + CTA overlays for Instagram/WhatsApp Photos & Lens, clickable SVG (<a href>) exports for web/Notion/GitHub, and Open Graph redirect cards for X/Facebook/LinkedIn.',
    steps: [
      'Upload any JPG, PNG, or WebP photo or customize the sample banner.',
      'Enter your Destination URL (link to redirect users to) and Call-to-Action label.',
      'Download PNG (or Copy Photo) with an embedded QR + link pill, export Clickable SVG (<a href>), or copy the Open Graph Redirect HTML card.',
    ],
    examples: [
      {
        title: 'Instagram Stories, WhatsApp Status & Print Flyers',
        detail: 'Viewers long-press or scan the embedded QR right on the photo via iPhone Photos or Google Lens to open your website.',
      },
      {
        title: 'Clickable Social Previews & Web Images',
        detail: 'Use the Clickable SVG (<a href>) or Open Graph Redirect HTML card when sharing as a clickable link across X, Facebook, LinkedIn, or WhatsApp.',
      },
    ],
    relatedSlugs: ['qr-code-generator', 'whatsapp-link-generator', 'photo-collage-grid'],
  },
};

export function resolveToolGuide(tool?: Tool, titleFallback = 'Tool'): {
  guide: ToolGuideContent;
  relatedTools: Tool[];
} {
  if (tool && CURATED_TOOL_GUIDES[tool.slug]) {
    const g = CURATED_TOOL_GUIDES[tool.slug];
    const relatedTools = g.relatedSlugs
      .map((slug) => TOOLS.find((t) => t.slug === slug))
      .filter((t): t is Tool => Boolean(t));
    return { guide: g, relatedTools };
  }

  const name = tool?.name || titleFallback;
  const desc = tool?.description || `Fast, 100% private client-side ${name} inside your browser.`;
  const kws = tool?.keywords?.slice(0, 4) || [];
  const siblings = tool
    ? TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 3)
    : TOOLS.slice(0, 3);

  return {
    guide: {
      summary: `${name} on LocalKit.online executes 100% inside your web browser with zero server uploads, no watermarks, and no signup walls. Built for worldwide desktop and mobile workflows${kws.length ? ` including ${kws.join(', ')}` : ''}.`,
      steps: [
        `Open ${name} and select or drop your file or input—or try a built-in sample where supported.`,
        'Adjust options such as units, currency, format, quality, or sizing live.',
        'Check your result immediately on screen or in the Output Preview modal.',
        'Rename your output file if exporting and download cleanly in one click.',
      ],
      examples: [
        {
          title: 'Private Browser Execution Worldwide',
          detail: `${desc} Files and inputs stay strictly in your device RAM.`,
        },
        {
          title: 'Mobile-First & Offline PWA Ready',
          detail: 'Responsive across 375px phones, tablets, and desktops with offline support once loaded.',
        },
      ],
      relatedSlugs: siblings.map((s) => s.slug),
    },
    relatedTools: siblings,
  };
}
