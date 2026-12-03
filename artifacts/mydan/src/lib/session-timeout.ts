export const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
export const INACTIVITY_WARNING_MS = 60 * 1000; // 60 seconds pre-logout countdown
export const ACTIVITY_THROTTLE_MS = 5 * 1000; // 5 seconds activity debounce
export const LAST_ACTIVITY_KEY = 'mydan_last_activity_timestamp';

export type InactivityStatus =
  | { state: 'active' }
  | { state: 'warn'; secondsLeft: number }
  | { state: 'expired' }
  | { state: 'protected_offline' };

export interface InactivityEvaluationInput {
  lastActivityMs: number | null;
  nowMs?: number;
  online: boolean;
  pendingOfflineCount: number;
  timeoutMs?: number;
  warningMs?: number;
}

/**
 * Evaluate whether the current session is active, approaching auto-logout,
 * expired, or temporarily protected because offline actions await sync.
 */
export function evaluateInactivity({
  lastActivityMs,
  nowMs = Date.now(),
  online,
  pendingOfflineCount,
  timeoutMs = INACTIVITY_TIMEOUT_MS,
  warningMs = INACTIVITY_WARNING_MS,
}: InactivityEvaluationInput): InactivityStatus {
  if (lastActivityMs === null || !Number.isFinite(lastActivityMs) || lastActivityMs <= 0) {
    return { state: 'active' };
  }
  const elapsed = Math.max(0, nowMs - lastActivityMs);
  const remaining = timeoutMs - elapsed;
  const protectOffline = !online && pendingOfflineCount > 0;

  if (remaining <= 0) {
    return protectOffline ? { state: 'protected_offline' } : { state: 'expired' };
  }
  if (remaining <= warningMs) {
    return protectOffline
      ? { state: 'protected_offline' }
      : { state: 'warn', secondsLeft: Math.max(1, Math.ceil(remaining / 1000)) };
  }
  return { state: 'active' };
}

export function readLastActivityMs(): number | null {
  try {
    const raw = window.sessionStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLastActivityMs(nowMs = Date.now()): void {
  try {
    window.sessionStorage.setItem(LAST_ACTIVITY_KEY, String(nowMs));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearActivityStorage(): void {
  try {
    window.sessionStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // ignore
  }
}
