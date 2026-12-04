import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const LS_SUPABASE_CONFIG_KEY = 'murlidhar_supabase_runtime_config_v1';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

export function getRuntimeSupabaseConfig(): SupabaseRuntimeConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const raw = localStorage.getItem(LS_SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>;
      return {
        url: (parsed.url || '').trim(),
        anonKey: (parsed.anonKey || '').trim(),
      };
    }
  } catch {
    // ignore invalid localStorage JSON
  }

  return { url: '', anonKey: '' };
}

export function saveRuntimeSupabaseConfig(config: SupabaseRuntimeConfig): void {
  localStorage.setItem(
    LS_SUPABASE_CONFIG_KEY,
    JSON.stringify({
      url: config.url.trim(),
      anonKey: config.anonKey.trim(),
    }),
  );
  cachedClient = null;
  cachedSignature = '';
}

export function clearRuntimeSupabaseConfig(): void {
  localStorage.removeItem(LS_SUPABASE_CONFIG_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function isEnvSupabaseConfigured(): boolean {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
  return Boolean(envUrl && envKey);
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getRuntimeSupabaseConfig();
  if (!url || !anonKey) return null;

  const sig = `${url}::${anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedSignature = sig;
  return cachedClient;
}
