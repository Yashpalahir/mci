import type { FeeBreakdown, GstMode } from '../types/receipt';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates CGST (9%), SGST (9%), round-off, and total amount from Base Fee:
 * - exclusive (default): enteredAmount is base fee; adds 9% CGST + 9% SGST on top.
 * - exempt: 0% GST; baseAmount === totalAmount.
 */
export function calculateFeeBreakdown(enteredAmount: number, gstMode: GstMode): FeeBreakdown {
  const safeAmount = Number.isFinite(enteredAmount) && enteredAmount > 0 ? enteredAmount : 0;

  if (safeAmount === 0) {
    return {
      baseAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      roundOff: 0,
      totalAmount: 0,
    };
  }

  if (gstMode === 'exempt') {
    const clean = round2(safeAmount);
    return {
      baseAmount: clean,
      cgstAmount: 0,
      sgstAmount: 0,
      roundOff: 0,
      totalAmount: clean,
    };
  }

  // exclusive: Base Fee entered -> add 9% CGST + 9% SGST on top
  const baseAmount = round2(safeAmount);
  const cgstAmount = round2(baseAmount * 0.09);
  const sgstAmount = round2(baseAmount * 0.09);
  const exactTotal = round2(baseAmount + cgstAmount + sgstAmount);
  const roundedTotal = Math.round(exactTotal);
  const roundOff = round2(roundedTotal - exactTotal);
  return {
    baseAmount,
    cgstAmount,
    sgstAmount,
    roundOff,
    totalAmount: roundedTotal,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns Indian Financial Year (April 1 - March 31) from YYYY-MM-DD, e.g.
 * 2026-12-04 -> "2026-27"
 * 2027-03-31 -> "2026-27"
 * 2027-04-01 -> "2027-28"
 */
export function getFinancialYearFromDate(isoDate?: string): string {
  const safe = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : getTodayISO();
  const [yStr, mStr] = safe.split('-');
  const year = parseInt(yStr, 10);
  const month = parseInt(mStr, 10);
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function formatFYFromStartYear(startYear: number): string {
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function getFinancialYearStart(fy: string): number {
  const parsed = parseInt((fy || '').split('-')[0], 10);
  return Number.isFinite(parsed) ? parsed : new Date().getFullYear();
}

export function getCurrentFinancialYear(): string {
  return getFinancialYearFromDate(getTodayISO());
}

export function formatReceiptNumber(receiptNo: number, financialYear?: string): string {
  const fy = financialYear && /^\d{4}-\d{2}$/.test(financialYear)
    ? financialYear
    : getCurrentFinancialYear();
  return `${receiptNo}/${fy}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(num: number): string {
  if (num === 0) return '';
  if (num < 20) return ONES[num];
  const t = Math.floor(num / 10);
  const o = num % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(num: number): string {
  const h = Math.floor(num / 100);
  const rem = num % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/**
 * Converts a numeric INR value into Indian English words (Crore, Lakh, Thousand, Hundred).
 */
export function numberToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'INR Zero Only';

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundred = rupees % 1000;

  const chunks: string[] = [];
  if (crore > 0) chunks.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh > 0) chunks.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) chunks.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) chunks.push(threeDigitsToWords(hundred));

  let result = `INR ${chunks.join(' ') || 'Zero'}`;
  if (paise > 0) {
    result += ` and ${twoDigitsToWords(paise)} Paise`;
  }
  return `${result} Only`;
}
