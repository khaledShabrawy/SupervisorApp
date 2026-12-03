import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const url = SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('إعدادات Supabase غير مكتملة. أضف متغيرات VITE_SUPABASE المطلوبة.');
export const AUTH_STORAGE_KEY = 'mydan-pwa-auth';

// Ensure previous persistent sessions from localStorage never auto-login after upgrade.
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem(`${AUTH_STORAGE_KEY}-code-verifier`);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export const supabase = createClient(url, key, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: AUTH_STORAGE_KEY,
    storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
  },
});