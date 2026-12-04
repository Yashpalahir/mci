import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import type { SchoolSettings } from '../types/receipt';
import { clearRuntimeSupabaseConfig, getSupabaseClient, isEnvSupabaseConfigured } from '../lib/supabaseClient';

interface HeadAuthGateProps {
  mode: 'supabase' | 'pin';
  settings: SchoolSettings;
  onSuccess: () => void;
  onFallbackLocal?: () => void;
}

export const HeadAuthGate: React.FC<HeadAuthGateProps> = ({
  mode,
  settings,
  onSuccess,
  onFallbackLocal,
}) => {
  const [email, setEmail] = useState(settings.email || '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cleanInstitute = settings.instituteName.replace(/\s*\(MCI SCHOOL\)/gi, '').trim();

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = getSupabaseClient();
    if (!client) return;

    setLoading(true);
    setError('');
    try {
      const { error: authErr } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) throw authErr;
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Check email/password.');
    } finally {
      setLoading(false);
    }
  };

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === settings.headPin) {
      setError('');
      onSuccess();
    } else {
      setError('Incorrect Head PIN.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="h-24 w-24 mb-3 flex items-center justify-center">
            <img
              src="/mci-logo.jpg"
              alt="Shree Murlidhar Career Institute Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-base font-extrabold text-brand-navy uppercase">
            {settings.legalName}
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            {cleanInstitute}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-navy/10 px-3 py-1 text-[11px] font-bold text-brand-navy">
            <ShieldCheck className="w-3.5 h-3.5" />
            Head / Admin Access Only
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        {mode === 'supabase' ? (
          <form onSubmit={handleSupabaseLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Head Email ID
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-navy/90 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {loading ? 'Signing In...' : 'Sign In to Cloud Portal'}
            </button>

            {!isEnvSupabaseConfigured() && onFallbackLocal && (
              <button
                type="button"
                onClick={() => {
                  clearRuntimeSupabaseConfig();
                  onFallbackLocal();
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 pt-1"
              >
                Switch back to Local Offline Mode
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handlePinUnlock} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enter Head PIN
              </label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-center text-lg tracking-widest font-bold focus:border-brand-navy focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-navy/90"
            >
              <Lock className="w-4 h-4" />
              Unlock Portal
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
