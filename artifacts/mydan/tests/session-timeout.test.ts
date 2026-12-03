import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  evaluateInactivity,
  INACTIVITY_TIMEOUT_MS,
  INACTIVITY_WARNING_MS,
} from '../src/lib/session-timeout.ts';

test('auto-logout policy is 15 minutes with a 60-second warning window', () => {
  assert.equal(INACTIVITY_TIMEOUT_MS, 15 * 60 * 1000);
  assert.equal(INACTIVITY_WARNING_MS, 60 * 1000);
});

test('evaluateInactivity returns active, warning countdown, and expired accurately', () => {
  const start = 1_700_000_000_000;

  assert.deepEqual(
    evaluateInactivity({
      lastActivityMs: start,
      nowMs: start + 10 * 60 * 1000,
      online: true,
      pendingOfflineCount: 0,
    }),
    { state: 'active' },
  );

  assert.deepEqual(
    evaluateInactivity({
      lastActivityMs: start,
      nowMs: start + 14 * 60 * 1000 + 35_000,
      online: true,
      pendingOfflineCount: 0,
    }),
    { state: 'warn', secondsLeft: 25 },
  );

  assert.deepEqual(
    evaluateInactivity({
      lastActivityMs: start,
      nowMs: start + 15 * 60 * 1000,
      online: true,
      pendingOfflineCount: 0,
    }),
    { state: 'expired' },
  );
});

test('offline guard protects sessions with pending offline actions from auto-logout', () => {
  const start = 1_700_000_000_000;

  assert.deepEqual(
    evaluateInactivity({
      lastActivityMs: start,
      nowMs: start + 20 * 60 * 1000,
      online: false,
      pendingOfflineCount: 2,
    }),
    { state: 'protected_offline' },
  );

  // Offline without pending queue entries still expires normally.
  assert.deepEqual(
    evaluateInactivity({
      lastActivityMs: start,
      nowMs: start + 15 * 60 * 1000,
      online: false,
      pendingOfflineCount: 0,
    }),
    { state: 'expired' },
  );
});

test('supabase auth uses sessionStorage and login form disables browser autofill', () => {
  const supabaseSrc = readFileSync(new URL('../src/lib/supabase.ts', import.meta.url), 'utf8');
  assert.match(supabaseSrc, /window\.sessionStorage/);
  assert.match(supabaseSrc, /window\.localStorage\.removeItem\(AUTH_STORAGE_KEY\)/);

  const loginSrc = readFileSync(new URL('../src/modules/auth/views/LoginScreen.tsx', import.meta.url), 'utf8');
  assert.match(loginSrc, /autoComplete="off"/);
  assert.match(loginSrc, /autoComplete="new-password"/);
  assert.doesNotMatch(loginSrc, /autoComplete="current-password"/);
});
