import React from 'react';
import type { CopyType, FeeReceipt, SchoolSettings } from '../types/receipt';
import {
  formatDisplayDate,
  formatINR,
  formatReceiptNumber,
  numberToIndianWords,
} from '../utils/currency';

interface ReceiptPreviewProps {
  receipt: FeeReceipt;
  settings: SchoolSettings;
  copyTypeOverride?: CopyType;
  compact?: boolean;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  receipt,
  settings,
  copyTypeOverride,
  compact = false,
}) => {
  const effectiveCopy = copyTypeOverride || receipt.copyType || 'Original';
  const cleanInstitute = settings.instituteName.replace(/\s*\(MCI SCHOOL\)/gi, '').trim();

  const particularTitle =
    receipt.particularLabel.trim() ||
    `COACHING / TUITION FEE INCOME STD-${receipt.standard.toUpperCase()}`;

  const paymentModeSummary =
    receipt.paymentMode === 'Online'
      ? `ONLINE${receipt.paymentRef ? ` • Ref: ${receipt.paymentRef}` : ''}${receipt.bankName ? ` (${receipt.bankName})` : ''}`
      : receipt.paymentMode === 'Cheque'
        ? `CHEQUE${receipt.paymentRef ? ` No.: ${receipt.paymentRef}` : ''}${receipt.bankName ? ` • ${receipt.bankName}` : ''}${receipt.chequeDate ? ` • Dt: ${formatDisplayDate(receipt.chequeDate)}` : ''}`
        : `CASH${receipt.paymentRef ? ` • ${receipt.paymentRef}` : ''}`;

  if (compact) {
    return (
      <div
        className="receipt-sheet font-receipt w-full border-2 border-slate-900 bg-white text-slate-950 p-2.5 text-[10px]"
        style={{ lineHeight: 1.25 }}
      >
        {/* Compact Header for 2-in-1 single A4 page */}
        <div className="flex items-center gap-2.5 border-b-2 border-slate-900 pb-1.5">
          <div className="h-14 w-14 shrink-0 flex items-center justify-center">
            <img
              src="/mci-logo.jpg"
              alt="Shree Murlidhar Career Institute Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="flex-1 text-center">
            <h2 className="text-[13px] font-extrabold tracking-wide text-brand-navy uppercase">
              {settings.legalName}
            </h2>
            <p className="text-[10px] font-bold text-brand-blue tracking-wide uppercase">
              {cleanInstitute} • <span className="text-brand-red">{settings.tagline}</span>
            </p>
            <p className="text-[9px] text-slate-900">
              {settings.address} | Contact: <span className="font-bold">{settings.contactNo}</span> | Email:{' '}
              <span className="font-bold">{settings.email}</span>
            </p>
            <p className="text-[9px] font-bold text-slate-900">
              LLP: {settings.llpNo} • PAN: {settings.panNo} • TAN: {settings.tanNo} •{' '}
              <span className="font-extrabold">GST No.: {settings.gstNo}</span>
            </p>
          </div>
        </div>

        {/* Title Strip */}
        <div className="relative flex items-center justify-center border-b border-slate-900 py-0.5 bg-slate-50">
          <span className="text-[11px] font-extrabold tracking-wider uppercase underline underline-offset-2">
            TAX INVOICE CUM RECEIPT
          </span>
          <span className="absolute right-2 text-[9px] font-semibold italic text-slate-700">
            ({effectiveCopy})
          </span>
        </div>

        {/* Student & Receipt Details (No Roll No, Group, Medium) */}
        <div className="grid grid-cols-12 border-b border-slate-900">
          <div className="col-span-7 border-r border-slate-900 px-2 py-1 space-y-0.5">
            <div className="flex">
              <span className="w-24 shrink-0 font-semibold">Receipt No. :</span>
              <span className="font-extrabold">
                {formatReceiptNumber(receipt.receiptNo, receipt.financialYear)}
              </span>
            </div>
            <div className="flex">
              <span className="w-24 shrink-0 font-semibold">Student Name :</span>
              <span className="font-extrabold uppercase truncate">
                {receipt.studentName || '—'}
              </span>
            </div>
            <div className="flex">
              <span className="w-24 shrink-0 font-semibold">Terms / Year :</span>
              <span className="font-semibold">{receipt.academicYear}</span>
            </div>
            <div className="flex">
              <span className="w-24 shrink-0 font-semibold">Course :</span>
              <span className="font-semibold truncate">{receipt.courseType}</span>
            </div>
          </div>

          <div className="col-span-5 px-2 py-1 space-y-0.5">
            <div className="flex">
              <span className="w-20 shrink-0 font-semibold">Date :</span>
              <span className="font-extrabold">{formatDisplayDate(receipt.paymentDate)}</span>
            </div>
            <div className="flex">
              <span className="w-20 shrink-0 font-semibold">Standard :</span>
              <span className="font-extrabold uppercase">{receipt.standard}</span>
            </div>
            <div className="flex">
              <span className="w-20 shrink-0 font-semibold">Installment :</span>
              <span className="font-semibold uppercase">{receipt.installment}</span>
            </div>
            <div className="flex">
              <span className="w-20 shrink-0 font-semibold">Fees For :</span>
              <span className="font-semibold truncate">{receipt.feesFor}</span>
            </div>
          </div>
        </div>

        {/* Compact Single-Line Payment Mode Strip */}
        <div className="flex items-center justify-between border-b border-slate-900 px-2 py-1 bg-slate-50/50">
          <div className="truncate pr-2">
            <span className="font-semibold">Payment Mode : </span>
            <span className="font-extrabold">{paymentModeSummary}</span>
          </div>
          <div className="shrink-0">
            <span className="font-semibold">Date : </span>
            <span className="font-bold">{formatDisplayDate(receipt.paymentDate)}</span>
          </div>
        </div>

        {/* Compact Particulars Table */}
        <table className="w-full border-collapse border-b border-slate-900">
          <thead>
            <tr className="border-b border-slate-900 bg-slate-100">
              <th className="py-0.5 px-2 text-left font-bold border-r border-slate-900">
                Particulars
              </th>
              <th className="py-0.5 px-2 text-right font-bold w-28">Amount (Rs.)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-0.5 px-2 font-bold uppercase border-r border-slate-900">
                {particularTitle}
              </td>
              <td className="py-0.5 px-2 text-right font-semibold tabular-nums">
                {formatINR(receipt.baseAmount)}
              </td>
            </tr>
            {receipt.gstMode !== 'exempt' ? (
              <tr>
                <td className="py-0.5 px-2 font-medium border-r border-slate-900">
                  CGST OUTPUT (9%) + SGST OUTPUT (9%)
                </td>
                <td className="py-0.5 px-2 text-right tabular-nums">
                  {formatINR(receipt.cgstAmount)} + {formatINR(receipt.sgstAmount)}
                </td>
              </tr>
            ) : (
              <tr>
                <td className="py-0.5 px-2 text-[9px] italic text-slate-700 border-r border-slate-900">
                  GST EXEMPT / EDUCATIONAL TUITION SERVICE (0%)
                </td>
                <td className="py-0.5 px-2 text-right tabular-nums">0.00</td>
              </tr>
            )}
            {receipt.roundOff !== 0 && (
              <tr>
                <td className="py-0.5 px-2 font-medium border-r border-slate-900">ROUND OFF</td>
                <td className="py-0.5 px-2 text-right tabular-nums">
                  {receipt.roundOff < 0
                    ? `(-)${formatINR(Math.abs(receipt.roundOff))}`
                    : `(+)${formatINR(receipt.roundOff)}`}
                </td>
              </tr>
            )}
            <tr className="border-t border-slate-900 bg-slate-100">
              <td className="py-0.5 px-2 text-right font-extrabold border-r border-slate-900">
                Total
              </td>
              <td className="py-0.5 px-2 text-right font-extrabold text-[11px] tabular-nums">
                ₹ {formatINR(receipt.totalAmount)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Amount in Words + Signatory + Compact Terms */}
        <div className="border-b border-slate-900 px-2 py-1">
          <span className="font-semibold">Amount in words (Rs.) : </span>
          <span className="font-bold">{numberToIndianWords(receipt.totalAmount)}</span>
        </div>

        <div className="flex items-end justify-between border-b border-slate-900 px-2 py-1.5">
          <div className="text-[9px] text-slate-700 max-w-[55%]">
            {receipt.remarks ? (
              <span>
                <span className="font-semibold">Note:</span> {receipt.remarks}
              </span>
            ) : (
              <span className="italic">Computer / Head Authorised Fee Receipt</span>
            )}
          </div>
          <div className="text-right">
            <p className="font-bold text-[9.5px] uppercase">For, {settings.legalName}</p>
            <p className="mt-3 border-t border-dashed border-slate-600 pt-0.5 text-[9px] font-bold">
              Authorised Signatory (Head)
            </p>
          </div>
        </div>

        <div className="px-2 py-1 text-[8.5px] text-slate-800 flex justify-between gap-3">
          <span>• Cheque subject to realization. Fees non-transferable.</span>
          <span className="font-semibold shrink-0">• Subject to Bhavnagar Jurisdiction.</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="receipt-sheet font-receipt w-full border-2 border-slate-900 shadow-md bg-white text-slate-950 p-4 sm:p-5 text-[12px]"
      style={{ lineHeight: 1.35 }}
    >
      {/* Top Institute & Legal Header (Pure Logo, No Boundary) */}
      <div className="flex items-center gap-3.5 border-b-2 border-slate-900 pb-2.5">
        <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 flex items-center justify-center">
          <img
            src="/mci-logo.jpg"
            alt="Shree Murlidhar Career Institute Logo"
            className="h-full w-full object-contain"
          />
        </div>

        <div className="flex-1 text-center">
          <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-brand-navy uppercase">
            {settings.legalName}
          </h2>
          <p className="text-[11px] sm:text-xs font-bold text-brand-blue tracking-wide uppercase mt-0.5">
            {cleanInstitute}
          </p>
          <p className="text-[10px] font-semibold text-brand-red tracking-widest uppercase">
            {settings.tagline}
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-900 mt-1">
            {settings.address}
          </p>
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-900">
            Contact No. : <span className="font-bold">{settings.contactNo}</span>
            <span className="mx-2">|</span>
            Email : <span className="font-bold">{settings.email}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-[10px] font-semibold text-slate-900">
            <span>LLP No. : {settings.llpNo}</span>
            <span>•</span>
            <span>PAN No. : {settings.panNo}</span>
            <span>•</span>
            <span>TAN No. : {settings.tanNo}</span>
          </div>
          <p className="text-[11px] font-extrabold text-slate-950 tracking-wide mt-0.5">
            GST No. : {settings.gstNo}
          </p>
        </div>
      </div>

      {/* Document Title Bar */}
      <div className="relative flex items-center justify-center border-b border-slate-900 py-1.5 bg-slate-50">
        <span className="text-xs sm:text-sm font-extrabold tracking-wider uppercase underline underline-offset-2">
          TAX INVOICE CUM RECEIPT
        </span>
        <span className="absolute right-2 text-[10px] font-semibold italic text-slate-800">
          ({effectiveCopy})
        </span>
      </div>

      {/* Student & Receipt Details Grid (No Roll No, Group, Medium) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 border-b border-slate-900">
        <div className="sm:col-span-7 sm:border-r border-slate-900 p-2 space-y-1">
          <div className="flex">
            <span className="w-28 shrink-0 font-semibold">Receipt No. :</span>
            <span className="font-extrabold">
              {formatReceiptNumber(receipt.receiptNo, receipt.financialYear)}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 shrink-0 font-semibold">Student Name :</span>
            <span className="font-extrabold uppercase">
              {receipt.studentName || '—'}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 shrink-0 font-semibold">Terms / Year :</span>
            <span className="font-semibold">{receipt.academicYear}</span>
          </div>
          <div className="flex">
            <span className="w-28 shrink-0 font-semibold">Course :</span>
            <span className="font-semibold">{receipt.courseType}</span>
          </div>
        </div>

        <div className="sm:col-span-5 border-t sm:border-t-0 border-slate-900 p-2 space-y-1">
          <div className="flex">
            <span className="w-24 shrink-0 font-semibold">Date :</span>
            <span className="font-extrabold">
              {formatDisplayDate(receipt.paymentDate)}
            </span>
          </div>
          <div className="flex">
            <span className="w-24 shrink-0 font-semibold">Standard :</span>
            <span className="font-extrabold uppercase">{receipt.standard}</span>
          </div>
          <div className="flex">
            <span className="w-24 shrink-0 font-semibold">Installment :</span>
            <span className="font-semibold uppercase">{receipt.installment}</span>
          </div>
          <div className="flex">
            <span className="w-24 shrink-0 font-semibold">Fees For :</span>
            <span className="font-semibold">{receipt.feesFor}</span>
          </div>
        </div>
      </div>

      {/* Payment Mode Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-12 border-b border-slate-900 p-2 gap-1">
        <div className="sm:col-span-8 space-y-0.5">
          <div className="flex items-baseline">
            <span className="w-24 shrink-0 font-semibold">By Cash :</span>
            <span className={receipt.paymentMode === 'Cash' ? 'font-extrabold text-slate-950' : 'text-slate-400'}>
              {receipt.paymentMode === 'Cash' ? paymentModeSummary : '—'}
            </span>
          </div>
          <div className="flex items-baseline">
            <span className="w-24 shrink-0 font-semibold">By Cheque :</span>
            <span className={receipt.paymentMode === 'Cheque' ? 'font-extrabold text-slate-950' : 'text-slate-400'}>
              {receipt.paymentMode === 'Cheque' ? paymentModeSummary : '—'}
            </span>
          </div>
          <div className="flex items-baseline">
            <span className="w-24 shrink-0 font-semibold">By Online :</span>
            <span className={receipt.paymentMode === 'Online' ? 'font-extrabold text-slate-950' : 'text-slate-400'}>
              {receipt.paymentMode === 'Online' ? paymentModeSummary : '—'}
            </span>
          </div>
        </div>
        <div className="sm:col-span-4 flex sm:flex-col justify-between sm:justify-end sm:items-end text-[11px]">
          <div>
            <span className="font-semibold">Mode : </span>
            <span className="inline-block border border-slate-900 px-1.5 py-0.5 font-extrabold uppercase text-[10px]">
              {receipt.paymentMode}
            </span>
          </div>
          <div className="mt-1">
            <span className="font-semibold">Date : </span>
            <span className="font-bold">{formatDisplayDate(receipt.paymentDate)}</span>
          </div>
        </div>
      </div>

      {/* Particulars & Amount Table */}
      <table className="w-full border-collapse border-b border-slate-900">
        <thead>
          <tr className="border-b border-slate-900 bg-slate-50">
            <th className="py-1.5 px-2 text-center font-bold border-r border-slate-900">
              Particulars
            </th>
            <th className="py-1.5 px-2 text-right font-bold w-32 sm:w-36">
              Amount (Rs.)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="pt-2 pb-1 px-2 font-bold uppercase border-r border-slate-900">
              {particularTitle}
            </td>
            <td className="pt-2 pb-1 px-2 text-right font-semibold tabular-nums">
              {formatINR(receipt.baseAmount)}
            </td>
          </tr>

          {receipt.gstMode !== 'exempt' ? (
            <>
              <tr>
                <td className="py-0.5 px-2 font-medium border-r border-slate-900">
                  CGST OUTPUT (9%)
                </td>
                <td className="py-0.5 px-2 text-right tabular-nums">
                  {formatINR(receipt.cgstAmount)}
                </td>
              </tr>
              <tr>
                <td className="py-0.5 px-2 font-medium border-r border-slate-900">
                  SGST OUTPUT (9%)
                </td>
                <td className="py-0.5 px-2 text-right tabular-nums">
                  {formatINR(receipt.sgstAmount)}
                </td>
              </tr>
            </>
          ) : (
            <tr>
              <td className="py-0.5 px-2 text-[10px] italic text-slate-700 border-r border-slate-900">
                GST EXEMPT / EDUCATIONAL TUITION SERVICE (0%)
              </td>
              <td className="py-0.5 px-2 text-right tabular-nums">0.00</td>
            </tr>
          )}

          {receipt.roundOff !== 0 && (
            <tr>
              <td className="pt-0.5 pb-2 px-2 font-medium border-r border-slate-900">
                ROUND OFF
              </td>
              <td className="pt-0.5 pb-2 px-2 text-right tabular-nums">
                {receipt.roundOff < 0
                  ? `(-)${formatINR(Math.abs(receipt.roundOff))}`
                  : `(+)${formatINR(receipt.roundOff)}`}
              </td>
            </tr>
          )}

          <tr className="border-t border-slate-900 bg-slate-50">
            <td className="py-1.5 px-2 text-right font-extrabold border-r border-slate-900">
              Total
            </td>
            <td className="py-1.5 px-2 text-right font-extrabold text-sm tabular-nums">
              ₹ {formatINR(receipt.totalAmount)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Amount in Words */}
      <div className="border-b border-slate-900 px-2 py-1.5">
        <span className="font-semibold">Amount in words (Rs.) : </span>
        <span className="font-bold">{numberToIndianWords(receipt.totalAmount)}</span>
      </div>

      {/* Authorised Signatory Section */}
      <div className="grid grid-cols-1 sm:grid-cols-12 border-b border-slate-900 px-2 py-3 min-h-[68px]">
        <div className="sm:col-span-6 flex flex-col justify-end text-[10px] text-slate-800">
          {receipt.remarks ? (
            <p>
              <span className="font-semibold">Note:</span> {receipt.remarks}
            </p>
          ) : (
            <p className="italic text-slate-600">
              Computer / Head Authorised Fee Receipt
            </p>
          )}
        </div>
        <div className="sm:col-span-6 flex flex-col items-end justify-between text-right mt-2 sm:mt-0">
          <p className="font-bold text-[11px] uppercase">
            For, {settings.legalName}
          </p>
          <div className="mt-6 border-t border-dashed border-slate-700 pt-0.5 px-3">
            <span className="text-[11px] font-bold">Authorised Signatory (Head)</span>
          </div>
        </div>
      </div>

      {/* Bottom Terms & Conditions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 text-[10px] leading-snug">
        <div className="p-2 sm:border-r border-slate-900 space-y-0.5">
          <p>• Payment made by Cheque/DD is valid subject to due realization.</p>
          <p>• The Fee can be refunded subject to refund policy of the institute.</p>
        </div>
        <div className="p-2 border-t sm:border-t-0 border-slate-900 space-y-0.5">
          <p>• Fee once paid will not be transferred under any circumstance.</p>
          <p className="font-semibold">• Subject to the Bhavnagar Jurisdiction.</p>
        </div>
      </div>
    </div>
  );
};
