import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle, CheckCircle2, Download, MapPin, Pencil, Plus, Route, Search, Store, Trash2, X,
} from '@/components/Icons';
import EmptyState from '@/components/EmptyState';
import { ErrorState, SkeletonList } from '@/components/States';
import { useAuth } from '@/contexts/AuthContext';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import {
  isMissingPhase2ATable, useAdminRoutes, useBranches, useDeleteRoute,
  useSaveRoute, useToggleRouteActive, type AdminRouteRow,
} from '@/lib/admin-data';
import { confirm } from '@/lib/confirm';
import { exportToCsv } from '@/lib/csv-export';
import { num } from '@/lib/format';
import { canAdmin } from '@/lib/policy';
import { t } from '@/i18n';

const CHANNELS = ['GT', 'MT', 'HoReCa', 'Key Account'] as const;

interface RouteFormState {
  id?: string;
  route_code: string;
  name_ar: string;
  name_en: string;
  branch_id: string;
  channel: string;
  planned_customers: string;
  planned_visits: string;
  is_active: boolean;
}

function RouteModal({
  initial,
  branches,
  isBranchLocked,
  onClose,
}: {
  initial: RouteFormState;
  branches: { id: string; name: string }[];
  isBranchLocked: boolean;
  onClose: () => void;
}) {
  const [form, setForm] = useState<RouteFormState>(initial);
  const save = useSaveRoute();
  const dialogRef = useDialogFocus(true, onClose);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await save.mutateAsync({
        id: form.id,
        route_code: form.route_code,
        name_ar: form.name_ar,
        name_en: form.name_en || null,
        branch_id: form.branch_id || null,
        channel: form.channel || null,
        planned_customers: parseInt(form.planned_customers, 10) || 0,
        planned_visits: parseInt(form.planned_visits, 10) || 0,
        is_active: form.is_active,
      });
      onClose();
    } catch {
      // handled cleanly by mutation onError
    }
  }

  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="route-modal-title"
        className="adm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div className="row between" style={{ marginBottom: 16 }}>
          <h2 id="route-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
            {form.id ? t('تعديل المسار') : t('إضافة مسار بيع جديد')}
          </h2>
          <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="col" style={{ gap: 12 }}>
          <div className="row" style={{ gap: 10 }}>
            <label className="col grow" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
              {t('كود المسار *')}
              <input
                className="adm-field"
                dir="ltr"
                required
                placeholder="RT-CAI-01"
                value={form.route_code}
                onChange={(e) => setForm((p) => ({ ...p, route_code: e.target.value }))}
              />
            </label>

            <label className="col grow" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
              {t('القناة البيعية')}
              <select
                className="adm-field"
                value={form.channel}
                onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))}
              >
                <option value="">{t('اختر القناة')}</option>
                {CHANNELS.map((ch) => <option key={ch} value={ch}>{ch}</option>)}
              </select>
            </label>
          </div>

          <label className="col" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
            {t('اسم المسار بالعربي *')}
            <input
              className="adm-field"
              required
              placeholder={t('مثال: مسار مدينة نصر — تجزئة')}
              value={form.name_ar}
              onChange={(e) => setForm((p) => ({ ...p, name_ar: e.target.value }))}
            />
          </label>

          <label className="col" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
            {t('اسم المسار بالإنجليزي')}
            <input
              className="adm-field"
              dir="ltr"
              placeholder="Nasr City Retail Route"
              value={form.name_en}
              onChange={(e) => setForm((p) => ({ ...p, name_en: e.target.value }))}
            />
          </label>

          {!isBranchLocked && (
            <label className="col" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
              {t('الفرع')}
              <select
                className="adm-field"
                value={form.branch_id}
                onChange={(e) => setForm((p) => ({ ...p, branch_id: e.target.value }))}
              >
                <option value="">{t('بدون فرع محدد')}</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}

          <div className="row" style={{ gap: 10 }}>
            <label className="col grow" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
              {t('عدد العملاء المستهدفين')}
              <input
                type="number"
                min={0}
                dir="ltr"
                className="adm-field"
                value={form.planned_customers}
                onChange={(e) => setForm((p) => ({ ...p, planned_customers: e.target.value }))}
              />
            </label>
            <label className="col grow" style={{ gap: 4, fontSize: 13, fontWeight: 600 }}>
              {t('الزيارات المخططة')}
              <input
                type="number"
                min={0}
                dir="ltr"
                className="adm-field"
                value={form.planned_visits}
                onChange={(e) => setForm((p) => ({ ...p, planned_visits: e.target.value }))}
              />
            </label>
          </div>

          <label className="row" style={{ gap: 8, minHeight: 40, cursor: 'pointer', fontSize: 13 }}>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              style={{ width: 18, height: 18 }}
            />
            <span>{t('مسار نشط')}</span>
          </label>

          <div className="row end" style={{ gap: 8, marginTop: 6 }}>
            <button type="button" className="btn ghost" onClick={onClose}>{t('إلغاء')}</button>
            <button type="submit" className="btn primary" disabled={save.isPending}>
              {save.isPending ? t('جاري الحفظ...') : t('حفظ المسار')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminRoutes() {
  const { supervisor: me } = useAuth();
  const canWrite = canAdmin(me);
  const isBranchLocked = (me?.role === 'branch_manager' || me?.role === 'manager') && Boolean(me?.branch_id);
  const isRegionLocked = me?.role === 'senior_supervisor' && Boolean(me?.branch_id);

  const { data: branches = [] } = useBranches();
  const myBranch = useMemo(
    () => (me?.branch_id ? branches.find((b) => b.id === me.branch_id) ?? null : null),
    [branches, me?.branch_id],
  );
  const allowedBranches = useMemo(() => {
    if (isBranchLocked) return myBranch ? [myBranch] : [];
    if (isRegionLocked) {
      if (myBranch?.region_id) return branches.filter((b) => b.region_id === myBranch.region_id);
      return myBranch ? [myBranch] : [];
    }
    return branches;
  }, [branches, isBranchLocked, isRegionLocked, myBranch]);

  const [branchId, setBranchId] = useState('all');
  const [channel, setChannel] = useState('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<RouteFormState | null>(null);

  const routesQ = useAdminRoutes({
    branchId: isBranchLocked ? (me?.branch_id ?? '__none__') : branchId,
    allowedBranchIds: (isBranchLocked || isRegionLocked) ? allowedBranches.map((b) => b.id) : undefined,
    channel,
    activeOnly,
  });
  const toggleActive = useToggleRouteActive();
  const deleteRoute = useDeleteRoute();

  const filtered = useMemo(() => {
    const list = routesQ.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((r) =>
      r.route_code.toLowerCase().includes(q) ||
      r.name_ar.toLowerCase().includes(q) ||
      (r.name_en ?? '').toLowerCase().includes(q) ||
      (r.channel ?? '').toLowerCase().includes(q),
    );
  }, [routesQ.data, search]);

  const stats = useMemo(() => {
    const list = routesQ.data ?? [];
    return {
      total: list.length,
      active: list.filter((r) => r.is_active).length,
      customers: list.reduce((sum, r) => sum + (Number(r.planned_customers) || 0), 0),
      visits: list.reduce((sum, r) => sum + (Number(r.planned_visits) || 0), 0),
    };
  }, [routesQ.data]);

  const missingMigration = routesQ.isError && isMissingPhase2ATable(routesQ.error);

  const handleExport = () => {
    if (!filtered.length) return;
    exportToCsv(
      `routes_${new Date().toISOString().slice(0, 10)}`,
      [
        { header: t('كود المسار'), accessor: (r: AdminRouteRow) => r.route_code },
        { header: t('اسم المسار'), accessor: (r: AdminRouteRow) => r.name_ar },
        { header: t('الفرع'), accessor: (r: AdminRouteRow) => r.branches?.name ?? '—' },
        { header: t('القناة البيعية'), accessor: (r: AdminRouteRow) => r.channel ?? '—' },
        { header: t('العملاء المستهدفون'), accessor: (r: AdminRouteRow) => r.planned_customers ?? 0 },
        { header: t('الزيارات المخططة'), accessor: (r: AdminRouteRow) => r.planned_visits ?? 0 },
        { header: t('الحالة'), accessor: (r: AdminRouteRow) => (r.is_active ? t('نشط') : t('متوقف')) },
      ],
      filtered,
    );
  };

  return (
    <section className="adm-section">
      <div className="adm-section-header">
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Route size={22} color="#1A56DB" />
            <span>{t('إدارة خطوط السير والقنوات (Routes)')}</span>
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('تصنيف خطوط البيع حسب الفرع والقناة البيعية (GT / MT / HoReCa / Key Account) ومتابعة الطاقة المستهدفة.')}
          </p>
        </div>

        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn ghost" onClick={handleExport} disabled={!filtered.length}>
            <Download size={16} /> {t('تصدير CSV')}
          </button>
          {canWrite && (
            <button
              type="button"
              className="btn primary"
              disabled={missingMigration}
              onClick={() => setModal({
                route_code: '',
                name_ar: '',
                name_en: '',
                branch_id: isBranchLocked ? (me?.branch_id ?? '') : '',
                channel: 'GT',
                planned_customers: '0',
                planned_visits: '0',
                is_active: true,
              })}
            >
              <Plus size={16} /> {t('مسار جديد')}
            </button>
          )}
        </div>
      </div>

      {missingMigration ? (
        <div className="card" style={{ borderColor: '#FDE68A', background: '#FFFBEB', display: 'flex', alignItems: 'flex-start', gap: 12, padding: 18 }}>
          <AlertTriangle size={22} color="#B45309" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 700, color: '#92400E', marginBottom: 4 }}>
              {t('جدول المسارات بانتظار تطبيق ترقية قاعدة البيانات (Phase 2A)')}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              {t('لتفعيل شاشة إدارة المسارات (routes)، يرجى تطبيق الترحيل 20261124000001_phase2_financial_core.sql على قاعدة البيانات.')}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="adm-kpis">
            <div className="kpi">
              <div className="kpi-ic" style={{ background: '#EFF6FF', color: '#1A56DB' }}><Route size={18} /></div>
              <div className="col">
                <span className="kpi-title">{t('إجمالي المسارات')}</span>
                <strong className="big">{num(stats.total)}</strong>
              </div>
            </div>
            <div className="kpi">
              <div className="kpi-ic" style={{ background: '#ECFDF5', color: '#059669' }}><CheckCircle2 size={18} /></div>
              <div className="col">
                <span className="kpi-title">{t('المسارات النشطة')}</span>
                <strong className="big">{num(stats.active)}</strong>
              </div>
            </div>
            <div className="kpi">
              <div className="kpi-ic" style={{ background: '#F0F9FF', color: '#0369A1' }}><Store size={18} /></div>
              <div className="col">
                <span className="kpi-title">{t('العملاء المخططون')}</span>
                <strong className="big">{num(stats.customers)}</strong>
              </div>
            </div>
            <div className="kpi">
              <div className="kpi-ic" style={{ background: '#FFFBEB', color: '#D97706' }}><MapPin size={18} /></div>
              <div className="col">
                <span className="kpi-title">{t('الزيارات المخططة')}</span>
                <strong className="big">{num(stats.visits)}</strong>
              </div>
            </div>
          </div>

          <div className="adm-filter-bar">
            <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
              <Search size={15} style={{ position: 'absolute', insetInlineStart: 10, top: 12, color: '#94A3B8' }} />
              <input
                type="search"
                className="input block"
                style={{ paddingInlineStart: 32 }}
                placeholder={t('بحث بكود المسار أو اسمه...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {!isBranchLocked && (
              <select className="input" style={{ minWidth: 155 }} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="all">{t('كل الفروع')}</option>
                {allowedBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}

            <select className="input" style={{ minWidth: 145 }} value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="all">{t('كل القنوات')}</option>
              {CHANNELS.map((ch) => <option key={ch} value={ch}>{ch}</option>)}
            </select>

            <label className="row" style={{ gap: 6, fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
              <span>{t('النشط فقط')}</span>
            </label>
          </div>

          {routesQ.isPending ? (
            <SkeletonList n={4} />
          ) : routesQ.isError ? (
            <ErrorState error={routesQ.error} onRetry={() => void routesQ.refetch()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<Route />}
              title={t('لا توجد مسارات')}
              text={t('أضف مسارات البيع لتنظيم التغطية حسب الفرع والقناة البيعية.')}
              action={canWrite ? {
                label: t('مسار جديد'),
                onClick: () => setModal({
                  route_code: '',
                  name_ar: '',
                  name_en: '',
                  branch_id: isBranchLocked ? (me?.branch_id ?? '') : '',
                  channel: 'GT',
                  planned_customers: '0',
                  planned_visits: '0',
                  is_active: true,
                }),
              } : undefined}
            />
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>{t('كود المسار')}</th>
                    <th>{t('اسم المسار')}</th>
                    <th>{t('الفرع')}</th>
                    <th>{t('القناة')}</th>
                    <th>{t('العملاء المستهدفون')}</th>
                    <th>{t('الزيارات المخططة')}</th>
                    <th>{t('الحالة')}</th>
                    {canWrite && <th />}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td dir="ltr" style={{ fontFamily: 'monospace', fontWeight: 700, color: '#1A56DB' }}>{r.route_code}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0F172A' }}>{r.name_ar}</div>
                        {r.name_en && <div className="muted" style={{ fontSize: 11.5 }}>{r.name_en}</div>}
                      </td>
                      <td>{r.branches?.name ?? '—'}</td>
                      <td>{r.channel ? <span className="badge b-blue">{r.channel}</span> : '—'}</td>
                      <td>{num(r.planned_customers ?? 0)}</td>
                      <td>{num(r.planned_visits ?? 0)}</td>
                      <td>
                        <span className={`badge ${r.is_active ? 'b-green' : 'b-gray'}`}>
                          {r.is_active ? t('نشط') : t('متوقف')}
                        </span>
                      </td>
                      {canWrite && (
                        <td className="row" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="btn sm ghost"
                            onClick={() => setModal({
                              id: r.id,
                              route_code: r.route_code,
                              name_ar: r.name_ar,
                              name_en: r.name_en ?? '',
                              branch_id: r.branch_id ?? '',
                              channel: r.channel ?? '',
                              planned_customers: String(r.planned_customers ?? 0),
                              planned_visits: String(r.planned_visits ?? 0),
                              is_active: r.is_active,
                            })}
                          >
                            <Pencil size={14} /> {t('تعديل')}
                          </button>
                          <button
                            type="button"
                            className="btn sm ghost"
                            disabled={toggleActive.isPending}
                            onClick={() => toggleActive.mutate({ id: r.id, is_active: !r.is_active })}
                          >
                            {r.is_active ? t('إيقاف') : t('تفعيل')}
                          </button>
                          <button
                            type="button"
                            className="btn sm danger-ghost"
                            aria-label={t('حذف')}
                            disabled={deleteRoute.isPending}
                            onClick={async () => {
                              if (await confirm(t('حذف المسار "{name}"؟', { name: r.name_ar }))) {
                                deleteRoute.mutate(r.id);
                              }
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {modal && (
        <RouteModal
          initial={modal}
          branches={allowedBranches}
          isBranchLocked={isBranchLocked}
          onClose={() => setModal(null)}
        />
      )}
    </section>
  );
}
