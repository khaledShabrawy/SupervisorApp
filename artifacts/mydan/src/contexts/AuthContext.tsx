import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { isAuthorizedSupervisor } from '@/lib/policy';
import { signInErrorMessage } from '@/lib/auth-errors';
import type { Supervisor } from '@/types/database';
import { notify } from '@/lib/toast';
import { getPendingCount } from '@/lib/offline-sync';
import {
  ACTIVITY_THROTTLE_MS,
  clearActivityStorage,
  evaluateInactivity,
  INACTIVITY_TIMEOUT_MS,
  LAST_ACTIVITY_KEY,
  readLastActivityMs,
  writeLastActivityMs,
} from '@/lib/session-timeout';
import { SessionTimeoutDialog } from '@/components/SessionTimeoutDialog';
import { t } from '@/i18n';

export { INACTIVITY_TIMEOUT_MS, LAST_ACTIVITY_KEY };

interface AuthValue {
  session: Session | null; user: User | null; supervisor: Supervisor | null;
  isLoading: boolean; isAuthenticated: boolean; error: string | null;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>; retryProfile(): Promise<void>;
}
const Context = createContext<AuthValue | undefined>(undefined);
export function AuthProvider({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [supervisor, setSupervisor] = useState<Supervisor | null>(null);
  const supervisorRef = useRef<Supervisor | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const signingIn = useRef(false);
  const currentUser = useRef<string | null>(null);
  const lastActivityTime = useRef(Date.now());
  const isTimingOut = useRef(false);
  const [warningSecondsLeft, setWarningSecondsLeft] = useState<number | null>(null);
  const warningOpenRef = useRef(false);
  const offlineGuardNotifiedRef = useRef(false);

  const getSafePendingCount = useCallback((companyId?: string, supervisorId?: string) => {
    try {
      return getPendingCount(companyId, supervisorId);
    } catch {
      return 0;
    }
  }, []);

  const markActive = useCallback(() => {
    const now = Date.now();
    lastActivityTime.current = now;
    writeLastActivityMs(now);
    warningOpenRef.current = false;
    setWarningSecondsLeft(null);
    offlineGuardNotifiedRef.current = false;
  }, []);

  const synchronize = useCallback(async (next: Session | null) => {
    const epoch = ++generation.current;
    const isSameUser = currentUser.current === (next?.user.id ?? null);
    if (!isSameUser) {
      await cache.cancelQueries();
      cache.clear();
      currentUser.current = next?.user.id ?? null;
    }
    if (epoch !== generation.current) return;
    setSession(next);
    if (!next) {
      setSupervisor(null);
      supervisorRef.current = null;
      setError(null);
      setLoading(false);
      return;
    }

    // Refresh authorization without unmounting an already loaded screen.
    // A failed or revoked profile must never retain the previous authorization.
    const background = isSameUser && !!supervisorRef.current;
    if (!background) setLoading(true);
    setError(null);
    try {
      const { data, error: failure } = await supabase.from('supervisors')
        .select('id,user_id,full_name,phone,role,branch_id,company_id,is_active,device_id,force_password_change,supervisor_code')
        .eq('user_id', next.user.id).maybeSingle();
      if (failure) throw new Error(t('تعذر تحميل حساب المشرف. تحقق من بنية الجدول وسياسات الوصول ثم أعد المحاولة.'));
      if (!isAuthorizedSupervisor(data, next.user.id)) {
        throw new Error(t('حساب المشرف غير موجود أو غير نشط أو صلاحياته غير مكتملة.'));
      }
      if (epoch === generation.current) {
        setSupervisor(data);
        supervisorRef.current = data;
      }
    } catch (failure) {
      if (epoch === generation.current) {
        setSupervisor(null); supervisorRef.current = null;
        setError(failure instanceof Error ? failure.message : t('تعذر تحميل الحساب.'));
      }
    } finally {
      if (epoch === generation.current) setLoading(false);
    }
  }, [cache]);

  const signOut = useCallback(async () => {
    ++generation.current; currentUser.current = null;
    clearActivityStorage();
    warningOpenRef.current = false;
    setWarningSecondsLeft(null);
    offlineGuardNotifiedRef.current = false;
    setSupervisor(null); supervisorRef.current = null; setSession(null); setError(null); setLoading(false);
    await cache.cancelQueries(); cache.clear();
    const { error: failure } = await supabase.auth.signOut({ scope: 'local' });
    if (failure) throw new Error(t('تعذر إنهاء الجلسة. تحقق من الاتصال وأعد المحاولة.'));
  }, [cache]);

  const triggerTimeout = useCallback(async () => {
    if (isTimingOut.current) return;
    isTimingOut.current = true;
    try {
      clearActivityStorage();
      warningOpenRef.current = false;
      setWarningSecondsLeft(null);
      notify(t('انتهت مهلة الجلسة لعدم النشاط (١٥ دقيقة). يرجى تسجيل الدخول مجدداً.'), 'info');
      await signOut().catch(() => {});
    } finally {
      isTimingOut.current = false;
    }
  }, [signOut]);

  const evaluateCurrentSession = useCallback(() => {
    if (window.location.pathname.replace(/\/$/, '').endsWith('/set-password')) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine;
    const sup = supervisorRef.current;
    const result = evaluateInactivity({
      lastActivityMs: readLastActivityMs() ?? lastActivityTime.current,
      online,
      pendingOfflineCount: getSafePendingCount(sup?.company_id, sup?.id),
    });
    if (result.state === 'expired') {
      warningOpenRef.current = false;
      setWarningSecondsLeft(null);
      void triggerTimeout();
    } else if (result.state === 'protected_offline') {
      const now = Date.now();
      lastActivityTime.current = now;
      writeLastActivityMs(now);
      if (warningOpenRef.current) {
        warningOpenRef.current = false;
        setWarningSecondsLeft(null);
      }
      if (!offlineGuardNotifiedRef.current) {
        offlineGuardNotifiedRef.current = true;
        notify(t('تم تمديد الجلسة مؤقتاً لوجود عمليات محفوظة بدون اتصال بالإنترنت.'), 'info');
      }
    } else if (result.state === 'warn') {
      warningOpenRef.current = true;
      setWarningSecondsLeft(result.secondsLeft);
    } else if (warningOpenRef.current) {
      warningOpenRef.current = false;
      setWarningSecondsLeft(null);
    }
  }, [getSafePendingCount, triggerTimeout]);

  useEffect(() => {
    let alive = true;
    const initialEpoch = generation.current;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'INITIAL_SESSION' || signingIn.current) return;
      if (event === 'SIGNED_OUT') {
        clearActivityStorage();
        warningOpenRef.current = false;
        setWarningSecondsLeft(null);
      }
      // Never await Supabase requests inside its auth lock callback.
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (alive) void synchronize(next);
      }, 0);
      timers.add(timer);
    });
    void supabase.auth.getSession().then(({ data, error: failure }) => {
      if (!alive || generation.current !== initialEpoch) return;
      if (failure) {
        setLoading(false);
        setError(t('تعذر استعادة الجلسة. أعد تسجيل الدخول.'));
      } else if (data.session) {
        const initialStatus = evaluateInactivity({
          lastActivityMs: readLastActivityMs(),
          online: typeof navigator === 'undefined' ? true : navigator.onLine,
          pendingOfflineCount: getSafePendingCount(),
        });
        if (initialStatus.state === 'expired' && !window.location.pathname.replace(/\/$/, '').endsWith('/set-password')) {
          clearActivityStorage();
          notify(t('انتهت مهلة الجلسة لعدم النشاط (١٥ دقيقة). يرجى تسجيل الدخول مجدداً.'), 'info');
          void supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          void synchronize(null);
        } else {
          if (!readLastActivityMs() || initialStatus.state === 'protected_offline') {
            writeLastActivityMs();
          }
          void synchronize(data.session);
        }
      } else {
        void synchronize(null);
      }
    });
    return () => {
      alive = false; ++generation.current;
      timers.forEach(clearTimeout); subscription.unsubscribe();
    };
  }, [getSafePendingCount, synchronize]);

  // Inactivity tracking (15 minutes timeout with 60s countdown & offline queue guard)
  useEffect(() => {
    if (!session) {
      warningOpenRef.current = false;
      setWarningSecondsLeft(null);
      offlineGuardNotifiedRef.current = false;
      return;
    }

    if (!readLastActivityMs()) {
      markActive();
    }

    const handleUserActivity = () => {
      if (warningOpenRef.current) return;
      const now = Date.now();
      const sup = supervisorRef.current;
      const status = evaluateInactivity({
        lastActivityMs: readLastActivityMs() ?? lastActivityTime.current,
        nowMs: now,
        online: typeof navigator === 'undefined' ? true : navigator.onLine,
        pendingOfflineCount: getSafePendingCount(sup?.company_id, sup?.id),
      });
      if (status.state === 'expired' || status.state === 'warn') {
        evaluateCurrentSession();
        return;
      }
      if (now - lastActivityTime.current >= ACTIVITY_THROTTLE_MS) {
        lastActivityTime.current = now;
        writeLastActivityMs(now);
        offlineGuardNotifiedRef.current = false;
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        evaluateCurrentSession();
        if (!warningOpenRef.current && !isTimingOut.current) {
          lastActivityTime.current = Date.now();
          writeLastActivityMs(lastActivityTime.current);
        }
      }
    };

    const handleOnline = () => {
      offlineGuardNotifiedRef.current = false;
      lastActivityTime.current = Date.now();
      writeLastActivityMs(lastActivityTime.current);
    };

    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((evt) => window.addEventListener(evt, handleUserActivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    const intervalMs = warningSecondsLeft !== null ? 1_000 : 10_000;
    const interval = setInterval(() => {
      evaluateCurrentSession();
    }, intervalMs);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleUserActivity));
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      clearInterval(interval);
    };
  }, [session, warningSecondsLeft, evaluateCurrentSession, getSafePendingCount, markActive]);

  // Re-verify supervisor profile every 10 minutes to catch mid-session deactivation.
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => void synchronize(session), 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [session, synchronize]);

  const signIn = useCallback(async (email: string, password: string) => {
    signingIn.current = true;
    const epoch = ++generation.current;
    setError(null); setLoading(true); setSupervisor(null);
    try {
      const { data, error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (epoch !== generation.current) return;
      if (failure) throw new Error(signInErrorMessage(failure));
      if (!data.session) throw new Error(t('لم تُنشأ جلسة دخول. تحقق من تفعيل حسابك.'));
      markActive();
      await synchronize(data.session);
    } catch (failure) {
      if (epoch === generation.current) { setLoading(false); setError(failure instanceof Error ? failure.message : t('تعذر تسجيل الدخول.')); }
      throw failure;
    } finally { signingIn.current = false; }
  }, [markActive, synchronize]);

  return <Context.Provider value={{
    session, user: session?.user ?? null, supervisor, isLoading,
    isAuthenticated: !!session && !!supervisor, error, signIn, signOut,
    retryProfile: () => synchronize(session),
  }}>
    {children}
    <SessionTimeoutDialog
      secondsLeft={session ? warningSecondsLeft : null}
      onContinue={markActive}
      onSignOutNow={() => { void signOut(); }}
    />
  </Context.Provider>;
}
export function useAuth(): AuthValue {
  const value = useContext(Context);
  if (!value) throw new Error('useAuth requires AuthProvider');
  return value;
}