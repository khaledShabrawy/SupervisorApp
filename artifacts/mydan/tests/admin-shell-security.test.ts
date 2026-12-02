import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADM_FAV_STORAGE_PREFIX,
  ALLOWED_REPORT_SOURCE_IDS,
  canAccessAdminPath,
  sanitizeAdminNavPaths,
  sanitizeSavedReports,
  scopedAdminStorageKey,
  validatePasswordChange,
  type AdminProfileLike,
} from '../src/admin/admin-shell-policy.ts';

function mockProfile(role: string, is_active = true): AdminProfileLike {
  return { role, is_active } as unknown as AdminProfileLike;
}

test('admin route RBAC enforces role tiers and fails closed', () => {
  const senior = mockProfile('senior_supervisor');
  assert.equal(canAccessAdminPath(senior, '/admin'), true);
  assert.equal(canAccessAdminPath(senior, '/admin/live-map'), true);
  assert.equal(canAccessAdminPath(senior, '/admin/beat-plans'), true);
  assert.equal(canAccessAdminPath(senior, '/admin/reports'), true);
  assert.equal(canAccessAdminPath(senior, '/admin/users'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/collections'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/ar-ageing'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/price-list'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/settings'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/ar-invoices'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/inventory'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/gl'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/ap'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/pos'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/commissions'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/companies'), false);
  assert.equal(canAccessAdminPath(senior, '/admin/unknown-route'), false);

  const admin = mockProfile('admin');
  assert.equal(canAccessAdminPath(admin, '/admin/users'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/collections'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/ar-invoices'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/inventory'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/gl'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/ap'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/pos'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/commissions'), true);
  assert.equal(canAccessAdminPath(admin, '/admin/companies'), false);

  const superAdmin = mockProfile('super_admin');
  assert.equal(canAccessAdminPath(superAdmin, '/admin/companies'), true);

  assert.equal(canAccessAdminPath(mockProfile('supervisor'), '/admin'), false);
  assert.equal(canAccessAdminPath(mockProfile('admin', false), '/admin'), false);
  assert.equal(canAccessAdminPath(null, '/admin'), false);
});

test('sanitizeSavedReports strips disallowed views and coerces bounds', () => {
  const cleaned = sanitizeSavedReports([
    {
      id: '1',
      name: '  Branch Perf  ',
      source: ALLOWED_REPORT_SOURCE_IDS[2],
      columns: ['branch', '', 42],
      chartType: 'invalid_chart',
      rowLimit: 9999,
    },
    { id: '2', name: 'Evil', source: 'supervisors', columns: [], chartType: 'table', rowLimit: 50 },
    null,
    { id: '3', name: ' ', source: ALLOWED_REPORT_SOURCE_IDS[0], columns: [], chartType: 'kpi', rowLimit: 2 },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].name, 'Branch Perf');
  assert.equal(cleaned[0].chartType, 'table');
  assert.equal(cleaned[0].rowLimit, 200);
  assert.deepEqual(cleaned[0].columns, ['branch']);
});

test('sanitizeAdminNavPaths enforces role allowlist and deduplicates', () => {
  const allowed = new Set(['/admin/live-map', '/admin/users', '/admin/companies', '/admin/reports']);
  const senior = mockProfile('senior_supervisor');
  const res = sanitizeAdminNavPaths(
    ['/admin/users', '/admin/live-map', '/admin/live-map', 'https://evil.com', '/admin/companies', '/admin/reports'],
    senior,
    allowed,
  );
  assert.deepEqual(res, ['/admin/live-map', '/admin/reports']);
});

test('validatePasswordChange rejects whitespace-only, short, and mismatched passwords', () => {
  assert.deepEqual(validatePasswordChange('        ', '        '), { ok: false, reason: 'empty_or_short' });
  assert.deepEqual(validatePasswordChange('abc123', 'abc123'), { ok: false, reason: 'empty_or_short' });
  assert.deepEqual(validatePasswordChange('StrongPass1', 'StrongPass2'), { ok: false, reason: 'mismatch' });
  assert.deepEqual(validatePasswordChange('StrongPass1', 'StrongPass1'), { ok: true });
});

test('scopedAdminStorageKey isolates by company and user', () => {
  assert.equal(scopedAdminStorageKey(ADM_FAV_STORAGE_PREFIX, 'c1', 'u1'), 'mydan_adm_favs:c1:u1');
  assert.equal(scopedAdminStorageKey(ADM_FAV_STORAGE_PREFIX, null, 'u1'), null);
  assert.equal(scopedAdminStorageKey(ADM_FAV_STORAGE_PREFIX, 'c1', undefined), null);
});
