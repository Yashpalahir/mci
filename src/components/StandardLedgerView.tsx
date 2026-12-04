import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  CreditCard,
  Download,
  Edit3,
  Eye,
  Filter,
  IndianRupee,
  PlusCircle,
  Search,
  Users,
} from 'lucide-react';
import { ALL_STANDARDS, type FeeReceipt, type PaymentMode } from '../types/receipt';
import { exportReceiptsToCSV } from '../lib/storage';
import { formatDisplayDate, formatINR, formatReceiptNumber } from '../utils/currency';

interface StandardLedgerViewProps {
  receipts: FeeReceipt[];
  onPreview: (receipt: FeeReceipt) => void;
  onEdit: (receipt: FeeReceipt) => void;
  onNextInstallment: (receipt: FeeReceipt) => void;
}

export const StandardLedgerView: React.FC<StandardLedgerViewProps> = ({
  receipts,
  onPreview,
  onEdit,
  onNextInstallment,
}) => {
  const [selectedStandard, setSelectedStandard] = useState<string>('ALL');
  const [selectedMode, setSelectedMode] = useState<'ALL' | PaymentMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const overallStats = useMemo(() => {
    let total = 0;
    let online = 0;
    let cash = 0;
    let cheque = 0;
    for (const r of receipts) {
      total += r.totalAmount;
      if (r.paymentMode === 'Online') online += r.totalAmount;
      else if (r.paymentMode === 'Cash') cash += r.totalAmount;
      else if (r.paymentMode === 'Cheque') cheque += r.totalAmount;
    }
    return { total, online, cash, cheque, count: receipts.length };
  }, [receipts]);

  const standardSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        standard: string;
        count: number;
        total: number;
        online: number;
        cash: number;
        cheque: number;
      }
    >();

    for (const std of ALL_STANDARDS) {
      map.set(std, {
        standard: std,
        count: 0,
        total: 0,
        online: 0,
        cash: 0,
        cheque: 0,
      });
    }

    for (const r of receipts) {
      const entry = map.get(r.standard) || {
        standard: r.standard,
        count: 0,
        total: 0,
        online: 0,
        cash: 0,
        cheque: 0,
      };
      entry.count += 1;
      entry.total += r.totalAmount;
      if (r.paymentMode === 'Online') entry.online += r.totalAmount;
      else if (r.paymentMode === 'Cash') entry.cash += r.totalAmount;
      else if (r.paymentMode === 'Cheque') entry.cheque += r.totalAmount;
      map.set(r.standard, entry);
    }

    return Array.from(map.values());
  }, [receipts]);

  const filteredReceipts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return receipts.filter((r) => {
      if (selectedStandard !== 'ALL' && r.standard !== selectedStandard) return false;
      if (selectedMode !== 'ALL' && r.paymentMode !== selectedMode) return false;
      if (dateFrom && r.paymentDate < dateFrom) return false;
      if (dateTo && r.paymentDate > dateTo) return false;
      if (q) {
        const formattedNo = formatReceiptNumber(r.receiptNo, r.financialYear);
        const hay = `${formattedNo} ${r.studentName} ${r.standard} ${r.feesFor} ${r.paymentRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [receipts, selectedStandard, selectedMode, dateFrom, dateTo, searchQuery]);

  const filteredTotal = useMemo(
    () => filteredReceipts.reduce((sum, r) => sum + r.totalAmount, 0),
    [filteredReceipts],
  );

  const handleExportCSV = () => {
    const csv = exportReceiptsToCSV(filteredReceipts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const suffix = selectedStandard === 'ALL' ? 'all-standards' : `std-${selectedStandard}`;
    a.download = `murlidhar-fees-${suffix}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modeBadgeClass = (mode: PaymentMode) => {
    if (mode === 'Online') return 'bg-blue-50 text-blue-700 border-blue-200';
    if (mode === 'Cash') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Collection</span>
            <span className="p-2 rounded-xl bg-brand-navy/10 text-brand-navy">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            ₹ {formatINR(overallStats.total)}
          </p>
          <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {overallStats.count} Total Receipts
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Online Mode</span>
            <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold text-blue-700 tabular-nums">
            ₹ {formatINR(overallStats.online)}
          </p>
          <p className="mt-1 text-xs text-slate-500">UPI / NEFT / IMPS</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cash Mode</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Banknote className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold text-emerald-700 tabular-nums">
            ₹ {formatINR(overallStats.cash)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Counter Cash Receipts</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cheque Mode</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Building2 className="w-4 h-4" />
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold text-amber-700 tabular-nums">
            ₹ {formatINR(overallStats.cheque)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Bank Cheque / DD</p>
        </div>
      </div>

      {/* Standard-Wise Breakdown Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Standard-Wise Collection Overview
            </h2>
            <p className="text-xs text-slate-500">
              Click any Standard to view its students and receipts
            </p>
          </div>
          {selectedStandard !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedStandard('ALL')}
              className="text-xs font-bold text-brand-navy hover:underline"
            >
              Show All Standards
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-8 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedStandard('ALL')}
            className={`rounded-xl border p-3 text-left transition-all ${
              selectedStandard === 'ALL'
                ? 'border-brand-navy bg-brand-navy text-white shadow-sm'
                : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold">ALL STD</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  selectedStandard === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {receipts.length}
              </span>
            </div>
            <p className="mt-2 text-xs font-bold tabular-nums">
              ₹ {formatINR(overallStats.total)}
            </p>
          </button>

          {standardSummaries.map((item) => {
            const active = selectedStandard === item.standard;
            const hasData = item.count > 0;
            return (
              <button
                key={item.standard}
                type="button"
                onClick={() => setSelectedStandard(item.standard)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-brand-navy bg-brand-navy text-white shadow-sm'
                    : hasData
                      ? 'border-slate-200 bg-white hover:border-brand-navy/50 text-slate-800'
                      : 'border-slate-100 bg-slate-50/70 text-slate-400 hover:border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold">{item.standard}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : hasData
                          ? 'bg-brand-navy/10 text-brand-navy'
                          : 'bg-slate-200/70 text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                </div>
                <p className="mt-2 text-xs font-bold tabular-nums truncate">
                  ₹ {formatINR(item.total)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Bar & Receipts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Student, Fees For, Receipt #..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value as 'ALL' | PaymentMode)}
                aria-label="Filter by payment mode"
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">All Modes</option>
                <option value="Online">Online</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="From date"
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="To date"
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] text-slate-500">
                Showing <span className="font-bold text-slate-800">{filteredReceipts.length}</span> receipts
              </p>
              <p className="text-xs font-extrabold text-brand-navy tabular-nums">
                ₹ {formatINR(filteredTotal)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredReceipts.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Student Name & Fees For</th>
                <th className="py-3 px-4">Standard</th>
                <th className="py-3 px-4">Installment</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No receipts found matching your filters. Create your first receipt from the{' '}
                    <span className="font-bold text-slate-700">New Receipt</span> tab!
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-extrabold text-brand-navy whitespace-nowrap">
                      {formatReceiptNumber(r.receiptNo, r.financialYear)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 font-medium">
                      {formatDisplayDate(r.paymentDate)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 uppercase">{r.studentName}</p>
                      <p className="text-[11px] text-slate-500 font-medium">{r.feesFor}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                        {r.standard}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-semibold">
                      {r.installment}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${modeBadgeClass(
                          r.paymentMode,
                        )}`}
                      >
                        {r.paymentMode}
                      </span>
                      {r.paymentRef && (
                        <p className="text-[10px] text-slate-500 mt-0.5 max-w-[140px] truncate">
                          {r.paymentRef}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      ₹ {formatINR(r.totalAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onPreview(r)}
                          title="Preview & Print"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-brand-navy/10 hover:text-brand-navy"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNextInstallment(r)}
                          title="Next Installment for this Student"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(r)}
                          title="Edit Receipt"
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
