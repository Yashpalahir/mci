import {
  DEFAULT_SCHOOL_SETTINGS,
  type CopyType,
  type FeeReceipt,
  type GstMode,
  type PaymentMode,
  type SchoolSettings,
  type StandardFeePreset,
} from '../types/receipt';
import {
  formatFYFromStartYear,
  formatReceiptNumber,
  getCurrentFinancialYear,
  getFinancialYearFromDate,
  getFinancialYearStart,
} from '../utils/currency';
import { getSupabaseClient } from './supabaseClient';

const LS_RECEIPTS_KEY = 'murlidhar_fee_receipts_v1';
const LS_SETTINGS_KEY = 'murlidhar_school_settings_v1';
const LS_PRESETS_KEY = 'murlidhar_standard_presets_v1';

interface SupabaseReceiptRow {
  id: string;
  receipt_no: number;
  student_name: string;
  roll_no: string;
  standard: string;
  group_name: string;
  medium: string;
  academic_year: string;
  installment: string;
  course_type: string;
  fees_for: string;
  payment_date: string;
  payment_mode: PaymentMode;
  payment_ref: string | null;
  bank_name: string | null;
  cheque_date: string | null;
  gst_mode: string;
  particular_label: string;
  base_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  round_off: number;
  total_amount: number;
  copy_type: CopyType;
  remarks: string | null;
  created_at: string;
}

interface SupabaseSettingsRow {
  id: number;
  legal_name: string;
  institute_name: string;
  tagline: string;
  llp_no: string;
  pan_no: string;
  tan_no: string;
  gst_no: string;
  address: string;
  contact_no: string;
  email: string;
  next_receipt_no: number;
  default_academic_year: string;
  default_gst_mode: string;
}

function cleanInstituteName(name: string | undefined): string {
  const cleaned = (name || DEFAULT_SCHOOL_SETTINGS.instituteName)
    .replace(/\s*\(MCI SCHOOL\)/gi, '')
    .trim();
  return cleaned || DEFAULT_SCHOOL_SETTINGS.instituteName;
}

function normalizeGstMode(mode: string | undefined): GstMode {
  return mode === 'exempt' ? 'exempt' : 'exclusive';
}

/**
 * Encodes (receiptNo, financialYear) into a globally unique positive integer for DB `receipt_no`:
 * - FY 2026-27: plain 1001, 1002, ...
 * - FY 2027-28+: fyStart * 100000 + seqNo (e.g., 202701001 for 1001/2027-28, 202801001 for 1001/2028-29)
 */
function encodeDbReceiptNo(seqNo: number, financialYear: string): number {
  const fyStart = getFinancialYearStart(financialYear);
  if (fyStart <= 2026) {
    return seqNo;
  }
  return fyStart * 100000 + seqNo;
}

function decodeDbReceiptNoAndFY(
  dbReceiptNo: number,
  createdAt?: string,
): { receiptNo: number; financialYear: string } {
  if (dbReceiptNo >= 200000000) {
    const fyStart = Math.floor(dbReceiptNo / 100000);
    return {
      receiptNo: dbReceiptNo % 100000,
      financialYear: formatFYFromStartYear(fyStart),
    };
  }
  const fallbackFy = createdAt
    ? getFinancialYearFromDate(createdAt.slice(0, 10))
    : '2026-27';
  return {
    receiptNo: dbReceiptNo,
    financialYear: fallbackFy,
  };
}

function rowToReceipt(row: SupabaseReceiptRow): FeeReceipt {
  const decoded = decodeDbReceiptNoAndFY(row.receipt_no, row.created_at);
  return {
    id: row.id,
    receiptNo: decoded.receiptNo,
    financialYear: decoded.financialYear,
    studentName: row.student_name,
    standard: row.standard,
    academicYear: row.academic_year,
    installment: row.installment,
    courseType: row.course_type,
    feesFor: row.fees_for,
    paymentDate: row.payment_date,
    paymentMode: row.payment_mode,
    paymentRef: row.payment_ref || '',
    bankName: row.bank_name || '',
    chequeDate: row.cheque_date || '',
    gstMode: normalizeGstMode(row.gst_mode),
    particularLabel: row.particular_label,
    baseAmount: Number(row.base_amount),
    cgstAmount: Number(row.cgst_amount),
    sgstAmount: Number(row.sgst_amount),
    roundOff: Number(row.round_off),
    totalAmount: Number(row.total_amount),
    copyType: row.copy_type,
    remarks: row.remarks || '',
    createdAt: row.created_at,
  };
}

function receiptToRow(r: FeeReceipt): Omit<SupabaseReceiptRow, 'created_at'> {
  return {
    id: r.id,
    receipt_no: encodeDbReceiptNo(r.receiptNo, r.financialYear),
    student_name: r.studentName,
    roll_no: '',
    standard: r.standard,
    group_name: '',
    medium: '',
    academic_year: r.academicYear,
    installment: r.installment,
    course_type: r.courseType,
    fees_for: r.feesFor,
    payment_date: r.paymentDate,
    payment_mode: r.paymentMode,
    payment_ref: r.paymentRef || '',
    bank_name: r.bankName || '',
    cheque_date: r.chequeDate || null,
    gst_mode: r.gstMode,
    particular_label: r.particularLabel,
    base_amount: r.baseAmount,
    cgst_amount: r.cgstAmount,
    sgst_amount: r.sgstAmount,
    round_off: r.roundOff,
    total_amount: r.totalAmount,
    copy_type: r.copyType,
    remarks: r.remarks || '',
  };
}

/**
 * Computes the next sequential receipt number for TODAY's Financial Year (April 1 - March 31).
 * Independent of the user-selected Date of Payment.
 * Automatically resets to 1001 on every April 1st (2027 -> 1001/2027-28, 2028 -> 1001/2028-29...).
 */
export function computeNextReceiptNoForCurrentFY(receipts: FeeReceipt[]): number {
  const currentFy = getCurrentFinancialYear();
  const maxInFy = receipts.reduce((max, r) => {
    const rFy = r.financialYear || getFinancialYearFromDate(r.createdAt?.slice(0, 10));
    if (rFy === currentFy && r.receiptNo > max) {
      return r.receiptNo;
    }
    return max;
  }, 0);

  return maxInFy > 0 ? maxInFy + 1 : 1001;
}

export function loadLocalReceipts(): FeeReceipt[] {
  try {
    const raw = localStorage.getItem(LS_RECEIPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Array<Partial<FeeReceipt>>).map((r) => ({
      ...(r as FeeReceipt),
      financialYear:
        r.financialYear || getFinancialYearFromDate(r.createdAt?.slice(0, 10)),
    }));
  } catch {
    return [];
  }
}

export function saveLocalReceipts(receipts: FeeReceipt[]): void {
  localStorage.setItem(LS_RECEIPTS_KEY, JSON.stringify(receipts));
}

export function loadLocalSettings(): SchoolSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_SCHOOL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SchoolSettings>;
    return {
      ...DEFAULT_SCHOOL_SETTINGS,
      ...parsed,
      instituteName: cleanInstituteName(parsed.instituteName),
      defaultGstMode: normalizeGstMode(parsed.defaultGstMode),
      defaultAcademicYear: getCurrentFinancialYear(),
    };
  } catch {
    return DEFAULT_SCHOOL_SETTINGS;
  }
}

export function saveLocalSettings(settings: SchoolSettings): void {
  localStorage.setItem(
    LS_SETTINGS_KEY,
    JSON.stringify({
      ...settings,
      instituteName: cleanInstituteName(settings.instituteName),
    }),
  );
}

export function loadLocalPresets(): StandardFeePreset[] {
  try {
    const raw = localStorage.getItem(LS_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StandardFeePreset[]) : [];
  } catch {
    return [];
  }
}

export async function fetchAllData(useCloud: boolean): Promise<{
  receipts: FeeReceipt[];
  settings: SchoolSettings;
  presets: StandardFeePreset[];
}> {
  const client = useCloud ? getSupabaseClient() : null;

  if (!client) {
    const receipts = loadLocalReceipts();
    const localSettings = loadLocalSettings();
    return {
      receipts,
      settings: {
        ...localSettings,
        nextReceiptNo: computeNextReceiptNoForCurrentFY(receipts),
      },
      presets: loadLocalPresets(),
    };
  }

  const [receiptsRes, settingsRes, presetsRes] = await Promise.all([
    client.from('receipts').select('*').order('created_at', { ascending: false }),
    client.from('school_settings').select('*').eq('id', 1).maybeSingle(),
    client.from('standard_fee_presets').select('*'),
  ]);

  if (receiptsRes.error) throw new Error(receiptsRes.error.message);
  if (settingsRes.error) throw new Error(settingsRes.error.message);
  if (presetsRes.error) throw new Error(presetsRes.error.message);

  const receipts = ((receiptsRes.data || []) as SupabaseReceiptRow[]).map(rowToReceipt);

  const localSettings = loadLocalSettings();
  let settings = localSettings;
  if (settingsRes.data) {
    const s = settingsRes.data as SupabaseSettingsRow;
    settings = {
      ...localSettings,
      legalName: s.legal_name,
      instituteName: cleanInstituteName(s.institute_name),
      tagline: s.tagline,
      llpNo: s.llp_no,
      panNo: s.pan_no,
      tanNo: s.tan_no,
      gstNo: s.gst_no,
      address: s.address,
      contactNo: s.contact_no,
      email: s.email,
      nextReceiptNo: computeNextReceiptNoForCurrentFY(receipts),
      defaultAcademicYear: getCurrentFinancialYear(),
      defaultGstMode: 'exclusive',
    };
  } else {
    settings = {
      ...localSettings,
      nextReceiptNo: computeNextReceiptNoForCurrentFY(receipts),
      defaultAcademicYear: getCurrentFinancialYear(),
    };
  }

  const presets: StandardFeePreset[] = (
    (presetsRes.data || []) as Array<{
      standard: string;
      default_total_fee: number;
      default_course: string;
    }>
  ).map((p) => ({
    standard: p.standard,
    defaultTotalFee: Number(p.default_total_fee),
    defaultCourse: p.default_course,
  }));

  return { receipts, settings, presets };
}

export async function upsertReceiptRecord(
  receipt: FeeReceipt,
  nextReceiptNo: number,
  useCloud: boolean,
): Promise<void> {
  const client = useCloud ? getSupabaseClient() : null;

  if (!client) {
    const existing = loadLocalReceipts();
    const idx = existing.findIndex((item) => item.id === receipt.id);
    const updated =
      idx >= 0
        ? existing.map((item) => (item.id === receipt.id ? receipt : item))
        : [receipt, ...existing];
    saveLocalReceipts(updated);

    const settings = loadLocalSettings();
    saveLocalSettings({ ...settings, nextReceiptNo });
    return;
  }

  const { error } = await client.from('receipts').upsert(receiptToRow(receipt), {
    onConflict: 'id',
  });
  if (error) throw new Error(error.message);

  const { error: settingsError } = await client
    .from('school_settings')
    .update({ next_receipt_no: nextReceiptNo })
    .eq('id', 1);
  if (settingsError) throw new Error(settingsError.message);
}

export async function deleteReceiptRecord(id: string, useCloud: boolean): Promise<void> {
  const client = useCloud ? getSupabaseClient() : null;

  if (!client) {
    const existing = loadLocalReceipts();
    saveLocalReceipts(existing.filter((item) => item.id !== id));
    return;
  }

  const { error } = await client.from('receipts').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export function exportReceiptsToCSV(receipts: FeeReceipt[]): string {
  const headers = [
    'Receipt No',
    'Payment Date',
    'Student Name',
    'Standard',
    'Academic Year',
    'Installment',
    'Course',
    'Fees For',
    'Payment Mode',
    'Reference / Cheque No',
    'Bank Name',
    'GST Mode',
    'Base Fee Amount',
    'CGST (9%)',
    'SGST (9%)',
    'Round Off',
    'Total Amount',
    'Remarks',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = receipts.map((r) =>
    [
      formatReceiptNumber(r.receiptNo, r.financialYear),
      r.paymentDate,
      r.studentName,
      r.standard,
      r.academicYear,
      r.installment,
      r.courseType,
      r.feesFor,
      r.paymentMode,
      r.paymentRef,
      r.bankName,
      r.gstMode,
      r.baseAmount.toFixed(2),
      r.cgstAmount.toFixed(2),
      r.sgstAmount.toFixed(2),
      r.roundOff.toFixed(2),
      r.totalAmount.toFixed(2),
      r.remarks,
    ]
      .map(escapeCsv)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
