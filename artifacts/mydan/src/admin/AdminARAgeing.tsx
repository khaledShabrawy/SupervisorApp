import { useState, useMemo } from 'react';
import { Landmark, Download } from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useARAgeing, useAgeingSummary, type AgeingRow, useBranches } from '@/lib/admin-data';
import { useSupervisors } from '@/lib/data';
import { t } from '@/i18n';
import { exportToCsv } from '@/lib/csv-export';
import { num } from '@/lib/format';

/* ─── Bucket palette — matches ROADMAP.md spec (no purple) ─── */
const BUCKET_STYLE: Record<string, { bg: string; border: string; color: string }> = {
  'جاري':      { bg: '#ECFDF5', border: '#A7F3D0', color: '#065F46' },
  '1-30 يوم':  { bg: '#FFFBEB', border: '#FDE68A', color: '#92400E' },
  '31-60 يوم': { bg: '#FFF7ED', border: '#FED7AA', color: '#9A3412' },
  '61-90 يوم': { bg: '#FEF2F2', border: '#FECACA', color: '#B91C1C' },
  '90+ يوم':   { bg: '#7F1D1D', border: '#7F1D1D', color: '#FEE2E2' },
};
const BUCKET_ORDER = ['جاري', '1-30 يوم', '31-60 يوم', '61-90 يوم', '90+ يوم'];

function fmt(n: number) {
  return n.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function AdminARAgeing() {
  const { supervisor: me } = useAuth();
  const [supervisorId, setSupervisorId]     = useState('all');
  const [branchName, setBranchName]         = useState('all');
  const [search, setSearch]                 = useState('');
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null);

  const { items: supervisors } = useSupervisors();
  const { data: branches = [] } = useBranches();

  const isBranchRole = me?.role === 'branch_manager' || me?.role === 'manager';
  const isRegionRole = me?.role === 'senior_supervisor';

  const myBranch = useMemo(
    () => (me?.branch_id ? branches.find((b) => b.id === me.branch_id) ?? null : null),
    [branches, me?.branch_id]
  );

  const allowedBranches = useMemo(() => {
    if (isBranchRole) {
      if (!me?.branch_id) return [] as typeof branches;
      return myBranch ? [myBranch] : [];
    }
    if (isRegionRole) {
      if (!me?.branch_id) return [] as typeof branches;
      if (myBranch?.region_id) {
        return branches.filter((b) => b.region_id === myBranch.region_id);
      }
      return myBranch ? [myBranch] : [];
    }
    return branches;
  }, [branches, isBranchRole, isRegionRole, me?.branch_id, myBranch]);

  const effectiveBranchName = isBranchRole
    ? (myBranch?.name ?? '__none__')
    : branchName !== 'all'
      ? branchName
      : undefined;

  const allowedBranchNames = useMemo(
    () => (isBranchRole || isRegionRole ? allowedBranches.map((b) => b.name) : undefined),
    [isBranchRole, isRegionRole, allowedBranches]
  );

  const filteredSupervisors = useMemo(() => {
    if (isBranchRole) {
      return me?.branch_id ? supervisors.filter((s) => s.branch_id === me.branch_id) : [];
    }
    if (isRegionRole) {
      const ids = new Set(allowedBranches.map((b) => b.id));
      return supervisors.filter((s) => s.branch_id && ids.has(s.branch_id));
    }
    if (effectiveBranchName) {
      const b = branches.find((item) => item.name === effectiveBranchName);
      if (b) return supervisors.filter((s) => s.branch_id === b.id);
    }
    return supervisors;
  }, [supervisors, branches, allowedBranches, isBranchRole, isRegionRole, me?.branch_id, effectiveBranchName]);

  const supervisorFilter = supervisorId !== 'all' ? supervisorId : undefined;

  const { data: rows = [], isLoading, error, refetch } = useARAgeing({
    supervisorId:    supervisorFilter,
    branchName:      effectiveBranchName === '__none__' ? undefined : effectiveBranchName,
    allowedBranches: allowedBranchNames,
    searchCustomer:  search || undefined,
  });
  const {
    data: summaryRows,
    isLoading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useAgeingSummary({
    supervisorId: supervisorFilter,
    branchName:   effectiveBranchName === '__none__' ? undefined : effectiveBranchName,
  });

  const serverBuckets = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    for (const s of summaryRows ?? []) {
      map[s.aging_bucket] = { count: Number(s.record_count), total: Number(s.total_outstanding) };
    }
    return map;
  }, [summaryRows]);

  const summaryAvailable = !summaryLoading && !summaryError && summaryRows !== undefined;
  const grandTotal = useMemo(
    () => Object.values(serverBuckets).reduce((s, b) => s + b.total, 0),
    [serverBuckets]
  );

  const displayed = useMemo(
    () => (selectedBucket ? rows.filter((r) => r.aging_bucket === selectedBucket) : rows),
    [rows, selectedBucket]
  );

  function handleExport() {
    exportToCsv(
      `ar-ageing-${new Date().toISOString().slice(0, 10)}`,
      [
        { header: 'العميل', accessor: (r: AgeingRow) => r.customer_name },
        { header: 'الفئة', accessor: (r: AgeingRow) => r.customer_class ?? '' },
        { header: 'المشرف', accessor: (r: AgeingRow) => r.supervisor_name },
        { header: 'الفرع', accessor: (r: AgeingRow) => r.branch_name ?? '' },
        { header: 'المبلغ', accessor: (r: AgeingRow) => r.amount },
        { header: 'المتبقي', accessor: (r: AgeingRow) => r.outstanding },
        { header: 'تاريخ الاستحقاق', accessor: (r: AgeingRow) => r.due_date ?? '' },
        { header: 'أيام التأخر', accessor: (r: AgeingRow) => r.aging_days ?? '' },
        { header: 'المجموعة', accessor: (r: AgeingRow) => r.aging_bucket },
      ],
      displayed
    );
  }

  return (
    <section className="adm-section">
      {/* ── Header ── */}
      <div className="adm-section-header">
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Landmark size={21} color="#1A56DB" />
            <span>{t('الذمم المدينة')}</span>
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('تحليل أعمار الديون والمستحقات المفتوحة حسب شرائح التأخير والعملاء.')}
          </p>
        </div>
        <button type="button" className="btn primary" onClick={handleExport}
          disabled={displayed.length === 0}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
          <Download size={16} /> {t('تصدير CSV')}
        </button>
      </div>

      {/* ── Filters ── */}
      <div className="adm-filter-bar">
        <input
          type="text"
          className="adm-field"
          style={{ maxWidth: 210 }}
          placeholder={t('بحث عن عميل...')}
          aria-label={t('بحث عن عميل...')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="adm-field" style={{ maxWidth: 185 }} aria-label={t('كل المشرفين')}
          value={supervisorId} onChange={(e) => setSupervisorId(e.target.value)}>
          <option value="all">{t('كل المشرفين')}</option>
          {filteredSupervisors.map((s) => (
            <option key={s.id} value={s.id}>{s.full_name}</option>
          ))}
        </select>
        {!isBranchRole && (
          <select className="adm-field" style={{ maxWidth: 165 }} aria-label={t('كل الفروع')}
            value={branchName} onChange={(e) => { setBranchName(e.target.value); setSupervisorId('all'); }}>
            <option value="all">{t('كل الفروع')}</option>
            {allowedBranches.map((b) => (
              <option key={b.id} value={b.name}>{b.name}</option>
            ))}
          </select>
        )}
        {selectedBucket && (
          <button type="button" className="btn sm ghost" onClick={() => setSelectedBucket(null)}>
            {t('إظهار الكل')}
          </button>
        )}
        <div style={{ marginInlineStart: 'auto', fontSize: 13, color: '#475569' }}>
          {t('إجمالي الذمم')}:{' '}
          <strong style={{ color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
            {summaryAvailable ? fmt(grandTotal) : '—'}
          </strong>
          {selectedBucket && <span style={{ marginInlineStart: 8, color: '#1A56DB' }}>— {t('فلتر')}: {selectedBucket}</span>}
        </div>
      </div>

      {/* ── Bucket summary cards ── */}
      {!summaryAvailable && (
        <div role="status" className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span className="muted" style={{ fontSize: 13 }}>
            {summaryLoading ? t('جارٍ التحميل...') : t('تعذر تحميل إجمالي الذمم')}
          </span>
          {summaryError && (
            <button type="button" className="btn sm ghost" onClick={() => void refetchSummary()}>
              {t('إعادة المحاولة')}
            </button>
          )}
        </div>
      )}
      {summaryAvailable && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12 }}>
            {BUCKET_ORDER.map((bucket) => {
              const stats = serverBuckets[bucket] ?? { count: 0, total: 0 };
              const active = selectedBucket === bucket;
              const palette = BUCKET_STYLE[bucket] ?? { bg: '#F1F5F9', border: '#E2E8F0', color: '#374151' };
              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => setSelectedBucket(active ? null : bucket)}
                  className={`adm-bucket-card${active ? ' active' : ''}`}
                  style={{ background: palette.bg, borderColor: active ? '#1A56DB' : palette.border, color: palette.color }}>
                  <div className="adm-bucket-card__label">{bucket}</div>
                  <div className="adm-bucket-card__amount">{fmt(stats.total)}</div>
                  <div className="adm-bucket-card__count">{num(stats.count)} {t('عملية')}</div>
                </button>
              );
            })}
          </div>
          {search.trim() && (
            <div className="muted" style={{ fontSize: 12 }}>
              {t('تعرض البطاقات إجمالي الذمم على مستوى الفلتر العام، بينما يتم تصفية الجدول أدناه بالبحث.')}
            </div>
          )}
        </div>
      )}

      {/* ── Data table ── */}
      {isLoading ? (
        <div className="adm-empty">{t('جارٍ التحميل...')}</div>
      ) : error ? (
        <div className="card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ color: '#EF4444', fontWeight: 600 }}>{t('تعذر تحميل البيانات')}</div>
          <button type="button" className="btn sm ghost" onClick={() => void refetch()}>{t('إعادة المحاولة')}</button>
        </div>
      ) : displayed.length === 0 ? (
        <div className="card adm-empty">{t('لا توجد ذمم مستحقة')}</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('العميل')}</th>
                <th>{t('الفئة')}</th>
                <th>{t('المشرف')}</th>
                <th>{t('الفرع')}</th>
                <th style={{ textAlign: 'end' }}>{t('المبلغ')}</th>
                <th style={{ textAlign: 'end' }}>{t('المتبقي')}</th>
                <th>{t('الاستحقاق')}</th>
                <th style={{ textAlign: 'center' }}>{t('الأيام')}</th>
                <th>{t('المجموعة')}</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((r: AgeingRow) => {
                const palette = BUCKET_STYLE[r.aging_bucket] ?? { bg: '#F1F5F9', border: '#E2E8F0', color: '#374151' };
                return (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600, color: '#0F172A' }}>{r.customer_name}</td>
                    <td style={{ color: '#64748B' }}>{r.customer_class ?? '—'}</td>
                    <td>{r.supervisor_name}</td>
                    <td style={{ color: '#64748B' }}>{r.branch_name ?? '—'}</td>
                    <td style={{ textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}>{fmt(Number(r.amount))}</td>
                    <td style={{ textAlign: 'end', fontVariantNumeric: 'tabular-nums', fontWeight: 700, color: '#B91C1C' }}>
                      {fmt(Number(r.outstanding))}
                    </td>
                    <td style={{ color: '#64748B' }}>{r.due_date ?? '—'}</td>
                    <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {r.aging_days != null ? r.aging_days : '—'}
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-block', padding: '2px 10px', borderRadius: 20,
                        fontSize: 11.5, fontWeight: 700,
                        background: palette.bg, color: palette.color,
                      }}>
                        {r.aging_bucket}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
