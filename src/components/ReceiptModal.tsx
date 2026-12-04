import React, { useEffect, useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { FeeReceipt, SchoolSettings } from '../types/receipt';
import { formatReceiptNumber } from '../utils/currency';
import { ReceiptPreview } from './ReceiptPreview';

interface ReceiptModalProps {
  receipt: FeeReceipt | null;
  settings: SchoolSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  settings,
  onClose,
}) => {
  const [dualCopy, setDualCopy] = useState(false);

  useEffect(() => {
    if (!receipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt ${formatReceiptNumber(receipt.receiptNo, receipt.financialYear)}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:max-w-none">
        {/* Modal Header (Hidden on Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Receipt #{formatReceiptNumber(receipt.receiptNo, receipt.financialYear)} — {receipt.studentName} (Std {receipt.standard})
            </h3>
            <p className="text-xs text-slate-500">
              {receipt.feesFor} • Mode: {receipt.paymentMode}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer mr-1">
              <input
                type="checkbox"
                checked={dualCopy}
                onChange={(e) => setDualCopy(e.target.checked)}
                className="rounded border-slate-300 text-brand-navy focus:ring-brand-navy"
              />
              2-in-1 A4 (1 Page)
            </label>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-navy/90"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt modal"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Receipt Body (White Only) */}
        <div className="p-5 bg-slate-100 print:p-0 print:bg-white space-y-3">
          <div className="print-only-container space-y-3">
            <ReceiptPreview
              receipt={receipt}
              settings={settings}
              copyTypeOverride={dualCopy ? 'Original' : receipt.copyType}
              compact={dualCopy}
            />
            {dualCopy && (
              <>
                <div className="flex items-center gap-2 text-[9px] text-slate-500">
                  <div className="flex-1 border-t border-dashed border-slate-400" />
                  <span>✂ CUT HERE (SCHOOL OFFICE COPY) ✂</span>
                  <div className="flex-1 border-t border-dashed border-slate-400" />
                </div>
                <ReceiptPreview
                  receipt={receipt}
                  settings={settings}
                  copyTypeOverride="School Copy"
                  compact
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
