import { canAccessAdminRole, type AdminMinRole } from '../lib/policy.ts';

export type AdminProfileLike = Parameters<typeof canAccessAdminRole>[0];

export const ALLOWED_REPORT_SOURCE_IDS = [
  'vw_daily_kpi_supervisor',
  'vw_perfect_store_index',
  'vw_branch_performance',
  'vw_competitor_heatmap',
  'vw_oor_analysis',
  'vw_asset_fleet_health',
] as const;

const ALLOWED_SOURCE_SET = new Set<string>(ALLOWED_REPORT_SOURCE_IDS);
const ALLOWED_CHART_TYPES = new Set<'table' | 'bar' | 'kpi'>(['table', 'bar', 'kpi']);

export interface SanitizedReportConfig {
  id: string;
  name: string;
  source: string;
  columns: string[];
  chartType: 'table' | 'bar' | 'kpi';
  valueCol: string;
  labelCol: string;
  rowLimit: number;
  createdAt: string;
}

export function sanitizeSavedReports(raw: unknown): SanitizedReportConfig[] {
  if (!Array.isArray(raw)) return [];
  const valid: SanitizedReportConfig[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || !r.id.trim() || r.id.length > 80) continue;
    if (typeof r.name !== 'string' || !r.name.trim() || r.name.length > 160) continue;
    if (typeof r.source !== 'string' || !ALLOWED_SOURCE_SET.has(r.source)) continue;
    const chartType =
      typeof r.chartType === 'string' && ALLOWED_CHART_TYPES.has(r.chartType as 'table' | 'bar' | 'kpi')
        ? (r.chartType as 'table' | 'bar' | 'kpi')
        : 'table';
    const columns = Array.isArray(r.columns)
      ? r.columns
          .filter((c): c is string => typeof c === 'string' && c.trim().length > 0 && c.length <= 64)
          .slice(0, 30)
      : [];
    const parsedLimit = Number(r.rowLimit);
    const rowLimit = Number.isFinite(parsedLimit)
      ? Math.min(200, Math.max(10, Math.round(parsedLimit)))
      : 100;
    valid.push({
      id: r.id,
      name: r.name.trim(),
      source: r.source,
      columns,
      chartType,
      valueCol: typeof r.valueCol === 'string' && r.valueCol.length <= 64 ? r.valueCol : '',
      labelCol: typeof r.labelCol === 'string' && r.labelCol.length <= 64 ? r.labelCol : '',
      rowLimit,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
    });
  }
  return valid;
}

/**
 * Authoritative RBAC policy map for every route under `/admin/*`.
 * Keeps monitoring views accessible to `senior_supervisor` (`panel`) while blocking
 * sensitive tenant, user, pricing, financial, and audit mutations behind `admin` / `super_admin`.
 */
export const ADMIN_ROUTE_ROLE_MAP: Readonly<Record<string, AdminMinRole>> = {
  '/admin': 'panel',
  '/admin/live-map': 'panel',
  '/admin/beat-plans': 'panel',
  '/admin/field-surveys': 'panel',
  '/admin/prospects': 'panel',
  '/admin/customers': 'panel',
  '/admin/products': 'panel',
  '/admin/shelf-share': 'panel',
  '/admin/surveys': 'panel',
  '/admin/assets': 'panel',
  '/admin/targets': 'panel',
  '/admin/training': 'panel',
  '/admin/notifications': 'panel',
  '/admin/reports': 'panel',
  '/admin/users': 'admin',
  '/admin/branches': 'admin',
  '/admin/routes': 'admin',
  '/admin/price-list': 'admin',
  '/admin/ar-ageing': 'admin',
  '/admin/collections': 'admin',
  '/admin/ar-invoices': 'admin',
  '/admin/inventory': 'admin',
  '/admin/gl': 'admin',
  '/admin/ap': 'admin',
  '/admin/pos': 'admin',
  '/admin/commissions': 'admin',
  '/admin/settings': 'admin',
  '/admin/audit': 'admin',
  '/admin/bulk-import': 'admin',
  '/admin/companies': 'super_admin',
};

export function normalizeAdminPath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean || '/admin';
}

export function requiredRoleForAdminPath(pathname: string): AdminMinRole {
  const clean = normalizeAdminPath(pathname);
  return ADMIN_ROUTE_ROLE_MAP[clean] ?? 'admin';
}

export function canAccessAdminPath(profile: AdminProfileLike, pathname: string): boolean {
  return canAccessAdminRole(profile, requiredRoleForAdminPath(pathname));
}

export function sanitizeAdminNavPaths(
  raw: unknown,
  profile: AdminProfileLike,
  allowedPaths: ReadonlySet<string>,
  maxItems = 8,
): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = normalizeAdminPath(item);
    if (!allowedPaths.has(clean) || seen.has(clean)) continue;
    if (!canAccessAdminPath(profile, clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function validatePasswordChange(
  password: string,
  confirm: string,
): { ok: true } | { ok: false; reason: 'empty_or_short' | 'mismatch' } {
  if (password.trim().length < 8 || password.length < 8) {
    return { ok: false, reason: 'empty_or_short' };
  }
  if (password !== confirm) {
    return { ok: false, reason: 'mismatch' };
  }
  return { ok: true };
}

export const ADM_FAV_STORAGE_PREFIX = 'mydan_adm_favs';
export const ADM_RECENT_STORAGE_PREFIX = 'mydan_adm_recent';

export function scopedAdminStorageKey(
  prefix: string,
  companyId?: string | null,
  supervisorId?: string | null,
): string | null {
  if (!companyId || !supervisorId) return null;
  return `${prefix}:${companyId}:${supervisorId}`;
}

export function clearScopedAdminPrefs(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith(`${ADM_FAV_STORAGE_PREFIX}:`) || k.startsWith(`${ADM_RECENT_STORAGE_PREFIX}:`))) {
        keys.push(k);
      }
    }
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {
    // ignore storage errors
  }
}
