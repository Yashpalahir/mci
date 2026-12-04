export type PaymentMode = 'Online' | 'Cash' | 'Cheque';

export type GstMode = 'exclusive' | 'exempt';

export type CopyType = 'Original' | 'School Copy' | 'Student Copy';

export interface FeeBreakdown {
  baseAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  roundOff: number;
  totalAmount: number;
}

export interface FeeReceipt {
  id: string;
  receiptNo: number;
  financialYear: string;
  studentName: string;
  standard: string;
  academicYear: string;
  installment: string;
  courseType: string;
  feesFor: string;
  paymentDate: string; // YYYY-MM-DD
  paymentMode: PaymentMode;
  paymentRef: string; // UPI/NEFT/IMPS ref OR Cash note OR Cheque No.
  bankName: string; // Bank / App name for Online or Cheque
  chequeDate: string; // YYYY-MM-DD for Cheque
  gstMode: GstMode;
  particularLabel: string;
  baseAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  roundOff: number;
  totalAmount: number;
  copyType: CopyType;
  remarks: string;
  createdAt: string;
}

export interface SchoolSettings {
  legalName: string;
  instituteName: string;
  tagline: string;
  llpNo: string;
  panNo: string;
  tanNo: string;
  gstNo: string;
  address: string;
  contactNo: string;
  email: string;
  nextReceiptNo: number;
  defaultAcademicYear: string;
  defaultGstMode: GstMode;
  headPin: string;
}

export interface StandardFeePreset {
  standard: string;
  defaultTotalFee: number;
  defaultCourse: string;
}

export const ALL_STANDARDS: string[] = [
  'Nursery',
  'Jr. KG',
  'Sr. KG',
  '1ST',
  '2ND',
  '3RD',
  '4TH',
  '5TH',
  '6TH',
  '7TH',
  '8TH',
  '9TH',
  '10TH',
  '11TH',
  '12TH',
];

export const INSTALLMENT_OPTIONS: string[] = [
  '1ST',
  '2ND',
  '3RD',
  '4TH',
  'HALF YEARLY',
  'FULL FEE',
  'ADMISSION',
];

export const FEES_FOR_OPTIONS: string[] = [
  'Tuition & Coaching Fee',
  'School Tuition Fee',
  'Coaching Fee',
  'Hostel Fees',
  'Transport Fees',
  'Food Fees',
  'Computer Fees',
  'Admission Fee',
  'Exam & Lab Fee',
  'Material & Test Series Fee',
];

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  legalName: 'JAY MURLIDHAR EDUCATION SERVICES LLP',
  instituteName: 'SHREE MURLIDHAR CAREER INSTITUTE',
  tagline: 'NEET | IIT - JEE | FOUNDATION',
  llpNo: 'ACG - 1217',
  panNo: 'AAUFJ3070B',
  tanNo: 'AHMJ12765E',
  gstNo: '24AAUFJ3070B1ZJ',
  address: 'Opposite Iskon Temple, Near Lila Circle, Sidsar Road, Bhavnagar',
  contactNo: '9574969696',
  email: 'dpahir9696@gmail.com',
  nextReceiptNo: 1001,
  defaultAcademicYear: '2026-27',
  defaultGstMode: 'exclusive',
  headPin: '',
};
