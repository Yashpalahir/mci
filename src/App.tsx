import { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  CloudOff,
  FilePlus2,
  LayoutGrid,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  DEFAULT_SCHOOL_SETTINGS,
  type FeeReceipt,
  type SchoolSettings,
  type StandardFeePreset,
} from './types/receipt';
import {
  computeNextReceiptNoForCurrentFY,
  fetchAllData,
  loadLocalPresets,
  loadLocalReceipts,
  loadLocalSettings,
  saveLocalReceipts,
  upsertReceiptRecord,
} from './lib/storage';
import { formatReceiptNumber } from './utils/currency';
import { getSupabaseClient } from './lib/supabaseClient';
import { ReceiptForm } from './components/ReceiptForm';
import { StandardLedgerView } from './components/StandardLedgerView';
import { ReceiptModal } from './components/ReceiptModal';
import { HeadAuthGate } from './components/HeadAuthGate';

type ActiveTab = 'new' | 'ledger';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('new');
  const [receipts, setReceipts] = useState<FeeReceipt[]>(() => loadLocalReceipts());
  const [settings, setSettings] = useState<SchoolSettings>(() => loadLocalSettings());
  const [presets, setPresets] = useState<StandardFeePreset[]>(() => loadLocalPresets());

  const [editingReceipt, setEditingReceipt] = useState<FeeReceipt | null>(null);
  const [prefillStudent, setPrefillStudent] = useState<Partial<FeeReceipt> | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<FeeReceipt | null>(null);

  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [needsSupabaseLogin, setNeedsSupabaseLogin] = useState(false);
  const [pinUnlocked, setPinUnlocked] = useState(false);
  const [toast, setToast] = useState<string>('');
  const [loadingCloud, setLoadingCloud] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 3500);
  }, []);

  const syncData = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setCloudUserEmail(null);
      setNeedsSupabaseLogin(false);
      const local = await fetchAllData(false);
      setReceipts(local.receipts);
      setSettings(local.settings);
      setPresets(local.presets);
      return;
    }

    setLoadingCloud(true);
    try {
      const { data: sessionData } = await client.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setCloudUserEmail(null);
        setNeedsSupabaseLogin(true);
        return;
      }

      setCloudUserEmail(user.email || 'Head Admin');
      setNeedsSupabaseLogin(false);
      const cloud = await fetchAllData(true);
      saveLocalReceipts([]);
      setReceipts(cloud.receipts);
      setSettings(cloud.settings);
      setPresets(cloud.presets);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloud sync error.');
    } finally {
      setLoadingCloud(false);
    }
  }, [showToast]);

  useEffect(() => {
    syncData();
  }, [syncData]);

  const isCloudConnected = Boolean(getSupabaseClient() && cloudUserEmail);

  const handleSaveReceipt = async (receipt: FeeReceipt, andPrint: boolean) => {
    const isEdit = receipts.some((r) => r.id === receipt.id);
    const updatedList = isEdit
      ? receipts.map((r) => (r.id === receipt.id ? receipt : r))
      : [receipt, ...receipts];

    const nextNo = computeNextReceiptNoForCurrentFY(updatedList);

    await upsertReceiptRecord(receipt, nextNo, isCloudConnected);

    setReceipts(updatedList);
    setSettings((prev) => ({ ...prev, nextReceiptNo: nextNo }));
    setEditingReceipt(null);
    setPrefillStudent(null);
    showToast(
      `Receipt ${formatReceiptNumber(receipt.receiptNo, receipt.financialYear)} saved (${receipt.paymentMode})`,
    );

    if (andPrint) {
      setTimeout(() => window.print(), 150);
    }
  };

  const handleCloudSignOut = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setCloudUserEmail(null);
    setNeedsSupabaseLogin(true);
  };

  const cleanInstitute = settings.instituteName.replace(/\s*\(MCI SCHOOL\)/gi, '').trim();

  if (needsSupabaseLogin) {
    return (
      <HeadAuthGate
        mode="supabase"
        settings={settings || DEFAULT_SCHOOL_SETTINGS}
        onSuccess={syncData}
        onFallbackLocal={syncData}
      />
    );
  }

  if (!isCloudConnected && settings.headPin && !pinUnlocked) {
    return (
      <HeadAuthGate
        mode="pin"
        settings={settings}
        onSuccess={() => setPinUnlocked(true)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Navbar (Hidden on Print) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* School Identity (Pure Logo, No Boundary, No (MCI SCHOOL)) */}
          <div className="flex items-center gap-3">
            <img
              src="/mci-logo.jpg"
              alt="Shree Murlidhar Career Institute Logo"
              className="h-11 w-11 object-contain"
            />
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-brand-navy leading-tight">
                {settings.legalName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="font-semibold text-brand-blue">{cleanInstitute}</span>
                <span>•</span>
                <span>GST: {settings.gstNo}</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (Settings & DB removed as requested) */}
          <nav className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'new'
                  ? 'bg-white text-brand-navy shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New Receipt
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'ledger'
                  ? 'bg-white text-brand-navy shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Standard-Wise ({receipts.length})
            </button>
          </nav>

          {/* Status Badges */}
          <div className="hidden md:flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-navy/10 px-2.5 py-1 text-[11px] font-bold text-brand-navy">
              <ShieldCheck className="w-3.5 h-3.5" />
              Head Mode
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                isCloudConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {isCloudConnected ? (
                <>
                  <Cloud className="w-3.5 h-3.5" />
                  {loadingCloud ? 'Syncing...' : 'Supabase Connected'}
                </>
              ) : (
                <>
                  <CloudOff className="w-3.5 h-3.5" />
                  Local Storage
                </>
              )}
            </span>
            {isCloudConnected && (
              <button
                type="button"
                onClick={handleCloudSignOut}
                title="Sign Out"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
        {activeTab === 'new' && (
          <ReceiptForm
            settings={settings}
            receipts={receipts}
            presets={presets}
            editingReceipt={editingReceipt}
            prefillStudent={prefillStudent}
            onSaveReceipt={handleSaveReceipt}
            onCancelEdit={() => {
              setEditingReceipt(null);
              setPrefillStudent(null);
            }}
          />
        )}

        {activeTab === 'ledger' && (
          <StandardLedgerView
            receipts={receipts}
            onPreview={(r) => setPreviewReceipt(r)}
            onEdit={(r) => {
              setEditingReceipt(r);
              setPrefillStudent(null);
              setActiveTab('new');
            }}
            onNextInstallment={(r) => {
              setEditingReceipt(null);
              setPrefillStudent({
                studentName: r.studentName,
                standard: r.standard,
                academicYear: r.academicYear,
                courseType: r.courseType,
                feesFor: r.feesFor,
                installment:
                  r.installment === '1ST'
                    ? '2ND'
                    : r.installment === '2ND'
                      ? '3RD'
                      : r.installment === '3RD'
                        ? '4TH'
                        : '1ST',
              });
              setActiveTab('new');
            }}
          />
        )}
      </main>

      {/* Receipt Preview Modal (from Ledger) */}
      <ReceiptModal
        receipt={previewReceipt}
        settings={settings}
        onClose={() => setPreviewReceipt(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
