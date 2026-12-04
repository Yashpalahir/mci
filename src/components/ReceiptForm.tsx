import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  CreditCard,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ALL_STANDARDS,
  FEES_FOR_OPTIONS,
  INSTALLMENT_OPTIONS,
  type CopyType,
  type FeeReceipt,
  type GstMode,
  type PaymentMode,
  type SchoolSettings,
  type StandardFeePreset,
} from '../types/receipt';
import {
  calculateFeeBreakdown,
  formatINR,
  formatReceiptNumber,
  getCurrentFinancialYear,
  getTodayISO,
} from '../utils/currency';
import { computeNextReceiptNoForCurrentFY } from '../lib/storage';
import { ReceiptPreview } from './ReceiptPreview';

interface ReceiptFormProps {
  settings: SchoolSettings;
  receipts: FeeReceipt[];
  presets: StandardFeePreset[];
  editingReceipt: FeeReceipt | null;
  prefillStudent?: Partial<FeeReceipt> | null;
  onSaveReceipt: (receipt: FeeReceipt, andPrint: boolean) => Promise<void>;
  onCancelEdit: () => void;
}

const MODE_CARDS: Array<{
  mode: PaymentMode;
  label: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { mode: 'Online', label: 'Online', sub: 'UPI / NEFT / IMPS', icon: CreditCard },
  { mode: 'Cash', label: 'Cash', sub: 'Counter Cash', icon: Banknote },
  { mode: 'Cheque', label: 'Cheque', sub: 'Bank Cheque / DD', icon: Building2 },
];

export const ReceiptForm: React.FC<ReceiptFormProps> = ({
  settings,
  receipts,
  presets,
  editingReceipt,
  prefillStudent,
  onSaveReceipt,
  onCancelEdit,
}) => {
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const currentFy = getCurrentFinancialYear();
  const [receiptNo, setReceiptNo] = useState<number>(() =>
    computeNextReceiptNoForCurrentFY(receipts),
  );
  const [financialYear, setFinancialYear] = useState<string>(currentFy);
  const [studentName, setStudentName] = useState('');
  const [standard, setStandard] = useState('12TH');
  const [academicYear, setAcademicYear] = useState(currentFy);
  const [installment, setInstallment] = useState('1ST');
  const [courseType, setCourseType] = useState('School + Foundation');
  const [feesFor, setFeesFor] = useState('Tuition & Coaching Fee');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Online');
  const [paymentRef, setPaymentRef] = useState('');
  const [bankName, setBankName] = useState('');
  const [chequeDate, setChequeDate] = useState(getTodayISO());
  const [gstMode, setGstMode] = useState<GstMode>('exclusive');
  const [enteredAmount, setEnteredAmount] = useState<string>('5000');
  const [particularLabel, setParticularLabel] = useState('');
  const [copyType, setCopyType] = useState<CopyType>('Original');
  const [dualCopyPrint, setDualCopyPrint] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (editingReceipt) {
      setReceiptNo(editingReceipt.receiptNo);
      setFinancialYear(editingReceipt.financialYear);
      setStudentName(editingReceipt.studentName);
      setStandard(editingReceipt.standard);
      setAcademicYear(editingReceipt.academicYear);
      setInstallment(editingReceipt.installment);
      setCourseType(editingReceipt.courseType);
      setFeesFor(editingReceipt.feesFor);
      setPaymentDate(editingReceipt.paymentDate);
      setPaymentMode(editingReceipt.paymentMode);
      setPaymentRef(editingReceipt.paymentRef);
      setBankName(editingReceipt.bankName);
      setChequeDate(editingReceipt.chequeDate || editingReceipt.paymentDate);
      setGstMode(editingReceipt.gstMode === 'exempt' ? 'exempt' : 'exclusive');
      setEnteredAmount(String(editingReceipt.baseAmount));
      setParticularLabel(editingReceipt.particularLabel);
      setCopyType(editingReceipt.copyType);
      setRemarks(editingReceipt.remarks);
      setFormError('');
      return;
    }

    if (prefillStudent) {
      setReceiptNo(computeNextReceiptNoForCurrentFY(receipts));
      setFinancialYear(getCurrentFinancialYear());
      setStudentName(prefillStudent.studentName || '');
      setStandard(prefillStudent.standard || '12TH');
      setAcademicYear(prefillStudent.academicYear || settings.defaultAcademicYear);
      setInstallment(prefillStudent.installment || '2ND');
      setCourseType(prefillStudent.courseType || 'School + Foundation');
      setFeesFor(prefillStudent.feesFor || 'Tuition & Coaching Fee');
      setPaymentDate(getTodayISO());
      setPaymentMode('Online');
      setPaymentRef('');
      setBankName('');
      setChequeDate(getTodayISO());
      setFormError('');
    }
  }, [editingReceipt, prefillStudent, settings.nextReceiptNo, settings.defaultAcademicYear]);

  // Receipt No. and Financial Year follow TODAY's real calendar date (April 1 rollover),
  // completely independent of the Date of Payment chosen by the Head.
  useEffect(() => {
    if (!editingReceipt) {
      const activeFy = getCurrentFinancialYear();
      setFinancialYear(activeFy);
      setReceiptNo(computeNextReceiptNoForCurrentFY(receipts));
      setAcademicYear(activeFy);
    }
  }, [receipts, editingReceipt]);

  const numericEntered = parseFloat(enteredAmount) || 0;
  const breakdown = useMemo(
    () => calculateFeeBreakdown(numericEntered, gstMode),
    [numericEntered, gstMode],
  );

  const matchingPreset = useMemo(
    () => presets.find((p) => p.standard === standard && p.defaultTotalFee > 0),
    [presets, standard],
  );

  const liveReceipt: FeeReceipt = useMemo(
    () => ({
      id: editingReceipt?.id || crypto.randomUUID(),
      receiptNo: Number(receiptNo) || settings.nextReceiptNo,
      financialYear,
      studentName: studentName.trim().toUpperCase(),
      standard,
      academicYear: academicYear.trim() || settings.defaultAcademicYear,
      installment,
      courseType: courseType.trim() || 'School + Foundation',
      feesFor,
      paymentDate,
      paymentMode,
      paymentRef: paymentRef.trim(),
      bankName: bankName.trim(),
      chequeDate: paymentMode === 'Cheque' ? chequeDate : '',
      gstMode,
      particularLabel:
        particularLabel.trim() || `COACHING / TUITION FEE INCOME STD-${standard.toUpperCase()}`,
      baseAmount: breakdown.baseAmount,
      cgstAmount: breakdown.cgstAmount,
      sgstAmount: breakdown.sgstAmount,
      roundOff: breakdown.roundOff,
      totalAmount: breakdown.totalAmount,
      copyType,
      remarks: remarks.trim(),
      createdAt: editingReceipt?.createdAt || new Date().toISOString(),
    }),
    [
      editingReceipt,
      receiptNo,
      financialYear,
      settings.nextReceiptNo,
      settings.defaultAcademicYear,
      studentName,
      standard,
      academicYear,
      installment,
      courseType,
      feesFor,
      paymentDate,
      paymentMode,
      paymentRef,
      bankName,
      chequeDate,
      gstMode,
      particularLabel,
      breakdown,
      copyType,
      remarks,
    ],
  );

  const handleModeChange = (mode: PaymentMode) => {
    setPaymentMode(mode);
    setFormError('');
  };

  const handleReset = () => {
    onCancelEdit();
    setReceiptNo(settings.nextReceiptNo);
    setStudentName('');
    setPaymentDate(getTodayISO());
    setPaymentMode('Online');
    setPaymentRef('');
    setBankName('');
    setChequeDate(getTodayISO());
    setParticularLabel('');
    setRemarks('');
    setFormError('');
  };

  const handleSubmit = async (andPrint: boolean) => {
    if (!studentName.trim()) {
      setFormError('Please enter Student Name.');
      return;
    }
    if (!paymentDate) {
      setFormError('Please select Date of Payment.');
      return;
    }
    if (breakdown.baseAmount <= 0) {
      setFormError('Please enter a valid Base Fee Amount greater than 0.');
      return;
    }

    // Online and Cheque fields are compulsory; Cash needs no compulsory extra field
    if (paymentMode === 'Online') {
      if (!paymentRef.trim()) {
        setFormError('Please enter UTR / UPI / Transaction Reference for Online payment.');
        return;
      }
      if (!bankName.trim()) {
        setFormError('Please enter App / Bank Name for Online payment.');
        return;
      }
    } else if (paymentMode === 'Cheque') {
      if (!paymentRef.trim()) {
        setFormError('Please enter Cheque / DD Number.');
        return;
      }
      if (!bankName.trim()) {
        setFormError('Please enter Bank Name for Cheque payment.');
        return;
      }
      if (!chequeDate) {
        setFormError('Please select Cheque Date.');
        return;
      }
    }

    setFormError('');
    setSaving(true);
    try {
      await onSaveReceipt(liveReceipt, andPrint);
      if (!editingReceipt) {
        setStudentName('');
        setPaymentRef('');
        setBankName('');
        setRemarks('');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save receipt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Receipt Entry Form */}
      <div className="no-print xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingReceipt
                ? `Edit Receipt ${formatReceiptNumber(editingReceipt.receiptNo, editingReceipt.financialYear)}`
                : 'Create Fee Receipt'}
            </h2>
            <p className="text-xs text-slate-500">
              Fill student details & select payment mode — preview updates live
            </p>
          </div>
          {(editingReceipt || studentName) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {editingReceipt ? 'Cancel Edit' : 'Reset'}
            </button>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {formError}
          </div>
        )}

        {/* 1. Payment Mode Selection (All Fields Compulsory) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
            1. Select Payment Mode *
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {MODE_CARDS.map(({ mode, label, sub, icon: Icon }) => {
              const active = paymentMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleModeChange(mode)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all ${
                    active
                      ? 'border-brand-navy bg-brand-navy/5 text-brand-navy ring-2 ring-brand-navy/20 shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-1 ${active ? 'text-brand-navy' : 'text-slate-400'}`} />
                  <span className="text-xs font-bold">{label}</span>
                  <span className="text-[10px] text-slate-500 leading-tight mt-0.5">{sub}</span>
                </button>
              );
            })}
          </div>

          {/* Compulsory Mode Details */}
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200/80">
            {paymentMode === 'Online' && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    UTR / UPI / Transaction Ref *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. UPI/4298123456"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    App / Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. GPay / SBI / HDFC"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                  />
                </div>
              </>
            )}

            {paymentMode === 'Cash' && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Cash Note / Voucher Ref (Optional)
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. Received at Head Office Counter"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                />
              </div>
            )}

            {paymentMode === 'Cheque' && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Cheque / DD Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. 004512"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. Bank of Baroda"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Cheque Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={chequeDate}
                    onChange={(e) => setChequeDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* 2. Student & Standard Info (No Roll No, No Group, No Medium) */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            2. Student & Standard Details
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Receipt No. (Auto)
              </label>
              <input
                type="text"
                readOnly
                value={formatReceiptNumber(receiptNo, financialYear)}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 text-xs font-extrabold text-brand-navy cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Date of Payment *
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Student Name *
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. PARTH RAMBHAI CHOPDA"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold uppercase focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Standard *
              </label>
              <select
                value={standard}
                onChange={(e) => setStandard(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-bold focus:border-brand-navy focus:outline-none"
              >
                {ALL_STANDARDS.map((std) => (
                  <option key={std} value={std}>
                    {std}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Installment
              </label>
              <select
                value={installment}
                onChange={(e) => setInstallment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold focus:border-brand-navy focus:outline-none"
              >
                {INSTALLMENT_OPTIONS.map((inst) => (
                  <option key={inst} value={inst}>
                    {inst}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Terms / Year
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026-27"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-brand-navy focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Course / Stream
              </label>
              <input
                type="text"
                value={courseType}
                onChange={(e) => setCourseType(e.target.value)}
                placeholder="NEET / JEE / School"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Fees For *
              </label>
              <select
                value={feesFor}
                onChange={(e) => setFeesFor(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold focus:border-brand-navy focus:outline-none"
              >
                {FEES_FOR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Base Fee Amount + GST Added on Top */}
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              3. Base Fee & GST Calculation
            </label>
            {matchingPreset && (
              <button
                type="button"
                onClick={() => {
                  setEnteredAmount(String(matchingPreset.defaultTotalFee));
                  if (matchingPreset.defaultCourse) {
                    setCourseType(matchingPreset.defaultCourse);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Sparkles className="w-3 h-3" />
                Apply Std {standard} Fee (₹{formatINR(matchingPreset.defaultTotalFee)})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Base Fee Amount (₹) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={enteredAmount}
                onChange={(e) => setEnteredAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-extrabold text-slate-900 focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                GST Mode
              </label>
              <select
                value={gstMode}
                onChange={(e) => setGstMode(e.target.value as GstMode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold focus:border-brand-navy focus:outline-none"
              >
                <option value="exclusive">Base + 18% GST (9% + 9%)</option>
                <option value="exempt">0% GST Exempt (Tuition)</option>
              </select>
            </div>
          </div>

          {/* Live Breakdown Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Base Fee (Entered)</span>
              <span className="font-semibold tabular-nums">₹ {formatINR(breakdown.baseAmount)}</span>
            </div>
            {gstMode !== 'exempt' && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>+ CGST Output (9%)</span>
                  <span className="tabular-nums">₹ {formatINR(breakdown.cgstAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>+ SGST Output (9%)</span>
                  <span className="tabular-nums">₹ {formatINR(breakdown.sgstAmount)}</span>
                </div>
              </>
            )}
            {breakdown.roundOff !== 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Round Off</span>
                <span className="tabular-nums">
                  {breakdown.roundOff > 0 ? '+' : ''}
                  {breakdown.roundOff.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1.5 font-extrabold text-slate-900 text-sm">
              <span>Total Payable (Incl. GST)</span>
              <span className="text-brand-navy tabular-nums">₹ {formatINR(breakdown.totalAmount)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Particulars Label
              </label>
              <input
                type="text"
                value={particularLabel}
                onChange={(e) => setParticularLabel(e.target.value)}
                placeholder={`COACHING / TUITION FEE INCOME STD-${standard}`}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Remarks
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Any note on receipt"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-navy focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-brand-navy bg-white px-4 py-2.5 text-xs font-bold text-brand-navy hover:bg-brand-navy/5 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {editingReceipt ? 'Update Receipt' : 'Save Receipt'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(true)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-navy/90 disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            {editingReceipt ? 'Update & Print PDF' : 'Save & Print PDF'}
          </button>
        </div>
      </div>

      {/* Right: Live Receipt Preview & Print Options (White Only) */}
      <div className="xl:col-span-7 space-y-3">
        {/* Preview Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={copyType}
              onChange={(e) => setCopyType(e.target.value as CopyType)}
              aria-label="Receipt copy type"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              <option value="Original">Original</option>
              <option value="School Copy">School Copy</option>
              <option value="Student Copy">Student Copy</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={dualCopyPrint}
                onChange={(e) => setDualCopyPrint(e.target.checked)}
                className="rounded border-slate-300 text-brand-navy focus:ring-brand-navy"
              />
              2-in-1 A4 (Original + School Copy on 1 Page)
            </label>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>

        {/* Printable Receipt Area (Pure White) */}
        <div className="print-only-container space-y-3">
          <ReceiptPreview
            receipt={liveReceipt}
            settings={settings}
            copyTypeOverride={dualCopyPrint ? 'Original' : copyType}
            compact={dualCopyPrint}
          />

          {dualCopyPrint && (
            <>
              <div className="flex items-center gap-2 text-[9px] text-slate-500">
                <div className="flex-1 border-t border-dashed border-slate-400" />
                <span>✂ CUT HERE (SCHOOL OFFICE COPY) ✂</span>
                <div className="flex-1 border-t border-dashed border-slate-400" />
              </div>
              <ReceiptPreview
                receipt={liveReceipt}
                settings={settings}
                copyTypeOverride="School Copy"
                compact
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
