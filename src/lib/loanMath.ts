export type InterestMode = 'reducing' | 'flat' | 'simple' | 'compound';

export interface LoanInput {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  interestMode: InterestMode;
  compoundFrequency?: 1 | 4 | 12;
  extraMonthly?: number;
  extraYearly?: number;
  lumpSumAmount?: number;
  lumpSumMonth?: number;
  stepUpPercent?: number;
  processingFeeType?: 'percent' | 'fixed';
  processingFeeValue?: number;
  otherFees?: number;
}

export interface AmortizationMonthRow {
  month: number;
  openingBalance: number;
  emiPaid: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  totalPayment: number;
  closingBalance: number;
}

export interface AmortizationYearRow {
  year: number;
  openingBalance: number;
  principalPaid: number;
  interestPaid: number;
  extraPaid: number;
  totalPayment: number;
  closingBalance: number;
}

export interface LoanCalculationResult {
  baseEmi: number;
  totalInterest: number;
  totalPrincipal: number;
  upfrontFees: number;
  totalPaymentWithPrincipal: number;
  totalCostIncludingFees: number;
  actualMonths: number;
  baselineInterest: number;
  baselineTotalPayment: number;
  interestSaved: number;
  monthsSaved: number;
  effectiveApr: number;
  interestRatioPercent: number;
  monthlySchedule: AmortizationMonthRow[];
  yearlySchedule: AmortizationYearRow[];
}

export function computeProcessingFees(
  principal: number,
  feeType: 'percent' | 'fixed' = 'percent',
  feeValue = 0,
  otherFees = 0
): number {
  const safePrincipal = Math.max(0, principal);
  const safeFeeVal = Math.max(0, feeValue);
  const safeOther = Math.max(0, otherFees);
  const proc = feeType === 'percent' ? (safePrincipal * safeFeeVal) / 100 : safeFeeVal;
  return proc + safeOther;
}

/**
 * Standard reducing-balance monthly EMI formula.
 */
export function calculateStandardEmi(principal: number, annualRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  if (annualRate <= 0) return principal / months;
  const r = annualRate / 12 / 100;
  const factor = Math.pow(1 + r, months);
  return (principal * r * factor) / (factor - 1);
}

/**
 * Computes annual effective APR via bisection so NPV(cashflows, r_m) = principal - upfrontFees.
 */
export function solveEffectiveApr(netDisbursed: number, cashflows: number[]): number {
  if (netDisbursed <= 0 || cashflows.length === 0) return 0;
  const totalOut = cashflows.reduce((s, c) => s + c, 0);
  if (totalOut <= netDisbursed) return 0;

  let low = 0;
  let high = 0.25; // up to 300% nominal APR monthly
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    let npv = 0;
    for (let k = 0; k < cashflows.length; k++) {
      npv += cashflows[k] / Math.pow(1 + mid, k + 1);
    }
    if (npv > netDisbursed) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return ((low + high) / 2) * 12 * 100;
}

/**
 * Computes remaining principal after `paidMonths` payments under standard reducing or flat schedules.
 */
export function calculateRemainingPrincipal(
  principal: number,
  annualRate: number,
  totalMonths: number,
  paidMonths: number,
  interestMode: InterestMode = 'reducing'
): { remainingPrincipal: number; remainingInterestBaseline: number; monthlyEmi: number } {
  const p = Math.max(0, principal);
  const n = Math.max(1, Math.round(totalMonths));
  const k = Math.max(0, Math.min(n, Math.round(paidMonths)));

  if (interestMode === 'flat') {
    const totalInterest = p * (Math.max(0, annualRate) / 100) * (n / 12);
    const totalPayable = p + totalInterest;
    const emi = totalPayable / n;
    const principalPerMonth = p / n;
    const interestPerMonth = totalInterest / n;
    const remainingPrincipal = Math.max(0, p - principalPerMonth * k);
    const remainingInterestBaseline = Math.max(0, interestPerMonth * (n - k));
    return { remainingPrincipal, remainingInterestBaseline, monthlyEmi: emi };
  }

  const emi = calculateStandardEmi(p, annualRate, n);
  const r = Math.max(0, annualRate) / 12 / 100;
  let bal = p;
  for (let m = 1; m <= k; m++) {
    const interest = bal * r;
    const prin = Math.min(bal, emi - interest);
    bal = Math.max(0, bal - prin);
  }
  const remainingMonths = n - k;
  const remainingInterestBaseline = Math.max(0, emi * remainingMonths - bal);
  return { remainingPrincipal: bal, remainingInterestBaseline, monthlyEmi: emi };
}

function buildYearlySchedule(monthlySchedule: AmortizationMonthRow[]): AmortizationYearRow[] {
  const years: AmortizationYearRow[] = [];
  for (let i = 0; i < monthlySchedule.length; i += 12) {
    const chunk = monthlySchedule.slice(i, i + 12);
    if (chunk.length === 0) continue;
    years.push({
      year: Math.floor(i / 12) + 1,
      openingBalance: chunk[0].openingBalance,
      principalPaid: chunk.reduce((s, r) => s + r.principalPaid, 0),
      interestPaid: chunk.reduce((s, r) => s + r.interestPaid, 0),
      extraPaid: chunk.reduce((s, r) => s + r.extraPaid, 0),
      totalPayment: chunk.reduce((s, r) => s + r.totalPayment, 0),
      closingBalance: chunk[chunk.length - 1].closingBalance,
    });
  }
  return years;
}

/**
 * Full single-loan solver supporting Reducing Balance, Flat Rate, Simple Interest, and Compound Interest,
 * plus prepayments, EMI step-ups, processing fees, and effective APR.
 */
export function calculateLoanDetails(input: LoanInput): LoanCalculationResult {
  const principal = Math.max(0, input.principal || 0);
  const annualRate = Math.max(0, input.annualRate || 0);
  const tenureMonths = Math.max(1, Math.round(input.tenureMonths || 1));
  const mode = input.interestMode;
  const upfrontFees = computeProcessingFees(
    principal,
    input.processingFeeType,
    input.processingFeeValue,
    input.otherFees
  );

  if (principal <= 0) {
    return {
      baseEmi: 0,
      totalInterest: 0,
      totalPrincipal: 0,
      upfrontFees,
      totalPaymentWithPrincipal: 0,
      totalCostIncludingFees: upfrontFees,
      actualMonths: 0,
      baselineInterest: 0,
      baselineTotalPayment: 0,
      interestSaved: 0,
      monthsSaved: 0,
      effectiveApr: 0,
      interestRatioPercent: 0,
      monthlySchedule: [],
      yearlySchedule: [],
    };
  }

  // Flat Interest Rate
  if (mode === 'flat') {
    const totalInterest = principal * (annualRate / 100) * (tenureMonths / 12);
    const totalPayment = principal + totalInterest;
    const emi = totalPayment / tenureMonths;
    const monthlyPrin = principal / tenureMonths;
    const monthlyInt = totalInterest / tenureMonths;
    const schedule: AmortizationMonthRow[] = [];
    let bal = principal;
    for (let m = 1; m <= tenureMonths; m++) {
      const opening = bal;
      const prin = m === tenureMonths ? opening : monthlyPrin;
      bal = Math.max(0, opening - prin);
      schedule.push({
        month: m,
        openingBalance: opening,
        emiPaid: emi,
        principalPaid: prin,
        interestPaid: monthlyInt,
        extraPaid: 0,
        totalPayment: emi,
        closingBalance: bal,
      });
    }
    const netDisbursed = Math.max(1, principal - upfrontFees);
    const effectiveApr = solveEffectiveApr(
      netDisbursed,
      schedule.map((r) => r.totalPayment)
    );
    return {
      baseEmi: emi,
      totalInterest,
      totalPrincipal: principal,
      upfrontFees,
      totalPaymentWithPrincipal: totalPayment,
      totalCostIncludingFees: totalPayment + upfrontFees,
      actualMonths: tenureMonths,
      baselineInterest: totalInterest,
      baselineTotalPayment: totalPayment,
      interestSaved: 0,
      monthsSaved: 0,
      effectiveApr,
      interestRatioPercent: totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0,
      monthlySchedule: schedule,
      yearlySchedule: buildYearlySchedule(schedule),
    };
  }

  // Simple Interest (bullet or equal installment view)
  if (mode === 'simple') {
    const totalInterest = principal * (annualRate / 100) * (tenureMonths / 12);
    const totalPayment = principal + totalInterest;
    const monthlyEq = totalPayment / tenureMonths;
    const monthlyPrin = principal / tenureMonths;
    const monthlyInt = totalInterest / tenureMonths;
    const schedule: AmortizationMonthRow[] = [];
    let bal = principal;
    for (let m = 1; m <= tenureMonths; m++) {
      const opening = bal;
      const prin = m === tenureMonths ? opening : monthlyPrin;
      bal = Math.max(0, opening - prin);
      schedule.push({
        month: m,
        openingBalance: opening,
        emiPaid: monthlyEq,
        principalPaid: prin,
        interestPaid: monthlyInt,
        extraPaid: 0,
        totalPayment: monthlyEq,
        closingBalance: bal,
      });
    }
    const effectiveApr = upfrontFees > 0
      ? solveEffectiveApr(Math.max(1, principal - upfrontFees), schedule.map((r) => r.totalPayment))
      : annualRate;
    return {
      baseEmi: monthlyEq,
      totalInterest,
      totalPrincipal: principal,
      upfrontFees,
      totalPaymentWithPrincipal: totalPayment,
      totalCostIncludingFees: totalPayment + upfrontFees,
      actualMonths: tenureMonths,
      baselineInterest: totalInterest,
      baselineTotalPayment: totalPayment,
      interestSaved: 0,
      monthsSaved: 0,
      effectiveApr,
      interestRatioPercent: totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0,
      monthlySchedule: schedule,
      yearlySchedule: buildYearlySchedule(schedule),
    };
  }

  // Compound Interest (Accruing debt without interim payments, or lump-sum payoff breakdown)
  if (mode === 'compound') {
    const freq = input.compoundFrequency || 12;
    const years = tenureMonths / 12;
    const totalPayment = principal * Math.pow(1 + annualRate / 100 / freq, freq * years);
    const totalInterest = totalPayment - principal;
    const monthlyAvg = totalPayment / tenureMonths;
    const schedule: AmortizationMonthRow[] = [];
    let runningBalance = principal;
    const monthlyEffectiveRate = Math.pow(1 + annualRate / 100 / freq, freq / 12) - 1;
    for (let m = 1; m <= tenureMonths; m++) {
      const opening = runningBalance;
      const accrued = opening * monthlyEffectiveRate;
      const closing = opening + accrued;
      runningBalance = closing;
      schedule.push({
        month: m,
        openingBalance: opening,
        emiPaid: m === tenureMonths ? totalPayment : 0,
        principalPaid: m === tenureMonths ? principal : 0,
        interestPaid: accrued,
        extraPaid: 0,
        totalPayment: m === tenureMonths ? totalPayment : 0,
        closingBalance: m === tenureMonths ? 0 : closing,
      });
    }
    const effectiveApr = (Math.pow(1 + annualRate / 100 / freq, freq) - 1) * 100;
    return {
      baseEmi: monthlyAvg,
      totalInterest,
      totalPrincipal: principal,
      upfrontFees,
      totalPaymentWithPrincipal: totalPayment,
      totalCostIncludingFees: totalPayment + upfrontFees,
      actualMonths: tenureMonths,
      baselineInterest: totalInterest,
      baselineTotalPayment: totalPayment,
      interestSaved: 0,
      monthsSaved: 0,
      effectiveApr,
      interestRatioPercent: totalPayment > 0 ? (totalInterest / totalPayment) * 100 : 0,
      monthlySchedule: schedule,
      yearlySchedule: buildYearlySchedule(schedule),
    };
  }

  // Standard Reducing Balance (EMI) + optional prepayments & annual step-up
  const baseEmi = calculateStandardEmi(principal, annualRate, tenureMonths);
  const r = annualRate / 12 / 100;
  const baselineTotalPayment = baseEmi * tenureMonths;
  const baselineInterest = Math.max(0, baselineTotalPayment - principal);

  const extraMonthly = Math.max(0, input.extraMonthly || 0);
  const extraYearly = Math.max(0, input.extraYearly || 0);
  const lumpSumAmount = Math.max(0, input.lumpSumAmount || 0);
  const lumpSumMonth = Math.max(1, Math.round(input.lumpSumMonth || 12));
  const stepUpPercent = Math.max(0, input.stepUpPercent || 0);

  const schedule: AmortizationMonthRow[] = [];
  let balance = principal;
  let totalInterest = 0;
  let month = 0;

  while (balance > 0.01 && month < tenureMonths + 600) {
    month += 1;
    const yearIndex = Math.floor((month - 1) / 12);
    const currentScheduledEmi =
      stepUpPercent > 0 ? baseEmi * Math.pow(1 + stepUpPercent / 100, yearIndex) : baseEmi;

    const opening = balance;
    const interest = opening * r;

    // Regular EMI portion
    let regularPrincipal = currentScheduledEmi - interest;
    let actualEmiPaid = currentScheduledEmi;

    if (regularPrincipal >= opening) {
      regularPrincipal = opening;
      actualEmiPaid = opening + interest;
    }

    let remainingAfterEmi = Math.max(0, opening - regularPrincipal);

    // Extra prepayments
    let extra = extraMonthly;
    if (extraYearly > 0 && month % 12 === 0) {
      extra += extraYearly;
    }
    if (lumpSumAmount > 0 && month === lumpSumMonth) {
      extra += lumpSumAmount;
    }

    extra = Math.min(remainingAfterEmi, extra);
    const closing = Math.max(0, remainingAfterEmi - extra);
    const totalPrincipalPaid = regularPrincipal + extra;
    const totalMonthPayment = actualEmiPaid + extra;

    totalInterest += interest;
    balance = closing;

    schedule.push({
      month,
      openingBalance: opening,
      emiPaid: actualEmiPaid,
      principalPaid: totalPrincipalPaid,
      interestPaid: interest,
      extraPaid: extra,
      totalPayment: totalMonthPayment,
      closingBalance: closing,
    });
  }

  const totalPaymentWithPrincipal = principal + totalInterest;
  const hasModifications =
    extraMonthly > 0 || extraYearly > 0 || lumpSumAmount > 0 || stepUpPercent > 0;
  const interestSaved = hasModifications ? Math.max(0, baselineInterest - totalInterest) : 0;
  const monthsSaved = hasModifications ? Math.max(0, tenureMonths - schedule.length) : 0;

  const netDisbursed = Math.max(1, principal - upfrontFees);
  const effectiveApr =
    upfrontFees > 0
      ? solveEffectiveApr(
          netDisbursed,
          schedule.map((row) => row.totalPayment)
        )
      : annualRate;

  return {
    baseEmi,
    totalInterest,
    totalPrincipal: principal,
    upfrontFees,
    totalPaymentWithPrincipal,
    totalCostIncludingFees: totalPaymentWithPrincipal + upfrontFees,
    actualMonths: schedule.length,
    baselineInterest,
    baselineTotalPayment,
    interestSaved,
    monthsSaved,
    effectiveApr,
    interestRatioPercent:
      totalPaymentWithPrincipal > 0 ? (totalInterest / totalPaymentWithPrincipal) * 100 : 0,
    monthlySchedule: schedule,
    yearlySchedule: buildYearlySchedule(schedule),
  };
}
