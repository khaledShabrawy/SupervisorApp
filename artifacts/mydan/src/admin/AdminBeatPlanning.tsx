import { useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Calendar, CheckCircle2, ChevronDown, ChevronUp, MapPin, Pencil,
  Plus, RefreshCw, Route, Search, Trash2, Users, X, Zap,
} from '@/components/Icons';
import EmptyState from '@/components/EmptyState';
import { ErrorState, SkeletonList } from '@/components/States';
import { useAuth } from '@/contexts/AuthContext';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useBranches, useAdminBeatPlans, useBeatPlanCustomerPool, useCopyBeatPlanWeek, useDeleteBeatPlan, useSaveBeatPlan, type AdminBeatPlanRow, type BeatPlanCustomerOption } from '@/lib/admin-data';
import { confirm } from '@/lib/confirm';
import { useSupervisors } from '@/lib/data';
import { DAYS, fmtDate, num, todayStr } from '@/lib/format';
import { canAdmin } from '@/lib/policy';
import { optimizeRoute, totalRouteKm } from '@/lib/visit-geo';
import { t } from '@/i18n';

const STATUS_META: Record<AdminBeatPlanRow['status'], { label: string; cls: string }> = {
  draft:     { label: 'مسودة', cls: 'b-gray' },
  active:    { label: 'معتمدة', cls: 'b-blue' },
  completed: { label: 'مكتملة', cls: 'b-green' },
};

function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + delta));
  return dt.toISOString().slice(0, 10);
}

/** Aligns selected anchor date to Saturday (Egyptian FMCG workweek start: Sat–Fri). */
function weekStartSaturday(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offset = dow === 6 ? 0 : -(dow + 1);
  return addDays(isoDate, offset);
}

function dayNameForDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return DAYS[dt.getUTCDay()] ?? '';
}

function computeDistanceKm(
  stops: BeatPlanCustomerOption[],
  branchStart?: { latitude: number | null; longitude: number | null } | null,
): number {
  const located = stops.filter((c) => Number.isFinite(c.latitude) && Number.isFinite(c.longitude));
  if (located.length === 0) return 0;
  const hasBranchOrigin = branchStart && Number.isFinite(branchStart.latitude) && Number.isFinite(branchStart.longitude);
  const startLat = hasBranchOrigin ? branchStart!.latitude! : located[0].latitude!;
  const startLng = hasBranchOrigin ? branchStart!.longitude! : located[0].longitude!;
  return totalRouteKm(stops, startLat, startLng);
}

function DayPlanModal({
  planDate,
  supervisorId,
  supervisorName,
  supervisorBranchName,
  branchCoords,
  existing,
  customers,
  onClose,
}: {
  planDate: string;
  supervisorId: string;
  supervisorName: string;
  supervisorBranchName?: string | null;
  branchCoords?: { latitude: number | null; longitude: number | null } | null;
  existing?: AdminBeatPlanRow;
  customers: BeatPlanCustomerOption[];
  onClose: () => void;
}) {
  const dialogRef = useDialogFocus(true, onClose);
  const savePlan = useSaveBeatPlan();

  const [selectedIds, setSelectedIds] = useState<string[]>(() => existing?.customer_ids_ordered ?? []);
  const [status, setStatus] = useState<AdminBeatPlanRow['status']>(existing?.status ?? 'active');
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'supervisor' | 'all'>('supervisor');
  const dragIdx = useRef<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const selectedStops = useMemo(
    () => selectedIds.map((id) => customerMap.get(id)).filter((c): c is BeatPlanCustomerOption => Boolean(c)),
    [selectedIds, customerMap],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const estimatedKm = useMemo(() => computeDistanceKm(selectedStops, branchCoords), [selectedStops, branchCoords]);

  const availablePool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (selectedSet.has(c.id)) return false;
      if (scopeFilter === 'supervisor') {
        const matchesSup = c.supervisor_id === supervisorId;
        const matchesBranch = supervisorBranchName && c.branch === supervisorBranchName && !c.supervisor_id;
        if (!matchesSup && !matchesBranch) return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.customer_code ?? '').toLowerCase().includes(q) ||
        (c.address ?? '').toLowerCase().includes(q) ||
        (c.customer_type ?? '').toLowerCase().includes(q)
      );
    });
  }, [customers, selectedSet, scopeFilter, supervisorId, supervisorBranchName, search]);

  const addStop = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const removeStop = (id: string) => {
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const moveStop = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleDrop = (targetIdx: number) => {
    const from = dragIdx.current;
    dragIdx.current = null;
    setDragOverIdx(null);
    if (from == null || from === targetIdx) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const handleOptimize = () => {
    const located = selectedStops.filter((c) => Number.isFinite(c.latitude) && Number.isFinite(c.longitude));
    if (located.length < 2) return;
    const hasBranchOrigin = branchCoords && Number.isFinite(branchCoords.latitude) && Number.isFinite(branchCoords.longitude);
    const startLat = hasBranchOrigin ? branchCoords!.latitude! : located[0].latitude!;
    const startLng = hasBranchOrigin ? branchCoords!.longitude! : located[0].longitude!;
    const sorted = optimizeRoute(selectedStops, startLat, startLng);
    setSelectedIds(sorted.map((c) => c.id));
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await savePlan.mutateAsync({
        id: existing?.id,
        supervisor_id: supervisorId,
        plan_date: planDate,
        customer_ids_ordered: selectedIds,
        total_distance_km: estimatedKm,
        status,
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
        aria-labelledby="beat-modal-title"
        className="adm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 680 }}
      >
        <div className="row between" style={{ marginBottom: 14 }}>
          <div>
            <h2 id="beat-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
              {t('تعديل خطة سير اليوم')} — {dayNameForDate(planDate)} ({fmtDate(planDate)})
            </h2>
            <p className="muted" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
              {supervisorName} · {t('{n} محطة', { n: num(selectedStops.length) })} · {num(estimatedKm)} {t('كم')}
            </p>
          </div>
          <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="col" style={{ gap: 14 }}>
          <div className="row between" style={{ gap: 10, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <span>{t('حالة الخطة:')}</span>
              <select className="adm-field" style={{ width: 150 }} value={status} onChange={(e) => setStatus(e.target.value as AdminBeatPlanRow['status'])}>
                <option value="draft">{t('مسودة')}</option>
                <option value="active">{t('معتمدة')}</option>
                <option value="completed">{t('مكتملة')}</option>
              </select>
            </label>

            <button
              type="button"
              className="btn sm ghost"
              onClick={handleOptimize}
              disabled={selectedStops.length < 2}
              title={t('إعادة ترتيب العملاء لأقصر مسافة جغرافية')}
            >
              <Zap size={15} /> {t('تحسين المسار جغرافياً')}
            </button>
          </div>

          {/* Ordered stops */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
              {t('محطات الزيارة المرتبة (اسحب أو استخدم الأسهم)')}
            </div>
            {selectedStops.length === 0 ? (
              <div style={{ padding: 14, borderRadius: 10, background: '#F8FAFC', border: '1px dashed #CBD5E1', color: '#64748B', fontSize: 13, textAlign: 'center' }}>
                {t('لم تتم إضافة عملاء بعد. اختر العملاء من القائمة بالأسفل.')}
              </div>
            ) : (
              <div className="col" style={{ gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                {selectedStops.map((c, idx) => (
                  <div
                    key={c.id}
                    draggable
                    onDragStart={() => { dragIdx.current = idx; }}
                    onDragOver={(e: DragEvent) => { e.preventDefault(); setDragOverIdx(idx); }}
                    onDrop={() => handleDrop(idx)}
                    onDragEnd={() => { dragIdx.current = null; setDragOverIdx(null); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: dragOverIdx === idx ? '#EFF6FF' : '#F8FAFC',
                      border: `1px solid ${dragOverIdx === idx ? '#1A56DB' : '#E2E8F0'}`,
                      cursor: 'grab',
                    }}
                  >
                    <div className="row" style={{ gap: 8, minWidth: 0, flex: 1 }}>
                      <span className="badge b-blue" style={{ minWidth: 26, justifyContent: 'center', fontVariantNumeric: 'tabular-nums' }}>
                        {idx + 1}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {c.name}
                        </div>
                        <div className="muted" style={{ fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {c.customer_code ? `${c.customer_code} · ` : ''}{c.address}
                        </div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                      <button type="button" className="icon-btn" aria-label={t('تحريك لأعلى')} disabled={idx === 0} onClick={() => moveStop(idx, -1)}>
                        <ChevronUp size={15} />
                      </button>
                      <button type="button" className="icon-btn" aria-label={t('تحريك لأسفل')} disabled={idx === selectedStops.length - 1} onClick={() => moveStop(idx, 1)}>
                        <ChevronDown size={15} />
                      </button>
                      <button type="button" className="icon-btn" style={{ color: '#DC2626' }} aria-label={t('حذف')} onClick={() => removeStop(c.id)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Available customer picker */}
          <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
            <div className="row between" style={{ gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{t('إضافة عملاء إلى الخطة')}</div>
              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className={`chip ${scopeFilter === 'supervisor' ? 'on' : ''}`}
                  onClick={() => setScopeFilter('supervisor')}
                  style={{ fontSize: 12 }}
                >
                  {t('عملاء المشرف')}
                </button>
                <button
                  type="button"
                  className={`chip ${scopeFilter === 'all' ? 'on' : ''}`}
                  onClick={() => setScopeFilter('all')}
                  style={{ fontSize: 12 }}
                >
                  {t('كل العملاء')}
                </button>
              </div>
            </div>

            <div style={{ position: 'relative', marginBottom: 8 }}>
              <Search size={15} style={{ position: 'absolute', insetInlineStart: 10, top: 11, color: '#94A3B8' }} />
              <input
                type="search"
                className="adm-field"
                style={{ paddingInlineStart: 32 }}
                placeholder={t('ابحث باسم العميل أو الكود أو العنوان...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="col" style={{ gap: 6, maxHeight: 190, overflowY: 'auto' }}>
              {availablePool.slice(0, 60).map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    background: '#FFFFFF',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#0F172A' }}>
                      {c.name}
                      {c.customer_code && <span className="muted" style={{ fontFamily: 'monospace', fontSize: 11, marginInlineStart: 6 }}>{c.customer_code}</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 11.5 }}>{c.address}</div>
                  </div>
                  <button type="button" className="btn sm ghost" onClick={() => addStop(c.id)}>
                    <Plus size={14} /> {t('إضافة')}
                  </button>
                </div>
              ))}
              {availablePool.length === 0 && (
                <div className="muted" style={{ textAlign: 'center', padding: 14, fontSize: 12.5 }}>
                  {t('لا يوجد عملاء إضافيون مطابقون للبحث.')}
                </div>
              )}
            </div>
          </div>

          <div className="row end" style={{ gap: 8, marginTop: 4 }}>
            <button type="button" className="btn ghost" onClick={onClose}>{t('إلغاء')}</button>
            <button type="submit" className="btn primary" disabled={savePlan.isPending}>
              {savePlan.isPending ? t('جاري الحفظ...') : t('حفظ خطة اليوم')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminBeatPlanning() {
  const { supervisor: me } = useAuth();
  const canWrite = canAdmin(me);

  const isBranchLocked = (me?.role === 'branch_manager' || me?.role === 'manager') && Boolean(me?.branch_id);
  const isRegionLocked = me?.role === 'senior_supervisor' && Boolean(me?.branch_id);

  const { data: branches = [] } = useBranches();
  const { items: supervisors } = useSupervisors();
  const customerPool = useBeatPlanCustomerPool();
  const copyWeek = useCopyBeatPlanWeek();
  const deletePlan = useDeleteBeatPlan();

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
  const [selectedSupId, setSelectedSupId] = useState('');
  const [weekAnchor, setWeekAnchor] = useState(() => weekStartSaturday(todayStr()));
  const [editingDate, setEditingDate] = useState<string | null>(null);

  const effectiveBranchId = isBranchLocked ? (me?.branch_id ?? '__none__') : branchId;

  const filteredSupervisors = useMemo(() => {
    const active = supervisors.filter((s) => s.is_active && s.role !== 'super_admin');
    const allowedBranchIds = new Set(allowedBranches.map((b) => b.id));
    return active.filter((s) => {
      if ((isBranchLocked || isRegionLocked) && (!s.branch_id || !allowedBranchIds.has(s.branch_id))) return false;
      if (effectiveBranchId !== 'all' && s.branch_id !== effectiveBranchId) return false;
      return true;
    });
  }, [supervisors, allowedBranches, isBranchLocked, isRegionLocked, effectiveBranchId]);

  const activeSupervisor = useMemo(() => {
    if (!filteredSupervisors.length) return null;
    return filteredSupervisors.find((s) => s.id === selectedSupId) ?? filteredSupervisors[0];
  }, [filteredSupervisors, selectedSupId]);

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekAnchor, i)),
    [weekAnchor],
  );
  const prevWeekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekAnchor, i - 7)),
    [weekAnchor],
  );

  const plansQ = useAdminBeatPlans({
    supervisorId: activeSupervisor?.id ?? '__none__',
    allowedSupervisorIds: activeSupervisor ? [activeSupervisor.id] : [],
    dateFrom: weekDates[0],
    dateTo: weekDates[6],
  });

  const planByDate = useMemo(
    () => new Map((plansQ.data ?? []).map((p) => [p.plan_date, p])),
    [plansQ.data],
  );

  const customerMap = useMemo(
    () => new Map((customerPool.data ?? []).map((c) => [c.id, c])),
    [customerPool.data],
  );

  const activeBranch = useMemo(
    () => (activeSupervisor?.branch_id ? branches.find((b) => b.id === activeSupervisor.branch_id) ?? null : null),
    [branches, activeSupervisor?.branch_id],
  );

  const weekStats = useMemo(() => {
    const list = plansQ.data ?? [];
    const totalStops = list.reduce((sum, p) => sum + (p.customer_ids_ordered?.length ?? 0), 0);
    const totalKm = Math.round(list.reduce((sum, p) => sum + (Number(p.total_distance_km) || 0), 0) * 10) / 10;
    const activeCount = list.filter((p) => p.status === 'active' || p.status === 'completed').length;
    return { plannedDays: list.length, totalStops, totalKm, activeCount };
  }, [plansQ.data]);

  const today = todayStr();

  return (
    <section className="adm-section">
      <div className="adm-section-header">
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Route size={22} color="#1A56DB" />
            <span>{t('تخطيط المسارات الأسبوعية (Beat Plans)')}</span>
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('بناء وترتيب جدول الزيارات اليومية والأسبوعية لكل مشرف ونسخ الخطط من الأسابيع السابقة.')}
          </p>
        </div>

        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {canWrite && activeSupervisor && (
            <button
              type="button"
              className="btn ghost"
              disabled={copyWeek.isPending}
              onClick={async () => {
                if (!(await confirm(t('نسخ خطط الأسبوع السابق لـ "{name}" إلى هذا الأسبوع؟', { name: activeSupervisor.full_name })))) return;
                copyWeek.mutate({
                  supervisor_id: activeSupervisor.id,
                  sourceDates: prevWeekDates,
                  targetDates: weekDates,
                });
              }}
            >
              <RefreshCw size={15} className={copyWeek.isPending ? 's-spin' : ''} />
              <span>{t('نسخ من الأسبوع السابق')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="adm-filter-bar">
        {!isBranchLocked && (
          <select
            className="input"
            style={{ minWidth: 160 }}
            value={branchId}
            onChange={(e) => { setBranchId(e.target.value); setSelectedSupId(''); }}
          >
            <option value="all">{t('كل الفروع')}</option>
            {allowedBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}

        <select
          className="input"
          style={{ minWidth: 210 }}
          value={activeSupervisor?.id ?? ''}
          onChange={(e) => setSelectedSupId(e.target.value)}
        >
          {filteredSupervisors.length === 0 ? (
            <option value="">{t('لا يوجد مشرفون')}</option>
          ) : (
            filteredSupervisors.map((s) => <option key={s.id} value={s.id}>{s.full_name}{s.supervisor_code ? ` (${s.supervisor_code})` : ''}</option>)
          )}
        </select>

        <div className="row" style={{ gap: 6, alignItems: 'center' }}>
          <button type="button" className="btn sm ghost" onClick={() => setWeekAnchor(addDays(weekAnchor, -7))}>
            {t('الأسبوع السابق')}
          </button>
          <input
            type="date"
            className="input"
            dir="ltr"
            style={{ width: 148 }}
            value={weekAnchor}
            onChange={(e) => e.target.value && setWeekAnchor(weekStartSaturday(e.target.value))}
          />
          <button type="button" className="btn sm ghost" onClick={() => setWeekAnchor(weekStartSaturday(todayStr()))}>
            {t('الأسبوع الحالي')}
          </button>
          <button type="button" className="btn sm ghost" onClick={() => setWeekAnchor(addDays(weekAnchor, 7))}>
            {t('الأسبوع التالي')}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="adm-kpis">
        <div className="kpi">
          <div className="kpi-ic" style={{ background: '#EFF6FF', color: '#1A56DB' }}><Calendar size={18} /></div>
          <div className="col">
            <span className="kpi-title">{t('الأيام المخططة')}</span>
            <strong className="big">{num(weekStats.plannedDays)} / {num(7)}</strong>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-ic" style={{ background: '#ECFDF5', color: '#059669' }}><Users size={18} /></div>
          <div className="col">
            <span className="kpi-title">{t('إجمالي المحطات المجدولة')}</span>
            <strong className="big">{num(weekStats.totalStops)}</strong>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-ic" style={{ background: '#FFFBEB', color: '#D97706' }}><MapPin size={18} /></div>
          <div className="col">
            <span className="kpi-title">{t('المسافة التقديرية (كم)')}</span>
            <strong className="big">{num(weekStats.totalKm)}</strong>
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-ic" style={{ background: '#F0F9FF', color: '#0369A1' }}><CheckCircle2 size={18} /></div>
          <div className="col">
            <span className="kpi-title">{t('الخطط المعتمدة')}</span>
            <strong className="big">{num(weekStats.activeCount)}</strong>
          </div>
        </div>
      </div>

      {/* 7-Day Weekly Plan Grid */}
      {!activeSupervisor ? (
        <EmptyState icon={<Users />} title={t('لا يوجد مشرفون')} text={t('اختر فرعاً يحتوي على مشرفين نشطين لعرض وتعديل خطط السير.')} />
      ) : plansQ.isPending ? (
        <SkeletonList n={4} />
      ) : plansQ.isError ? (
        <ErrorState error={plansQ.error} onRetry={() => void plansQ.refetch()} />
      ) : (
        <div className="adm-week-grid">
          {weekDates.map((d) => {
            const plan = planByDate.get(d);
            const stops = (plan?.customer_ids_ordered ?? []).map((id) => customerMap.get(id)).filter((c): c is BeatPlanCustomerOption => Boolean(c));
            const meta = plan ? (STATUS_META[plan.status] ?? STATUS_META.active) : null;
            const isToday = d === today;
            return (
              <div key={d} className={`adm-day-card${isToday ? ' today' : ''}`}>
                <div className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#0F172A' }}>
                      {dayNameForDate(d)}
                      {isToday && <span className="badge b-blue" style={{ marginInlineStart: 6, fontSize: 10 }}>{t('اليوم')}</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 12 }}>{fmtDate(d)}</div>
                  </div>
                  {meta ? (
                    <span className={`badge ${meta.cls}`}>{t(meta.label)}</span>
                  ) : (
                    <span className="badge b-gray">{t('غير مخطط')}</span>
                  )}
                </div>

                <div className="row between" style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '8px 10px', fontSize: 12.5 }}>
                  <span>{t('{n} محطة', { n: num(plan?.customer_ids_ordered?.length ?? 0) })}</span>
                  <span className="muted">{num(Number(plan?.total_distance_km) || 0)} {t('كم')}</span>
                </div>

                {stops.length > 0 ? (
                  <div className="col" style={{ gap: 4, flex: 1 }}>
                    {stops.slice(0, 4).map((c, idx) => (
                      <div key={c.id} style={{ fontSize: 12.5, color: '#334155', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 700, color: '#1A56DB', minWidth: 18 }}>{idx + 1}.</span>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
                      </div>
                    ))}
                    {stops.length > 4 && (
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {t('+{n} عملاء آخرين', { n: num(stops.length - 4) })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="muted" style={{ fontSize: 12.5, padding: '10px 0', flex: 1 }}>
                    {t('لا توجد زيارات مجدولة لهذا اليوم.')}
                  </div>
                )}

                {canWrite && (
                  <div className="row" style={{ gap: 6, marginTop: 'auto' }}>
                    <button type="button" className="btn sm ghost grow" onClick={() => setEditingDate(d)}>
                      <Pencil size={14} /> {plan ? t('تعديل الخطة') : t('إعداد الخطة')}
                    </button>
                    {plan && (
                      <button
                        type="button"
                        className="btn sm danger-ghost"
                        aria-label={t('حذف')}
                        disabled={deletePlan.isPending}
                        onClick={async () => {
                          if (await confirm(t('حذف خطة يوم {date}؟', { date: fmtDate(d) }))) {
                            deletePlan.mutate({ id: plan.id, supervisor_id: plan.supervisor_id });
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editingDate && activeSupervisor && (
        <DayPlanModal
          planDate={editingDate}
          supervisorId={activeSupervisor.id}
          supervisorName={activeSupervisor.full_name}
          supervisorBranchName={activeBranch?.name}
          branchCoords={activeBranch}
          existing={planByDate.get(editingDate)}
          customers={customerPool.data ?? []}
          onClose={() => setEditingDate(null)}
        />
      )}
    </section>
  );
}
