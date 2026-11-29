import { useNavigate } from 'react-router-dom';
import { useCallback, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useScope } from '@/lib/data';
import { Bell, Camera, CheckCheck, Download, FileText, MapPin, Package, Pencil, Plus, Search, Store, Target, Trash2, X, BarChart3, ShieldAlert, ShieldCheck } from '@/components/Icons';
import { exportToCsv } from '@/lib/csv-export';
import { fmtDate, fmtTime, num } from '@/lib/format';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCustomerSearch, useSupervisors } from '@/lib/data';
import { useAdminProducts, useSaveSettings, type CatalogProduct } from '@/lib/screen-data';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import {
  ASSET_STATUS, useAdminCustomers, useAdminSurveys, useAssets, useAuditLogs, useBranches, useBroadcast,
  useDeactivateRecord, useToggleActiveRecord, useSaveAdminCustomer, useSaveAsset, useDeleteAsset,
  useSaveBranch, useDeleteBranch, useSaveProduct, useSaveSurvey, useUploadLogo,
  useRegions, useSaveRegion, useAdminTargets, useDeleteTarget, useDeleteAdminCustomer,
  type AdminCustomerRow, type AdminTargetRow, type AssetRow, type AuditRow, type Branch, type SurveyQuestion, type SurveyRow,
  useAdminAlerts, useMarkAdminAlertRead, type AdminAlertRow,
} from '@/lib/admin-data';
import { ErrorState, LoadMore, SkeletonList } from '@/components/States';
import EmptyState from '@/components/EmptyState';
import type { Supervisor } from '@/types/database';
import { AssetTypes, SettingsForm, TargetForm } from '@/screens/AdminPanel';
import { useInput, useRefetch } from '@/screens/shared';
import { useAdminProspects, useAdminFieldSurveys, useConvertProspect, type FieldSurveyRecord } from '@/lib/screen-survey';
import { t } from '@/i18n';
import { confirm } from '@/lib/confirm';

function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: (e: FormEvent) => void; children: React.ReactNode }) {
  const dialogRef = useDialogFocus(true, onClose);
  return <div className="adm-modal-bg" onClick={onClose}>
    <div ref={dialogRef} tabIndex={-1} className="adm-modal col" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <form className="col" onSubmit={onSubmit}>
        <div className="row between"><h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>
          <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button></div>
        {children}
      </form>
    </div>
  </div>;
}
const numOrNull = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/* ---------- Regions Modal ---------- */
function RegionModal({ onClose }: { onClose: () => void }) {
  const m = useSaveRegion();
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    m.mutate({ name, name_en: nameEn, is_active: true }, { onSuccess: onClose });
  }, [m, name, nameEn, onClose]);
  return <Modal title={t('إضافة إقليم جديد')} onClose={onClose} onSubmit={submit}>
    <label className="f">{t('اسم الإقليم بالعربي *')}<input className="input" required value={name} onChange={useInput(setName)} placeholder={t('مثال: إقليم القاهرة الكبرى')} /></label>
    <label className="f">{t('اسم الإقليم بالإنجليزي')}<input className="input" value={nameEn} onChange={useInput(setNameEn)} placeholder="Greater Cairo" /></label>
    <button className="btn" disabled={m.isPending}>{m.isPending ? t('جاري الحفظ...') : t('حفظ الإقليم')}</button>
  </Modal>;
}

/* ---------- Branches ---------- */
function BranchForm({ edit, onClose }: { edit: Branch | null; onClose: () => void }) {
  const m = useSaveBranch(); const sups = useSupervisors(); const regions = useRegions();
  const [name, setName] = useState(edit?.name ?? '');
  const [regionId, setRegionId] = useState(edit?.region_id ?? '');
  const [region, setRegion] = useState(edit?.region ?? '');
  const [manager, setManager] = useState(edit?.manager_id ?? ''); const [active, setActive] = useState(edit?.is_active ?? true);
  const [lat, setLat] = useState(edit?.latitude?.toString() ?? ''); const [lng, setLng] = useState(edit?.longitude?.toString() ?? '');

  const submit = useCallback((e: FormEvent) => { e.preventDefault();
    m.mutate({
      id: edit?.id, name, region, region_id: regionId || null,
      manager_id: manager || null, latitude: numOrNull(lat), longitude: numOrNull(lng), is_active: active
    }, { onSuccess: onClose });
  }, [m, edit, name, region, regionId, manager, lat, lng, active, onClose]);

  return <Modal title={edit ? t('تعديل الفرع') : t('فرع جديد')} onClose={onClose} onSubmit={submit}>
    <label className="f">{t('اسم الفرع *')}<input className="input" required value={name} onChange={useInput(setName)} /></label>
    <label className="f">{t('الإقليم')}<select className="input" value={regionId} onChange={(e) => {
      setRegionId(e.target.value);
      const found = regions.data?.find((r) => r.id === e.target.value);
      if (found) setRegion(found.name);
    }}>
      <option value="">{t('اختر الإقليم')}</option>
      {regions.data?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
    </select></label>
    {(!regionId || !regions.data?.length) && (
      <label className="f">{t('اسم المنطقة يدويًا')}<input className="input" value={region} onChange={useInput(setRegion)} placeholder={t('مثال: الدلتا / الصعيد')} /></label>
    )}
    <label className="f">{t('مدير الفرع')}<select className="input" value={manager} onChange={useInput(setManager)}>
      <option value="">{t('بدون')}</option>{sups.items.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>
    <div className="row"><label className="f grow">{t('خط العرض')}<input className="input" dir="ltr" inputMode="decimal" value={lat} onChange={useInput(setLat)} /></label>
      <label className="f grow">{t('خط الطول')}<input className="input" dir="ltr" inputMode="decimal" value={lng} onChange={useInput(setLng)} /></label></div>
    <label className="row" style={{ minHeight: 44 }}><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 22, height: 22 }} /> {t('فرع نشط')}</label>
    <button className="btn" disabled={m.isPending}>{m.isPending ? t('جاري الحفظ...') : t('حفظ')}</button>
  </Modal>;
}
export function AdminBranches() {
  const q = useBranches(); const sups = useSupervisors(); const regions = useRegions(); const retry = useRefetch(q.refetch);
  const deleteBranch = useDeleteBranch();
  const [edit, setEdit] = useState<Branch | null | undefined>(undefined);
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const name = (id: string | null) => sups.items.find((s) => s.id === id)?.full_name ?? '—';
  const regionMap = useMemo(() => new Map(regions.data?.map((r) => [r.id, r.name]) ?? []), [regions.data]);

  return <>
    <div className="row between">
      <div>
        <h2 style={{ margin: 0 }}>{t('الفروع والأقاليم')}</h2>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>{t('إدارة الفروع الجغرافية وربطها بالأقاليم والمشرفين.')}</p>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn ghost" onClick={() => setShowRegionModal(true)}><Plus size={16} /> {t('إقليم جديد')}</button>
        <button className="btn" onClick={() => setEdit(null)}><Plus size={18} /> {t('فرع جديد')}</button>
      </div>
    </div>
    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !q.data.length ? <EmptyState icon={<MapPin />} title={t('لا توجد فروع')} action={{ label: t('إضافة فرع'), onClick: () => setEdit(null) }} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>{t('الفرع')}</th><th>{t('الإقليم / المنطقة')}</th><th>{t('المدير')}</th><th>{t('الحالة')}</th><th /></tr></thead>
          <tbody>{q.data.map((b) => <tr key={b.id}><td className="title">{b.name}</td><td>{(b.region_id && regionMap.get(b.region_id)) || b.region || '—'}</td><td>{name(b.manager_id)}</td>
            <td><span className={`badge ${b.is_active ? 'b-green' : 'b-gray'}`}>{b.is_active ? t('نشط') : t('متوقف')}</span></td>
            <td className="row gap-1">
              <button className="btn sm ghost" onClick={() => setEdit(b)}>{t('تعديل')}</button>
              <button
                className="btn sm danger-ghost"
                style={{ padding: '4px 8px', color: '#ef4444' }}
                title={t('حذف الفرع نهائياً')}
                disabled={deleteBranch.isPending}
                onClick={() => setDeleteTarget(b)}
              ><Trash2 size={14} /></button>
            </td></tr>)}</tbody>
        </table></div>}
    {edit !== undefined && <BranchForm edit={edit} onClose={() => setEdit(undefined)} />}
    {showRegionModal && <RegionModal onClose={() => setShowRegionModal(false)} />}

    {/* Branch delete confirmation */}
    {deleteTarget && (
      <div className="adm-modal-bg" onClick={() => setDeleteTarget(null)}>
        <div className="adm-modal col" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
          <h3 style={{ margin: 0, color: '#ef4444' }}>{t('حذف الفرع نهائياً')}</h3>
          <p style={{ margin: '8px 0', lineHeight: 1.6 }}>
            {t('هل أنت متأكد من حذف فرع "{name}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء. يُمنع الحذف إذا كان الفرع يحتوي على مشرفين أو عملاء مرتبطين.', { name: deleteTarget.name })}
          </p>
          <div className="row end gap-2" style={{ marginTop: 14 }}>
            <button type="button" className="btn ghost" onClick={() => setDeleteTarget(null)}>{t('إلغاء')}</button>
            <button
              type="button"
              className="btn danger"
              disabled={deleteBranch.isPending}
              onClick={() => {
                deleteBranch.mutate(deleteTarget, { onSuccess: () => setDeleteTarget(null) });
              }}
            >
              {deleteBranch.isPending ? t('جاري الحذف...') : t('تأكيد الحذف')}
            </button>
          </div>
        </div>
      </div>
    )}
  </>;
}

/* ---------- Customers ---------- */
const CUST_TYPES = ['بقالة', 'سوبرماركت', 'هايبرماركت', 'كيوسك', 'محل جملة', 'منظفات', 'صيدليات', 'ضيافة', 'أخرى'];
function CustomerForm({ edit, sups, onClose }: { edit: AdminCustomerRow | null; sups: Supervisor[]; onClose: () => void }) {
  const m = useSaveAdminCustomer();
  const branches = useBranches();
  const [customerCode, setCustomerCode] = useState(edit?.customer_code ?? '');
  const [name, setName] = useState(edit?.name ?? ''); const [type, setType] = useState(edit?.type ?? CUST_TYPES[0]);
  const [ownerName, setOwnerName] = useState(edit?.owner_name ?? ''); const [phone, setPhone] = useState(edit?.phone ?? '');
  const [address, setAddress] = useState(edit?.address ?? ''); const [branch, setBranch] = useState(edit?.branch ?? '');
  const [lat, setLat] = useState(edit?.latitude?.toString() ?? ''); const [lng, setLng] = useState(edit?.longitude?.toString() ?? '');
  const [supId, setSupId] = useState(edit?.supervisor_id ?? ''); const [active, setActive] = useState(edit?.is_active ?? true);
  const numOrNull = (v: string) => (v.trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));

  // Cascading supervisors based on selected branch
  const filteredSups = useMemo(() => {
    if (!branch) return sups;
    const matchedBranch = branches.data?.find((b) => b.name === branch || b.id === branch);
    if (!matchedBranch) return sups;
    return sups.filter((s) => s.branch_id === matchedBranch.id);
  }, [sups, branch, branches.data]);

  const handleBranchChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    const newBranch = e.target.value;
    setBranch(newBranch);
    if (newBranch && supId) {
      const matched = branches.data?.find((b) => b.name === newBranch || b.id === newBranch);
      if (matched) {
        const currentSup = sups.find((s) => s.id === supId);
        if (currentSup && currentSup.branch_id && currentSup.branch_id !== matched.id) {
          setSupId('');
        }
      }
    }
  }, [branches.data, sups, supId]);

  const handleSupChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    const newSupId = e.target.value;
    setSupId(newSupId);
    if (newSupId && !branch) {
      const selectedSup = sups.find((s) => s.id === newSupId);
      if (selectedSup?.branch_id) {
        const b = branches.data?.find((br) => br.id === selectedSup.branch_id);
        if (b) setBranch(b.name);
      }
    }
  }, [sups, branch, branches.data]);

  const submit = useCallback((e: FormEvent) => { e.preventDefault();
    m.mutate({ id: edit?.id, customer_code: customerCode, name, type, owner_name: ownerName, phone, address,
      latitude: numOrNull(lat), longitude: numOrNull(lng), branch, supervisor_id: supId, is_active: active },
      { onSuccess: onClose });
  }, [m, edit, customerCode, name, type, ownerName, phone, address, lat, lng, branch, supId, active, onClose]);
  return <Modal title={edit ? t('تعديل العميل') : t('عميل جديد')} onClose={onClose} onSubmit={submit}>
    <div className="row">
      <label className="f grow">{t('كود العميل')}<input className="input" dir="ltr" value={customerCode} onChange={useInput(setCustomerCode)} placeholder="CUST-001" /></label>
      <label className="f grow">{t('اسم العميل *')}<input className="input" required value={name} onChange={useInput(setName)} /></label>
    </div>
    <div className="row">
      <label className="f grow">{t('النوع *')}<select className="input" required value={type} onChange={useInput(setType)}>
        {CUST_TYPES.map((tp) => <option key={tp} value={tp}>{tp}</option>)}</select></label>
      <label className="f grow">{t('المسؤول')}<input className="input" value={ownerName} onChange={useInput(setOwnerName)} /></label>
    </div>
    <div className="row">
      <label className="f grow">{t('الهاتف')}<input className="input" dir="ltr" inputMode="tel" value={phone} onChange={useInput(setPhone)} /></label>
      <label className="f grow">{t('الفرع')}
        <select className="input" value={branch} onChange={handleBranchChange}>
          <option value="">{t('بدون فرع محدد')}</option>
          {branches.data?.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
          {branch && !branches.data?.some((b) => b.name === branch) && (
            <option value={branch}>{branch}</option>
          )}
        </select>
      </label>
    </div>
    <label className="f">{t('العنوان *')}<input className="input" required value={address} onChange={useInput(setAddress)} /></label>
    <div className="row">
      <label className="f grow">{t('خط العرض')}<input className="input" dir="ltr" inputMode="decimal" value={lat} onChange={useInput(setLat)} /></label>
      <label className="f grow">{t('خط الطول')}<input className="input" dir="ltr" inputMode="decimal" value={lng} onChange={useInput(setLng)} /></label>
    </div>
    <label className="f">{t('المشرف المسؤول')}
      <select className="input" value={supId} onChange={handleSupChange}>
        <option value="">
          {filteredSups.length === 0 ? t('لا يوجد مشرفين مرتبطين بهذا الفرع') : t('بدون')}
        </option>
        {filteredSups.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
      </select>
    </label>
    <label className="row" style={{ minHeight: 44 }}><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 22, height: 22 }} /> {t('عميل نشط')}</label>
    <button className="btn" disabled={m.isPending}>{m.isPending ? t('جاري الحفظ...') : t('حفظ')}</button>
  </Modal>;
}
function sourceLabel(createdBy: string | null | undefined): { label: string; cls: string } | null {
  if (!createdBy) return null;
  if (createdBy === 'import' || createdBy === 'upload' || createdBy === 'system_import') return { label: t('رفع ملف'), cls: 'b-blue' };
  if (createdBy === 'system' || createdBy === 'admin_manual') return { label: t('النظام'), cls: 'b-gray' };
  // UUID pattern — real user
  if (/^[0-9a-f-]{36}$/i.test(createdBy)) return { label: t('مستخدم'), cls: 'b-green' };
  return null;
}

export function AdminCustomers() {
  const { supervisor } = useAuth();
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [supFilter, setSupFilter] = useState('all');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [updatedFrom, setUpdatedFrom] = useState('');
  const [updatedTo, setUpdatedTo] = useState('');
  const branches = useBranches();
  const sups = useSupervisors();

  // Cascading supervisors based on selected branch
  const filteredSups = useMemo(() => {
    if (branchFilter === 'all') return sups.items;
    const matchedBranch = branches.data?.find((b) => b.name === branchFilter || b.id === branchFilter);
    if (!matchedBranch) return sups.items;
    return sups.items.filter((s) => s.branch_id === matchedBranch.id);
  }, [sups.items, branchFilter, branches.data]);

  const handleBranchFilterChange = useCallback((e: ChangeEvent<HTMLSelectElement>) => {
    setBranchFilter(e.target.value);
    setSupFilter('all');
  }, []);

  const q = useAdminCustomers(useDebouncedValue(search, 300), supFilter, branchFilter);
  const retry = useRefetch(q.refetch);
  const toggleActive = useToggleActiveRecord('customers', 'admin-customers');
  const deactivate = useDeactivateRecord('customers', 'admin-customers');
  const deleteCustomer = useDeleteAdminCustomer();
  const [edit, setEdit] = useState<AdminCustomerRow | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<AdminCustomerRow | null>(null);
  const canDelete = ['admin', 'super_admin', 'branch_manager', 'manager'].includes(supervisor?.role ?? '');

  const dateFilteredItems = useMemo(() => {
    if (!createdFrom && !createdTo && !updatedFrom && !updatedTo) return q.items;
    return q.items.filter((c) => {
      if (createdFrom && (!c.created_at || c.created_at < createdFrom)) return false;
      if (createdTo && (!c.created_at || c.created_at > createdTo + 'T23:59:59.999')) return false;
      if (updatedFrom && (!c.updated_at || c.updated_at < updatedFrom)) return false;
      if (updatedTo && (!c.updated_at || c.updated_at > updatedTo + 'T23:59:59.999')) return false;
      return true;
    });
  }, [q.items, createdFrom, createdTo, updatedFrom, updatedTo]);

  const hasDateFilter = !!(createdFrom || createdTo || updatedFrom || updatedTo);

  const handleExportCustomers = () => {
    if (!dateFilteredItems.length) return;
    exportToCsv(
      `Customers_${new Date().toISOString().slice(0, 10)}`,
      [
        { header: t('كود العميل'), accessor: (c) => c.customer_code || '' },
        { header: t('اسم العميل'), accessor: (c) => c.name },
        { header: t('النوع'), accessor: (c) => c.type },
        { header: t('المسؤول'), accessor: (c) => c.owner_name || '' },
        { header: t('الهاتف'), accessor: (c) => c.phone || '' },
        { header: t('الفرع'), accessor: (c) => c.branch || '' },
        { header: t('العنوان'), accessor: (c) => c.address || '' },
        { header: t('خط العرض'), accessor: (c) => c.latitude ?? '' },
        { header: t('خط الطول'), accessor: (c) => c.longitude ?? '' },
        { header: t('المشرف المسؤول'), accessor: (c) => c.supervisors?.full_name || '' },
        { header: t('تاريخ الإنشاء'), accessor: (c) => c.created_at ? new Date(c.created_at).toLocaleDateString('ar-EG') : '' },
        { header: t('المصدر'), accessor: (c) => sourceLabel(c.created_by)?.label ?? '' },
        { header: t('الحالة'), accessor: (c) => (c.is_active ? t('نشط') : t('متوقف')) },
      ],
      dateFilteredItems
    );
  };

  return <>
    <div className="row between">
      <h2>{t('العملاء')}</h2>
      <div className="row gap-2">
        <button
          type="button"
          className="btn ghost"
          onClick={handleExportCustomers}
          disabled={!dateFilteredItems.length}
          title={t('تصدير بيانات العملاء إلى ملف Excel')}
        >
          <Download size={16} /> {t('تصدير Excel')}
        </button>
        <button className="btn" onClick={() => setEdit(null)}>
          <Plus size={18} /> {t('عميل جديد')}
        </button>
      </div>
    </div>
    <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
      <input className="input grow" placeholder={t('ابحث بالاسم أو الكود أو الهاتف أو العنوان...')} value={search} onChange={useInput(setSearch)} style={{ maxWidth: 320 }} />
      <select className="input" style={{ width: 180 }} value={branchFilter} onChange={handleBranchFilterChange}>
        <option value="all">{t('كل الفروع')}</option>
        {branches.data?.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
      </select>
      <select className="input" style={{ width: 180 }} value={supFilter} onChange={(e) => setSupFilter(e.target.value)}>
        <option value="all">{t('كل المشرفين')}</option>
        {filteredSups.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
      </select>
      {(branchFilter !== 'all' || supFilter !== 'all' || search) && (
        <button className="btn sm ghost" onClick={() => { setSearch(''); setBranchFilter('all'); setSupFilter('all'); }}>{t('إعادة ضبط')}</button>
      )}
    </div>

    {/* Date Filters */}
    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '10px 14px', margin: '8px 0 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 12, color: '#475569' }}>{t('فلتر بالتاريخ')}</span>
        {hasDateFilter && (
          <button className="btn ghost sm" style={{ fontSize: 11, color: '#EF4444', borderColor: '#EF4444', padding: '2px 8px' }}
            onClick={() => { setCreatedFrom(''); setCreatedTo(''); setUpdatedFrom(''); setUpdatedTo(''); }}>
            {t('مسح')}
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('تاريخ الإنشاء من')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('إلى')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('تاريخ التعديل من')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={updatedFrom} onChange={(e) => setUpdatedFrom(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('إلى')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={updatedTo} onChange={(e) => setUpdatedTo(e.target.value)} dir="ltr" />
        </div>
      </div>
      {hasDateFilter && <div style={{ marginTop: 6, fontSize: 12, color: '#475569' }}>{t('تعرض')} <strong>{dateFilteredItems.length}</strong> {t('من أصل')} <strong>{q.items.length}</strong> {t('سجل')}</div>}
    </div>

    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !dateFilteredItems.length ? <EmptyState icon={<Store />} title={hasDateFilter ? t('لا توجد سجلات في هذا النطاق الزمني') : t('لا يوجد عملاء')} action={!hasDateFilter ? { label: t('إضافة عميل'), onClick: () => setEdit(null) } : undefined} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>{t('الكود')}</th><th>{t('الاسم')}</th><th>{t('النوع')}</th><th>{t('الهاتف')}</th><th>{t('الفرع')}</th><th>{t('المشرف')}</th><th>{t('المصدر')}</th><th>{t('الحالة')}</th><th /></tr></thead>
          <tbody>{dateFilteredItems.map((c) => {
            const src = sourceLabel(c.created_by);
            return <tr key={c.id}>
              <td dir="ltr" style={{ fontWeight: 600, color: 'var(--color-primary)', fontSize: 13, whiteSpace: 'nowrap' }}>{c.customer_code || '—'}</td>
              <td>
                <div className="title">{c.name}</div>
                <div className="muted" style={{ fontSize: 12 }}>{c.address}</div>
                {c.created_at && <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 1 }}>{new Date(c.created_at).toLocaleDateString('ar-EG')}</div>}
              </td>
              <td>{c.type}</td>
              <td dir="ltr" style={{ textAlign: 'start' }}>{c.phone ?? '—'}</td>
              <td>{c.branch ?? '—'}</td>
              <td>{c.supervisors?.full_name ?? '—'}</td>
              <td>{src ? <span className={`badge ${src.cls}`} style={{ fontSize: 11 }}>{src.label}</span> : <span className="muted">—</span>}</td>
              <td><span className={`badge ${c.is_active ? 'b-green' : 'b-gray'}`}>{c.is_active ? t('نشط') : t('متوقف')}</span></td>
              <td className="row gap-1">
                <button className="btn sm ghost" onClick={() => setEdit(c)}>{t('تعديل')}</button>
                {c.is_active ? (
                  <button className="btn sm ghost danger" title={t('تعطيل')} onClick={async () => { if (await confirm(t('تعطيل العميل؟'))) toggleActive.mutate({ id: c.id, is_active: false }); }}><Trash2 size={14} /></button>
                ) : (
                  <button className="btn sm ghost success" title={t('تفعيل')} onClick={async () => { if (await confirm(t('إعادة تفعيل العميل؟'))) toggleActive.mutate({ id: c.id, is_active: true }); }}>{t('تفعيل')}</button>
                )}
                {canDelete && (
                  <button
                    className="btn sm danger"
                    style={{ padding: '4px 8px', fontSize: 11 }}
                    title={t('حذف نهائي (مدراء فقط)')}
                    onClick={() => setDeleteTarget(c)}
                  >
                    {t('حذف')}
                  </button>
                )}
              </td>
            </tr>;
          })}</tbody>
        </table></div>}
    <LoadMore q={q} />
    {edit !== undefined && <CustomerForm edit={edit} sups={sups.items} onClose={() => setEdit(undefined)} />}

    {/* Customer permanent delete confirmation */}
    {deleteTarget && (
      <div className="adm-modal-bg" onClick={() => setDeleteTarget(null)}>
        <div className="adm-modal col" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
          <h3 style={{ margin: 0, color: '#ef4444' }}>{t('حذف العميل نهائياً')}</h3>
          <p style={{ margin: '8px 0', lineHeight: 1.6 }}>
            {t('هل أنت متأكد من حذف العميل "{name}" نهائياً من النظام؟ هذا الإجراء لا يمكن التراجع عنه وسيُمنع إذا كان العميل مرتبطاً بزيارات أو طلبات سابقة.', { name: deleteTarget.name })}
          </p>
          <div className="row end gap-2" style={{ marginTop: 14 }}>
            <button type="button" className="btn ghost" onClick={() => setDeleteTarget(null)}>{t('إلغاء')}</button>
            <button
              type="button"
              className="btn danger"
              disabled={deleteCustomer.isPending}
              onClick={() => {
                deleteCustomer.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
              }}
            >
              {deleteCustomer.isPending ? t('جاري الحذف...') : t('تأكيد الحذف')}
            </button>
          </div>
        </div>
      </div>
    )}
  </>;
}

/* ---------- Targets (reuse AdminPanel form) ---------- */
export function AdminTargets() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminTargetRow | null>(null);
  const [search, setSearch] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');
  const [filterSupId, setFilterSupId] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const targetsQ = useAdminTargets(month, year);
  const delMutation = useDeleteTarget();
  const retry = useRefetch(targetsQ.refetch);
  const branches = useBranches();
  const allSups = useSupervisors();

  const filteredSups = useMemo(() => {
    if (!filterBranchId) return allSups.items;
    return allSups.items.filter((s) => s.branch_id === filterBranchId);
  }, [allSups.items, filterBranchId]);

  const filteredTargets = useMemo(() => {
    if (!targetsQ.data) return [];
    let list = targetsQ.data.filter(row => row.criteria !== 'orders');
    if (filterBranchId) list = list.filter((r) => r.branch_id === filterBranchId);
    if (filterSupId) list = list.filter((r) => r.supervisor_id === filterSupId);
    if (!search.trim()) return list;
    const term = search.toLowerCase().trim();
    return list.filter((row) => {
      const sup = row.supervisors;
      const supName = sup?.full_name?.toLowerCase() || '';
      const supCode = sup?.supervisor_code?.toLowerCase() || '';
      const branchName = row.branches?.name?.toLowerCase() || '';
      return supName.includes(term) || supCode.includes(term) || branchName.includes(term);
    });
  }, [targetsQ.data, filterBranchId, filterSupId, search]);

  const criteriaLabels: Record<string, string> = {
    visits: t('زيارات ميدانية'),
    shelf_audit: t('مراجعات الرف'),
    new_opportunity: t('استقطاب عملاء'),
  };

  return (
    <>
      <div className="row between items-center" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0 }}>{t('الأهداف الشهرية')}</h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('متابعة وتحديد المستهدفات الشهرية للمشرفين والفروع ونسبة الإنجاز الفعلية')}
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => setShowAddModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Plus size={18} /> {t('إضافة هدف جديد')}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="row items-center" style={{ gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
        <div className="row items-center gap-1">
          <span className="muted" style={{ fontSize: 13 }}>{t('الشهر')}:</span>
          <select
            className="input"
            style={{ width: 130 }}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{m} - {t('شهر {m}', { m })}</option>
            ))}
          </select>
        </div>

        <div className="row items-center gap-1">
          <span className="muted" style={{ fontSize: 13 }}>{t('السنة')}:</span>
          <input
            className="input"
            type="number"
            style={{ width: 90 }}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </div>

        {/* Drill-down: Branch → Supervisor */}
        <div className="row items-center gap-1">
          <span className="muted" style={{ fontSize: 13 }}>{t('الفرع')}:</span>
          <select
            className="input"
            style={{ width: 130 }}
            value={filterBranchId}
            onChange={(e) => { setFilterBranchId(e.target.value); setFilterSupId(''); }}
          >
            <option value="">{t('كل الفروع')}</option>
            {branches.data?.map((b) => <option key={b.id} value={b.id}>{t(b.name)}</option>)}
          </select>
        </div>

        <div className="row items-center gap-1">
          <span className="muted" style={{ fontSize: 13 }}>{t('المشرف')}:</span>
          <select
            className="input"
            style={{ width: 150 }}
            value={filterSupId}
            onChange={(e) => setFilterSupId(e.target.value)}
          >
            <option value="">{t('كل المشرفين')}</option>
            {filteredSups.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name}{s.supervisor_code ? ` (${s.supervisor_code})` : ''}
              </option>
            ))}
          </select>
        </div>

        <input
          className="input grow"
          placeholder={t('بحث باسم المشرف أو الكود أو الفرع...')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {targetsQ.isPending ? (
        <SkeletonList n={4} />
      ) : targetsQ.isError ? (
        <ErrorState error={targetsQ.error} onRetry={retry} />
      ) : filteredTargets.length === 0 ? (
        <EmptyState
          icon={<Target />}
          title={t('لا توجد أهداف محددة لهذا الشهر')}
          text={t('اضغط على "إضافة هدف جديد" أو قم باستيراد الأهداف عبر ملف التمبلت.')}
        />
      ) : (
        <div className="adm-table-wrap" style={{ marginTop: 14 }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('المشرف / النطاق')}</th>
                <th>{t('الفرع')}</th>
                <th>{t('نوع الهدف')}</th>
                <th>{t('المستهدف')}</th>
                <th>{t('الفعلي')}</th>
                <th>{t('نسبة الإنجاز')}</th>
                <th style={{ width: 80 }}>{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredTargets.map((row) => {
                const targetVal = (row.visits_target || row.audit_target || 0);
                const actualVal = row.criteria === 'shelf_audit' ? (row.actual_audits || 0) : (row.actual_visits || 0);
                const pct = targetVal > 0 ? Math.min(100, Math.round((actualVal / targetVal) * 100)) : 0;
                const isGeneral = row.scope_type === 'general';

                return (
                  <tr key={row.id}>
                    <td>
                      {isGeneral ? (
                        <span className="badge b-blue">{t('عام لجميع المشرفين')}</span>
                      ) : (
                        <div>
                          <div className="row items-center gap-1">
                            <span className="title">{row.supervisors?.full_name ?? '—'}</span>
                            {row.supervisors?.supervisor_code && (
                              <span className="badge b-blue" style={{ fontSize: 11, fontFamily: 'monospace' }}>
                                {row.supervisors.supervisor_code}
                              </span>
                            )}
                          </div>
                          {row.supervisors?.phone && (
                            <div className="muted" dir="ltr" style={{ fontSize: 12 }}>{row.supervisors.phone}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td>{row.branches?.name ? t(row.branches.name) : t('كل الفروع')}</td>
                    <td>
                      <span className="badge b-gray">
                        {criteriaLabels[row.criteria ?? 'visits'] || row.criteria || '—'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {t('{n} زيارة', { n: row.visits_target || 0 })}
                      {(row.audit_target ?? 0) > 0 && (
                        <div className="muted" style={{ fontSize: 12 }}>
                          {row.audit_target} {t('مراجعة')}
                        </div>
                      )}
                    </td>
                    <td>
                      <div>
                        {actualVal}
                        <div className="muted" style={{ fontSize: 12 }}>{row.actual_audits || 0} {t('مراجعة')}</div>
                      </div>
                    </td>
                    <td>
                      <div className="row items-center gap-1" style={{ minWidth: 100 }}>
                        <div style={{ flex: 1, height: 8, background: 'var(--border, #e2e8f0)', borderRadius: 4, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: pct >= 100 ? '#10b981' : pct >= 50 ? '#3b82f6' : '#f59e0b',
                              transition: 'width 0.3s'
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{pct}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="row items-center gap-1">
                        <button
                          type="button"
                          className="btn sm ghost"
                          style={{ padding: '4px 8px' }}
                          onClick={() => setEditTarget(row)}
                          title={t('تعديل الهدف')}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn sm danger-ghost"
                          style={{ padding: '4px 8px', color: '#ef4444' }}
                          onClick={() => setDeleteId(row.id)}
                          title={t('حذف الهدف')}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Target Delete Modal */}
      {deleteId && (
        <div className="adm-modal-bg" onClick={() => setDeleteId(null)}>
          <div className="adm-modal col" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0, color: '#ef4444' }}>{t('حذف الهدف الشهري')}</h3>
            <p style={{ margin: '8px 0', lineHeight: 1.5 }}>
              {t('هل أنت متأكد من رغبتك في حذف هذا الهدف؟')}
            </p>
            <div className="row end gap-2" style={{ marginTop: 14 }}>
              <button type="button" className="btn ghost" onClick={() => setDeleteId(null)}>
                {t('إلغاء')}
              </button>
              <button
                type="button"
                className="btn danger"
                disabled={delMutation.isPending}
                onClick={() => {
                  delMutation.mutate(deleteId, {
                    onSuccess: () => {
                      setDeleteId(null);
                      targetsQ.refetch();
                    }
                  });
                }}
              >
                {delMutation.isPending ? t('جاري الحذف...') : t('تأكيد الحذف')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Target Modal */}
      {showAddModal && (
        <div className="adm-modal-bg" onClick={() => setShowAddModal(false)}>
          <div className="adm-modal col" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="row between items-center">
              <h3 style={{ margin: 0 }}>{t('إضافة هدف شهري جديد')}</h3>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            <TargetForm onClose={() => setShowAddModal(false)} />
          </div>
        </div>
      )}

      {/* Edit Target Modal */}
      {editTarget && (
        <div className="adm-modal-bg" onClick={() => setEditTarget(null)}>
          <div className="adm-modal col" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className="row between items-center">
              <h3 style={{ margin: 0 }}>{t('تعديل الهدف الشهري')}</h3>
              <button type="button" className="icon-btn" onClick={() => setEditTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <TargetForm editRow={editTarget} onClose={() => setEditTarget(null)} />
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Products (catalog only; pricing is out of scope by design) ---------- */
function ProductForm({ edit, onClose }: { edit: CatalogProduct | null; onClose: () => void }) {
  const m = useSaveProduct();
  const [name, setName] = useState(edit?.name ?? '');
  const [category, setCategory] = useState(edit?.category ?? '');
  const [sku, setSku] = useState(edit?.sku ?? '');
  const [itemCode, setItemCode] = useState(edit?.item_code ?? edit?.sku ?? '');
  const [masterBrand, setMasterBrand] = useState(edit?.master_brand ?? '');
  const [subBrand, setSubBrand] = useState(edit?.sub_brand ?? '');
  const [unit, setUnit] = useState(edit?.unit ?? 'قطعة');
  const [unitsPerCarton, setUnitsPerCarton] = useState(edit?.units_per_carton?.toString() ?? '1');
  const [active, setActive] = useState(edit?.is_active ?? true);

  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    m.mutate({
      id: edit?.id,
      name,
      category,
      sku: itemCode || sku,
      item_code: itemCode,
      master_brand: masterBrand,
      sub_brand: subBrand,
      unit,
      units_per_carton: numOrNull(unitsPerCarton) ?? 1,
      is_active: active,
    }, { onSuccess: onClose });
  }, [m, edit, name, category, sku, itemCode, masterBrand, subBrand, unit, unitsPerCarton, active, onClose]);

  return <Modal title={edit ? t('تعديل المنتج') : t('منتج جديد')} onClose={onClose} onSubmit={submit}>
    <label className="f">{t('اسم المنتج *')}<input className="input" required value={name} onChange={useInput(setName)} /></label>
    <div className="row">
      <label className="f grow">{t('كود الصنف (Item Code / SKU)')}<input className="input" dir="ltr" value={itemCode} onChange={useInput(setItemCode)} placeholder="ITM-001" /></label>
      <label className="f grow">{t('الفئة')}<input className="input" value={category} onChange={useInput(setCategory)} placeholder={t('مثال: مشروبات / شوكولاتة')} /></label>
    </div>
    <div className="row">
      <label className="f grow">{t('Master Brand (العلامة الرئيسية)')}<input className="input" value={masterBrand} onChange={useInput(setMasterBrand)} placeholder={t('مثال: كورونا')} /></label>
      <label className="f grow">{t('Sub Brand (العلامة الفرعية)')}<input className="input" value={subBrand} onChange={useInput(setSubBrand)} placeholder={t('مثال: شوكولاتة')} /></label>
    </div>
    <div className="row">
      <label className="f grow">{t('الوحدة الأساسية')}<input className="input" value={unit} onChange={useInput(setUnit)} placeholder={t('مثال: قطعة / باكو')} /></label>
    </div>
    <div className="row">
      <label className="f grow">{t('عدد القطع في الكرتونة (التعبئة)')}<input className="input" dir="ltr" type="number" min={1} value={unitsPerCarton} onChange={useInput(setUnitsPerCarton)} placeholder="مثال: 12 أو 24" /></label>
    </div>
    <label className="row" style={{ minHeight: 44 }}><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 22, height: 22 }} /> {t('متاح في الكتالوج')}</label>
    <button className="btn" disabled={m.isPending}>{m.isPending ? t('جاري الحفظ...') : t('حفظ المنتج')}</button>
  </Modal>;
}
export function AdminProducts() {
  const nav = useNavigate();
  const [availability, setAvailability] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');
  const [prodCreatedFrom, setProdCreatedFrom] = useState('');
  const [prodCreatedTo, setProdCreatedTo] = useState('');
  const [prodUpdatedFrom, setProdUpdatedFrom] = useState('');
  const [prodUpdatedTo, setProdUpdatedTo] = useState('');
  const q = useAdminProducts(availability);
  const retry = useRefetch(q.refetch);
  const toggleActive = useToggleActiveRecord('products', 'products');
  const deactivate = useDeactivateRecord('products', 'products');
  const [edit, setEdit] = useState<CatalogProduct | null | undefined>(undefined);

  const filteredItems = useMemo(() => {
    let items = q.items;
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      items = items.filter((p) =>
        (p.name || '').toLowerCase().includes(term) ||
        (p.sku || '').toLowerCase().includes(term) ||
        (p.item_code || '').toLowerCase().includes(term) ||
        (p.master_brand || '').toLowerCase().includes(term) ||
        (p.sub_brand || '').toLowerCase().includes(term) ||
        (p.category || '').toLowerCase().includes(term) ||
        (p.unit || '').toLowerCase().includes(term) ||
        (p.units_per_carton != null && String(p.units_per_carton).includes(term))
      );
    }
    if (prodCreatedFrom) items = items.filter((p) => !!p.created_at && p.created_at >= prodCreatedFrom);
    if (prodCreatedTo)   items = items.filter((p) => !!p.created_at && p.created_at <= prodCreatedTo + 'T23:59:59.999');
    if (prodUpdatedFrom) items = items.filter((p) => !!p.updated_at && p.updated_at >= prodUpdatedFrom);
    if (prodUpdatedTo)   items = items.filter((p) => !!p.updated_at && p.updated_at <= prodUpdatedTo + 'T23:59:59.999');
    return items;
  }, [q.items, search, prodCreatedFrom, prodCreatedTo, prodUpdatedFrom, prodUpdatedTo]);

  const hasDateFilter = !!(prodCreatedFrom || prodCreatedTo || prodUpdatedFrom || prodUpdatedTo);

  return <>
    <div className="row between items-center">
      <div>
        <h2 style={{ margin: 0 }}>{t('المنتجات')}</h2>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
          {t('كتالوج الأصناف والمنتجات، الماركات، التعبئة، والأسعار الاسترشادية.')}
        </p>
      </div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn ghost" onClick={() => nav('/admin/price-list')}>{t('قوائم الأسعار')}</button>
        <button type="button" className="btn" onClick={() => setEdit(null)}><Plus size={18} /> {t('منتج جديد')}</button>
      </div>
    </div>
    <div className="row" style={{ gap: 10, alignItems: 'center', margin: '14px 0 8px', flexWrap: 'wrap' }}>
      <div className="row items-center" style={{ gap: 8, flex: '1 1 280px', maxWidth: 420, position: 'relative' }}>
        <input
          className="input block"
          style={{ paddingInlineStart: 34, minHeight: 38 }}
          placeholder={t('بحث بالاسم، كود الصنف، Master Brand، Sub Brand، أو التعبئة...')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span style={{ position: 'absolute', insetInlineStart: 10, top: 11, opacity: 0.5 }}>
          <Search size={16} />
        </span>
      </div>
      <div className="row items-center" style={{ gap: 6 }}>
        <span className="muted" style={{ fontSize: 13 }}>{t('حالة الصنف:')}</span>
        <select className="input" style={{ width: 170, minHeight: 38 }} value={availability} onChange={(e) => setAvailability(e.target.value as any)}>
          <option value="all">{t('كل الأصناف')}</option>
          <option value="active">{t('المتاحة فقط')}</option>
          <option value="inactive">{t('غير المتاحة (المتوقفة)')}</option>
        </select>
      </div>
      {(search || hasDateFilter) && (
        <button className="btn sm ghost" onClick={() => { setSearch(''); setProdCreatedFrom(''); setProdCreatedTo(''); setProdUpdatedFrom(''); setProdUpdatedTo(''); }}>
          {t('مسح الفلاتر')}
        </button>
      )}
    </div>

    {/* Date Filters */}
    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '10px 14px', marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 12, color: '#475569' }}>{t('فلتر بالتاريخ')}</span>
        {hasDateFilter && (
          <button className="btn ghost sm" style={{ fontSize: 11, color: '#EF4444', borderColor: '#EF4444', padding: '2px 8px' }}
            onClick={() => { setProdCreatedFrom(''); setProdCreatedTo(''); setProdUpdatedFrom(''); setProdUpdatedTo(''); }}>
            {t('مسح')}
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('تاريخ الإنشاء من')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={prodCreatedFrom} onChange={(e) => setProdCreatedFrom(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('إلى')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={prodCreatedTo} onChange={(e) => setProdCreatedTo(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('تاريخ التعديل من')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={prodUpdatedFrom} onChange={(e) => setProdUpdatedFrom(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 2 }}>{t('إلى')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 12, padding: '4px 6px' }} value={prodUpdatedTo} onChange={(e) => setProdUpdatedTo(e.target.value)} dir="ltr" />
        </div>
      </div>
      {hasDateFilter && <div style={{ marginTop: 6, fontSize: 12, color: '#475569' }}>{t('تعرض')} <strong>{filteredItems.length}</strong> {t('من أصل')} <strong>{q.items.length}</strong> {t('سجل')}</div>}
    </div>

    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !filteredItems.length ? <EmptyState icon={<Package />} title={search || hasDateFilter ? t('لا توجد نتائج للفلاتر المحددة') : t('لا توجد منتجات')} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr>
            <th>{t('كود الصنف')}</th>
            <th>{t('المنتج')}</th>
            <th>Master Brand</th>
            <th>Sub Brand</th>
            <th>{t('التعبئة والوحدة')}</th>
            <th>{t('المصدر')}</th>
            <th>{t('الحالة')}</th>
            <th />
          </tr></thead>
          <tbody>{filteredItems.map((p) => {
            const src = sourceLabel(p.created_by);
            return <tr key={p.id}>
              <td dir="ltr" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{p.item_code || p.sku || '—'}</td>
              <td>
                <div className="title">{p.name}</div>
                {p.created_at && <div style={{ fontSize: 10, color: '#94A3B8', marginTop: 1 }}>{new Date(p.created_at).toLocaleDateString('ar-EG')}</div>}
              </td>
              <td>{p.master_brand || '—'}</td>
              <td>{p.sub_brand || '—'}</td>
              <td>{p.units_per_carton && p.units_per_carton > 1 ? `${p.units_per_carton} ${p.unit || 'قطعة'} / كرتونة` : (p.unit || 'قطعة')}</td>
              <td>{src ? <span className={`badge ${src.cls}`} style={{ fontSize: 11 }}>{src.label}</span> : <span className="muted">—</span>}</td>
              <td><span className={`badge ${p.is_active ? 'b-green' : 'b-gray'}`}>{p.is_active ? t('متاح') : t('متوقف')}</span></td>
              <td className="row gap-1">
                <button className="btn sm ghost" onClick={() => setEdit(p)}>{t('تعديل')}</button>
                {p.is_active ? (
                  <button className="btn sm ghost danger" title={t('تعطيل')} onClick={async () => { if (await confirm(t('تعطيل المنتج؟'))) toggleActive.mutate({ id: p.id, is_active: false }); }}><Trash2 size={14} /></button>
                ) : (
                  <button className="btn sm ghost success" title={t('تفعيل')} onClick={async () => { if (await confirm(t('إعادة تفعيل المنتج؟'))) toggleActive.mutate({ id: p.id, is_active: true }); }}>{t('تفعيل')}</button>
                )}
              </td>
            </tr>;
          })}</tbody>
        </table></div>}
    <LoadMore q={q} />
    {edit !== undefined && <ProductForm edit={edit} onClose={() => setEdit(undefined)} />}
  </>;
}

/* ---------- Assets ---------- */
function AssetForm({ edit, types, onClose }: { edit: AssetRow | null; types: { id: string; name_ar: string; icon: string }[]; onClose: () => void }) {
  const m = useSaveAsset();
  const [code, setCode] = useState(edit?.asset_code ?? ''); const [type, setType] = useState(edit?.asset_type_id ?? types[0]?.id ?? '');
  const [serial, setSerial] = useState(edit?.serial_number ?? ''); const [model, setModel] = useState(edit?.model ?? '');
  const [status, setStatus] = useState(edit?.status ?? 'active');
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(edit?.customer_id ? { id: edit.customer_id, name: edit.customers?.name ?? '' } : null);
  const [term, setTerm] = useState(''); const found = useCustomerSearch(useDebouncedValue(term, 300)); const onTerm = useInput(setTerm);
  const submit = useCallback((e: FormEvent) => { e.preventDefault();
    m.mutate({ id: edit?.id, asset_code: code, asset_type_id: type, customer_id: customer?.id ?? '', serial_number: serial, model, status }, { onSuccess: onClose });
  }, [m, edit, code, type, customer, serial, model, status, onClose]);
  return <Modal title={edit ? t('تعديل الأصل') : t('أصل جديد')} onClose={onClose} onSubmit={submit}>
    <label className="f">{t('كود الأصل * (يُطبع كـ QR)')}<input className="input" dir="ltr" required value={code} onChange={useInput(setCode)} data-testid="input-asset-code" /></label>
    <label className="f">{t('النوع *')}<select className="input" required value={type} onChange={useInput(setType)}>
      {types.map((tp) => <option key={tp.id} value={tp.id}>{tp.icon} {tp.name_ar}</option>)}</select></label>
    {edit && !types.find((tp) => tp.id === type) && (
      <div className="alert warn" style={{ fontSize: 12 }}>{t('نوع الأصل الأصلي غير متاح — اختر نوعاً آخر.')}</div>
    )}
    <label className="f">{t('الحالة')}<select className="input" value={status} onChange={useInput(setStatus)}>
      {Object.entries(ASSET_STATUS).map(([k, [l]]) => <option key={k} value={k}>{t(l)}</option>)}</select></label>
    <div className="row"><label className="f grow">{t('الرقم التسلسلي')}<input className="input" dir="ltr" value={serial} onChange={useInput(setSerial)} /></label>
      <label className="f grow">{t('الموديل')}<input className="input" dir="ltr" value={model} onChange={useInput(setModel)} /></label></div>
    <div className="f"><span>{t('العميل المركّب عنده')}</span>
      {customer ? <div className="row"><span className="alert ok grow">{customer.name}</span><button type="button" className="btn sm ghost" onClick={() => setCustomer(null)}>{t('إزالة')}</button></div>
        : <><input className="input" placeholder={t('ابحث عن عميل...')} value={term} onChange={onTerm} />
          {term && found.data?.slice(0, 5).map((c) => <button key={c.id} type="button" className="chip" style={{ textAlign: 'start' }} onClick={() => { setCustomer(c); setTerm(''); }}>{c.name}</button>)}</>}
    </div>
    <button className="btn" disabled={m.isPending || !types.length}>{m.isPending ? t('جاري الحفظ...') : t('حفظ')}</button>
  </Modal>;
}
export function AdminAssets() {
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const q = useAssets(useDebouncedValue(search, 300), dateFrom || undefined, dateTo || undefined);
  const retry = useRefetch(q.refetch);
  const [edit, setEdit] = useState<AssetRow | null | undefined>(undefined);
  const deleteAsset = useDeleteAsset();
  const toggleActive = useToggleActiveRecord('assets', 'assets');

  const handleExportAssets = () => {
    if (!q.items.length) return;
    exportToCsv(
      `Assets_${new Date().toISOString().slice(0, 10)}`,
      [
        { header: t('كود الأصل'), accessor: (a) => a.asset_code },
        { header: t('نوع الأصل'), accessor: (a) => a.asset_types?.name_ar || '' },
        { header: t('العميل المركّب عنده'), accessor: (a) => a.customers?.name || '' },
        { header: t('الرقم التسلسلي'), accessor: (a) => a.serial_number || '' },
        { header: t('الموديل'), accessor: (a) => a.model || '' },
        { header: t('الحالة'), accessor: (a) => t(ASSET_STATUS[a.status]?.[0] || a.status) },
      ],
      q.items
    );
  };

  return <>
    <h2>{t('إدارة الأصول')}</h2>
    <div className="adm-grid">
      <section className="col"><div className="title">{t('أنواع الأصول')}</div><AssetTypes /></section>
      <section className="col">
        <div className="row between">
          <div className="title">{t('الأصول')}</div>
          <div className="row gap-2">
            <button
              type="button"
              className="btn sm ghost"
              onClick={handleExportAssets}
              disabled={!q.items.length}
              title={t('تصدير الأصول إلى Excel')}
            >
              <Download size={14} /> {t('تصدير Excel')}
            </button>
            <button className="btn sm" onClick={() => setEdit(null)} data-testid="button-new-asset">
              <Plus size={18} /> {t('أصل جديد')}
            </button>
          </div>
        </div>
        <div className="col" style={{ gap: 8 }}>
          <input className="input" placeholder={t('ابحث بالكود أو الرقم التسلسلي...')} value={search} onChange={useInput(setSearch)} />
          <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="muted" style={{ fontSize: 12 }}>{t('تاريخ التركيب/التسجيل:')}</span>
            <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} style={{ width: 135 }} />
            <span className="muted" style={{ fontSize: 12 }}>{t('إلى:')}</span>
            <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} style={{ width: 135 }} />
            {(dateFrom || dateTo) && (
              <button className="btn sm ghost" onClick={() => { setDateFrom(''); setDateTo(''); }}>{t('إلغاء التصفية')}</button>
            )}
          </div>
        </div>
        {q.isPending ? <SkeletonList n={3} /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
          : !q.items.length ? <EmptyState icon={<Package />} title={t('لا توجد أصول')} />
          : q.items.map((a) => { const [label, cls] = ASSET_STATUS[a.status] ?? [a.status, 'b-gray'];
              return <div key={a.id} className="card row between">
                <div className="grow"><div className="title" dir="ltr" style={{ textAlign: 'start' }}>{a.asset_types?.icon} {a.asset_code}</div>
                  <div className="muted">{a.asset_types?.name_ar}{a.customers ? ` · ${a.customers.name}` : ''}{a.serial_number ? ` · ${a.serial_number}` : ''}</div></div>
                <span className={`badge ${cls}`}>{t(label)}</span>
                <div className="row gap-1">
                  <button className="btn sm ghost" onClick={() => setEdit(a)}>{t('تعديل')}</button>
                  {a.is_active !== false ? (
                    <button className="btn sm ghost danger" title={t('تعطيل')} onClick={async () => { if (await confirm('تعطيل الأصل؟')) toggleActive.mutate({ id: a.id, is_active: false }); }}><Trash2 size={14} /></button>
                  ) : (
                    <button className="btn sm ghost success" title={t('تفعيل')} onClick={async () => { if (await confirm('إعادة تفعيل الأصل؟')) toggleActive.mutate({ id: a.id, is_active: true }); }}>{t('تفعيل')}</button>
                  )}
                  <button
                    className="btn sm ghost danger"
                    title={t('حذف')}
                    disabled={deleteAsset.isPending}
                    onClick={async () => {
                      if (await confirm('هل أنت متأكد من حذف هذا الأصل؟')) {
                        deleteAsset.mutate(a.id);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>; })}
        <LoadMore q={q} />
      </section>
    </div>
    {edit !== undefined && <AssetFormLoader edit={edit} onClose={() => setEdit(undefined)} />}
  </>;
}
/** Loads active asset types for the form (kept separate so the list renders without waiting on them). */
function AssetFormLoader({ edit, onClose }: { edit: AssetRow | null; onClose: () => void }) {
  const q = useAssetTypeOptions();
  if (q.isPending) return <Modal title={t('جاري التحميل...')} onClose={onClose} onSubmit={(e) => { e.preventDefault(); }}><SkeletonList n={3} /></Modal>;
  if (!q.data?.length) return <Modal title={t('لا توجد أنواع أصول')} onClose={onClose} onSubmit={(e) => { e.preventDefault(); onClose(); }}>
    <div className="alert warn">{t('أضف نوع أصل واحدًا على الأقل من قسم "أنواع الأصول" أولاً.')}</div><button className="btn">{t('حسنًا')}</button></Modal>;
  return <AssetForm edit={edit} types={q.data} onClose={onClose} />;
}
function useAssetTypeOptions() {
  const sc = useScope();
  return useQuery({
    queryKey: [...sc.base, 'asset-types', 'options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('asset_types').select('id,name_ar,icon').eq('company_id', sc.companyId).eq('is_active', true).order('name_ar');
      if (error) throw new Error(t('تعذر تحميل أنواع الأصول.'));
      return data as { id: string; name_ar: string; icon: string }[];
    },
  });
}

/* ---------- Admin Operations Alerts & Notifications Hub ---------- */
export function AdminNotifications() {
  const [activeTab, setActiveTab] = useState<'alerts' | 'broadcast'>('alerts');
  const [filterType, setFilterType] = useState<string>('all');
  const alertsQ = useAdminAlerts(filterType);
  const markAlert = useMarkAdminAlertRead();
  const navigate = useNavigate();

  // Broadcast state
  const sups = useSupervisors();
  const m = useBroadcast();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [all, setAll] = useState(true);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const active = useMemo(() => {
    return (sups.items ?? []).filter((s) => Boolean(s && s.id && s.is_active));
  }, [sups.items]);
  const togglePick = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const submit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const ids = all ? active.map((s) => s.id) : [...picked].filter((id) => active.some((s) => s.id === id));
      if (!ids.length) return;
      m.mutate(
        { supervisorIds: ids, title, body },
        {
          onSuccess: () => {
            setTitle('');
            setBody('');
            setPicked(new Set());
          },
        }
      );
    },
    [m, all, active, picked, title, body]
  );

  const alerts = alertsQ.data ?? [];
  const oorCount = alerts.filter((a) => a.type === 'oor_visit').length;
  const oosCount = alerts.filter((a) => a.type === 'oos_critical').length;
  const targetCount = alerts.filter((a) => a.type === 'target_update' || a.type === 'beat_plan_update').length;
  const unreadCount = alerts.filter((a) => !a.is_read).length;

  return (
    <>
      <div className="row between items-center" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={22} color="#2563EB" /> {t('مركز التنبيهات وإشعارات العمليات')}
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('متابعة خروج السياج الجغرافي، نواقص الرف، وإرسال التنبيهات الفورية')}
          </p>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className={`btn sm ${activeTab === 'alerts' ? '' : 'ghost'}`}
            onClick={() => setActiveTab('alerts')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <ShieldAlert size={16} />
            <span>{t('تنبيهات الميدان')}</span>
            {unreadCount > 0 && (
              <span className="badge b-red" style={{ fontSize: 11, padding: '2px 6px' }}>
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`btn sm ${activeTab === 'broadcast' ? '' : 'ghost'}`}
            onClick={() => setActiveTab('broadcast')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={16} />
            <span>{t('إرسال إشعار جديد')}</span>
          </button>
        </div>
      </div>

      {activeTab === 'alerts' && (
        <>
          {/* Quick Metrics Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
            <div className="card col" style={{ padding: 12, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10 }}>
              <span className="muted" style={{ fontSize: 12 }}>{t('إجمالي التنبيهات')}</span>
              <strong style={{ fontSize: 22, color: '#0F172A', marginTop: 2 }}>{alerts.length}</strong>
            </div>
            <div className="card col" style={{ padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10 }}>
              <span style={{ fontSize: 12, color: '#991B1B', fontWeight: 600 }}>{t('نواقص الرف (OOS) 🚨')}</span>
              <strong style={{ fontSize: 22, color: '#DC2626', marginTop: 2 }}>{oosCount}</strong>
            </div>
            <div className="card col" style={{ padding: 12, background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10 }}>
              <span style={{ fontSize: 12, color: '#92400E', fontWeight: 600 }}>{t('خارج النطاق الجغرافي ⚠️')}</span>
              <strong style={{ fontSize: 22, color: '#D97706', marginTop: 2 }}>{oorCount}</strong>
            </div>
            <div className="card col" style={{ padding: 12, background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 10 }}>
              <span style={{ fontSize: 12, color: '#1E40AF', fontWeight: 600 }}>{t('الخطط والأهداف 🎯')}</span>
              <strong style={{ fontSize: 22, color: '#2563EB', marginTop: 2 }}>{targetCount}</strong>
            </div>
          </div>

          {/* Filter Bar & Mark All */}
          <div className="row between items-center" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: t('الكل') },
                { key: 'oos_critical', label: t('نواقص المخزون 🚨') },
                { key: 'oor_visit', label: t('خارج النطاق ⚠️') },
                { key: 'target_update', label: t('الأهداف والخطط 🎯') },
                { key: 'admin_message', label: t('رسائل الإدارة 📢') },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`chip ${filterType === f.key ? 'on' : ''}`}
                  onClick={() => setFilterType(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="btn sm ghost"
                onClick={() => markAlert.mutate('all')}
                disabled={markAlert.isPending}
                style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <CheckCheck size={15} /> {t('تحديد الكل كمقروء')}
              </button>
            )}
          </div>

          {/* Alerts Feed */}
          {alertsQ.isLoading ? (
            <SkeletonList />
          ) : alerts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              <ShieldCheck size={44} color="#10B981" style={{ marginBottom: 10 }} />
              <h3 style={{ margin: '0 0 6px', color: '#1E293B' }}>{t('الميدان هادئ ومستقر')}</h3>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {t('لا توجد تنبيهات عمليات طارئة أو خروج عن النطاق الجغرافي حالياً.')}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alerts.map((alert) => {
                const isOor = alert.type === 'oor_visit';
                const isOos = alert.type === 'oos_critical';
                const isTarget = alert.type === 'target_update' || alert.type === 'beat_plan_update';
                const borderColor = isOos ? '#EF4444' : isOor ? '#F59E0B' : isTarget ? '#3B82F6' : '#94A3B8';
                const bgColor = isOos ? '#FEF2F2' : isOor ? '#FFFBEB' : '#FFFFFF';

                return (
                  <div
                    key={alert.id}
                    className="card"
                    style={{
                      borderInlineStart: `3px solid ${borderColor}`,
                      background: bgColor,
                      padding: '14px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: '1 1 300px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span dir="auto" style={{ fontWeight: 700, fontSize: 15, color: '#0F172A' }}>
                          {t(alert.title_ar)}
                        </span>
                        {!alert.is_read && (
                          <span className="badge b-blue" style={{ fontSize: 10, padding: '1px 6px' }}>
                            {t('جديد')}
                          </span>
                        )}
                        <span className="muted" style={{ fontSize: 11.5, marginInlineStart: 'auto' }}>
                          {fmtDate(alert.created_at)} {fmtTime(alert.created_at)}
                        </span>
                      </div>

                      <p dir="auto" style={{ margin: '4px 0 8px', fontSize: 13.5, color: '#334155', lineHeight: 1.5 }}>
                        {t(alert.body_ar)}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#64748B' }}>
                        <span>
                          {t('المشرف')}: <strong style={{ color: '#0F172A' }}>{alert.supervisors?.full_name || t('المشرف الميداني')}</strong>
                        </span>
                        {alert.supervisors?.supervisor_code && (
                          <span className="chip sm">{alert.supervisors.supervisor_code}</span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isOor && (
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => navigate('/admin/live-map')}
                          style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <MapPin size={14} /> {t('الخريطة الحية')}
                        </button>
                      )}
                      {isOos && (
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => navigate('/admin/shelf-share')}
                          style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#DC2626' }}
                        >
                          <BarChart3 size={14} /> {t('فحص الرف')}
                        </button>
                      )}
                      {isTarget && (
                        <button
                          type="button"
                          className="btn sm ghost"
                          onClick={() => navigate('/admin/targets')}
                          style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Target size={14} /> {t('الأهداف')}
                        </button>
                      )}
                      {!alert.is_read && (
                        <button
                          type="button"
                          className="icon-btn"
                          title={t('تحديد كمقروء')}
                          onClick={() => markAlert.mutate(alert.id)}
                          disabled={markAlert.isPending}
                        >
                          <CheckCheck size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'broadcast' && (
        <form className="card col" style={{ maxWidth: 640 }} onSubmit={submit}>
          <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{t('إرسال إشعار فوري وتنبيه للمشرفين')}</h3>
          <label className="f">
            {t('العنوان *')}
            <input
              className="input"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('عنوان الإشعار أو التنبيه...')}
            />
          </label>
          <label className="f">
            {t('النص *')}
            <textarea
              className="input"
              required
              rows={4}
              maxLength={1000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t('اكتب نص الرسالة التي ستصل للمشرفين...')}
            />
          </label>
          <div className="row" style={{ gap: 14 }}>
            <label className="row" style={{ alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="radio" checked={all} onChange={() => setAll(true)} />
              <span>{t('كل المشرفين النشطين ({n})', { n: active.length })}</span>
            </label>
            <label className="row" style={{ alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="radio" checked={!all} onChange={() => setAll(false)} />
              <span>{t('مشرفون محددون')}</span>
            </label>
          </div>
          {!all && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {active.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  className={`chip ${picked.has(s.id) ? 'on' : ''}`}
                  aria-pressed={picked.has(s.id)}
                  onClick={() => togglePick(s.id)}
                >
                  {s.full_name} {s.supervisor_code ? `(${s.supervisor_code})` : ''}
                </button>
              ))}
            </div>
          )}
          <LoadMore q={sups} />
          <button
            type="submit"
            className="btn"
            disabled={m.isPending || (!all && picked.size === 0) || !title.trim() || !body.trim()}
            data-testid="button-broadcast"
            style={{ marginTop: 8 }}
          >
            <Bell size={18} /> {m.isPending ? t('جاري الإرسال...') : t('إرسال الإشعار والـ Push')}
          </button>
        </form>
      )}
    </>
  );
}

/* ---------- Audit Logs ---------- */
const TABLE_OPTIONS = ['', 'visits', 'supervisors', 'customers', 'products', 'assets', 'branches', 'targets', 'beat_plans', 'shelf_audit', 'notifications'];
const TABLE_LABELS: Record<string, string> = {
  '': 'الكل', visits: 'الزيارات', supervisors: 'المشرفون', customers: 'العملاء', products: 'المنتجات',
  assets: 'الأصول', branches: 'الفروع', targets: 'الأهداف', beat_plans: 'خطة الزيارات',
  shelf_audit: 'مراجعة الرف', notifications: 'الإشعارات',
};
const ACTION_BADGE: Record<string, string> = { INSERT: 'b-green', UPDATE: 'b-blue', DELETE: 'b-red' };
const ACTION_LABEL: Record<string, string> = { INSERT: 'إضافة', UPDATE: 'تعديل', DELETE: 'حذف' };
function AuditDetail({ row }: { row: AuditRow }) {
  const [open, setOpen] = useState(false);
  const data = row.action === 'DELETE' ? row.old_data : row.new_data;
  if (!data) return null;
  return <>
    <button className="btn sm ghost" onClick={() => setOpen(true)}>{t('التفاصيل')}</button>
    {open && <div className="adm-modal-bg" onClick={() => setOpen(false)}>
      <div className="adm-modal col" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <span className="title" style={{ fontSize: 15 }}>{t(TABLE_LABELS[row.table_name] ?? row.table_name)} · {t(ACTION_LABEL[row.action] ?? row.action)}</span>
          <button className="icon-btn" onClick={() => setOpen(false)}><X /></button>
        </div>
        <pre style={{ fontSize: 12, direction: 'ltr', background: 'var(--color-bg)', borderRadius: 8, padding: 10, overflowX: 'auto', maxHeight: 340 }}>
          {JSON.stringify(data, null, 2)}
        </pre>
      </div>
    </div>}
  </>;
}
export function AdminAuditLogs() {
  const [tableFilter, setTableFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [auditDateFrom, setAuditDateFrom] = useState('');
  const [auditDateTo, setAuditDateTo] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const q = useAuditLogs(tableFilter, auditDateFrom || undefined, auditDateTo || undefined);
  const sups = useSupervisors();
  // Build user_id → name lookup from loaded supervisors
  const userIdToName = useMemo(() => {
    const m = new Map<string, string>();
    sups.items.forEach((s) => { if (s.user_id) m.set(s.user_id, s.full_name); });
    return m;
  }, [sups.items]);
  const retry = useRefetch(q.refetch);

  const filteredItems = useMemo(() => {
    if (!actionFilter && !auditSearch) return q.items;
    return q.items.filter((r) => {
      if (actionFilter && r.action !== actionFilter) return false;
      if (auditSearch) {
        const term = auditSearch.toLowerCase();
        const inPerformed = String(r.performed_by ?? '').toLowerCase().includes(term);
        const inTable = String(r.table_name ?? '').toLowerCase().includes(term);
        const inNewData = r.new_data ? JSON.stringify(r.new_data).toLowerCase().includes(term) : false;
        if (!inPerformed && !inTable && !inNewData) return false;
      }
      return true;
    });
  }, [q.items, actionFilter, auditSearch]);

  const hasFilter = !!(tableFilter || actionFilter || auditDateFrom || auditDateTo || auditSearch);

  return <>
    <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
      <h2>{t('سجل المراجعة')}</h2>
      {q.data && <span className="badge b-blue">{hasFilter ? `${filteredItems.length} / ${q.items.length}` : q.items.length}</span>}
    </div>

    {/* Filter Bar */}
    <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 13, color: '#475569' }}>{t('فلترة السجلات')}</span>
        {hasFilter && (
          <button className="btn ghost sm" style={{ fontSize: 12, color: '#EF4444', borderColor: '#EF4444', padding: '2px 10px' }}
            onClick={() => { setTableFilter(''); setActionFilter(''); setAuditDateFrom(''); setAuditDateTo(''); setAuditSearch(''); }}>
            {t('مسح الفلاتر')}
          </button>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('الجدول')}</label>
          <select className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={tableFilter} onChange={(e) => setTableFilter(e.target.value)}>
            {TABLE_OPTIONS.map((k) => <option key={k} value={k}>{t(TABLE_LABELS[k] ?? k)}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('نوع الإجراء')}</label>
          <select className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
            <option value="">{t('الكل')}</option>
            <option value="INSERT">{t('إضافة')}</option>
            <option value="UPDATE">{t('تعديل')}</option>
            <option value="DELETE">{t('حذف')}</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('بحث (بيانات/منفذ)')}</label>
          <input className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} placeholder={t('بحث...')} value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('التاريخ من')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={auditDateFrom} onChange={(e) => setAuditDateFrom(e.target.value)} dir="ltr" />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('إلى')}</label>
          <input type="date" className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={auditDateTo} onChange={(e) => setAuditDateTo(e.target.value)} dir="ltr" />
        </div>
      </div>
    </div>

    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !filteredItems.length ? <EmptyState icon={<Bell />} title={t('لا توجد سجلات')} text={hasFilter ? t('لا توجد سجلات تطابق الفلاتر المحددة') : t('لم يتم تسجيل أي تعديلات بعد')} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr>
            <th>{t('التاريخ')}</th>
            <th>{t('الجدول')}</th>
            <th>{t('الإجراء')}</th>
            <th>{t('منفذ بواسطة')}</th>
            <th />
          </tr></thead>
          <tbody>{filteredItems.map((r) => <tr key={r.id}>
            <td style={{ fontSize: 12, whiteSpace: 'nowrap' }} dir="ltr">{new Date(r.created_at).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' })}</td>
            <td style={{ fontSize: 13 }}>{t(TABLE_LABELS[r.table_name] ?? r.table_name)}</td>
            <td><span className={`badge ${ACTION_BADGE[r.action] ?? 'b-gray'}`}>{t(ACTION_LABEL[r.action] ?? r.action)}</span></td>
            <td style={{ fontSize: 12 }}>
              {r.performed_by
                ? (() => {
                    const name = userIdToName.get(String(r.performed_by));
                    return name
                      ? <span style={{ fontWeight: 600 }}>{name}</span>
                      : <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#475569', background: '#F1F5F9', padding: '2px 6px', borderRadius: 4 }} title={String(r.performed_by)}>{String(r.performed_by).slice(0, 8)}…</span>;
                  })()
                : <span className="muted">{t('النظام')}</span>}
            </td>
            <td><AuditDetail row={r} /></td>
          </tr>)}</tbody>
        </table></div>}
    <LoadMore q={q} />
  </>;
}

const SURVEY_CUSTOMER_TYPES = ['بقالة', 'سوبر ماركت', 'هايبر ماركت', 'منظفات', 'صيدليات', 'كافيه', 'جملة', 'أخرى'];

function SurveyForm({ edit, onClose }: { edit: SurveyRow | null; onClose: () => void }) {
  const m = useSaveSurvey();
  const [title, setTitle] = useState(edit?.title ?? '');
  const initialTypes = useMemo(() => {
    const raw = edit?.target_customer_type?.trim();
    if (!raw || raw === 'الكل') return [];
    return raw.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
  }, [edit]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>(initialTypes);
  const [isAllTypes, setIsAllTypes] = useState<boolean>(!edit?.target_customer_type || edit.target_customer_type === 'الكل');
  const [mandatory, setMandatory] = useState(edit?.is_mandatory ?? false);
  const [active, setActive] = useState(edit?.is_active ?? true);
  const [validFrom, setValidFrom] = useState(edit?.valid_from?.slice(0, 10) ?? '');
  const [validTo, setValidTo] = useState(edit?.valid_to?.slice(0, 10) ?? '');
  const [questions, setQuestions] = useState<SurveyQuestion[]>(edit?.questions ?? []);
  const addQ = useCallback(() => setQuestions((q) => [...q, { text: '', type: 'text' }]), []);
  const removeQ = useCallback((i: number) => setQuestions((q) => q.filter((_, idx) => idx !== i)), []);
  const updateQ = useCallback((i: number, field: keyof SurveyQuestion, val: string) =>
    setQuestions((q) => q.map((item, idx) => idx === i ? { ...item, [field]: val } : item)), []);
  const submit = useCallback((e: FormEvent) => { e.preventDefault();
    const finalTargetType = isAllTypes || selectedTypes.length === 0 ? '' : selectedTypes.join(', ');
    m.mutate({ id: edit?.id, title, questions, target_customer_type: finalTargetType,
      is_mandatory: mandatory, is_active: active, valid_from: validFrom, valid_to: validTo }, { onSuccess: onClose });
  }, [m, edit, title, questions, isAllTypes, selectedTypes, mandatory, active, validFrom, validTo, onClose]);
  return <Modal title={edit ? t('تعديل الاستبيان') : t('استبيان جديد')} onClose={onClose} onSubmit={submit}>
    <label className="f">{t('عنوان الاستبيان *')}<input className="input" required value={title} onChange={useInput(setTitle)} /></label>
    <div className="col" style={{ gap: 8, marginTop: 4 }}>
      <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{t('نوع العميل المستهدف')}</span>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 8, background: '#F8FAFC', padding: 12, borderRadius: 10, border: '1px solid #E2E8F0' }}>
        <label className="row" style={{ gap: 8, cursor: 'pointer', fontWeight: isAllTypes ? 700 : 500 }}>
          <input
            type="checkbox"
            checked={isAllTypes}
            onChange={(e) => {
              setIsAllTypes(e.target.checked);
              if (e.target.checked) setSelectedTypes([]);
            }}
            style={{ width: 18, height: 18 }}
          />
          <span>{t('الكل (بدون تقييد)')}</span>
        </label>
        {SURVEY_CUSTOMER_TYPES.map((type) => {
          const checked = !isAllTypes && selectedTypes.includes(type);
          return (
            <label key={type} className="row" style={{ gap: 8, cursor: 'pointer', fontWeight: checked ? 700 : 500 }}>
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  if (e.target.checked) {
                    setIsAllTypes(false);
                    setSelectedTypes((prev) => [...prev, type]);
                  } else {
                    const next = selectedTypes.filter((t) => t !== type);
                    setSelectedTypes(next);
                    if (next.length === 0) setIsAllTypes(true);
                  }
                }}
                style={{ width: 18, height: 18 }}
              />
              <span>{t(type)}</span>
            </label>
          );
        })}
      </div>
    </div>
    <div className="row">
      <label className="f grow">{t('من تاريخ')}<input className="input" type="date" value={validFrom} onChange={useInput(setValidFrom)} /></label>
      <label className="f grow">{t('إلى تاريخ')}<input className="input" type="date" value={validTo} onChange={useInput(setValidTo)} /></label>
    </div>
    <div className="row" style={{ gap: 24 }}>
      <label className="row"><input type="checkbox" checked={mandatory} onChange={(e) => setMandatory(e.target.checked)} style={{ width: 20, height: 20 }} /> {t('إلزامي')}</label>
      <label className="row"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 20, height: 20 }} /> {t('نشط')}</label>
    </div>
    <div className="title" style={{ marginTop: 8 }}>{t('الأسئلة')}</div>
    {questions.map((q, i) => <div key={i} className="card col" style={{ gap: 6, padding: '10px 12px' }}>
      <div className="row between">
        <span className="muted" style={{ fontSize: 12 }}>{t('سؤال')} {i + 1}</span>
        <button type="button" className="icon-btn" onClick={() => removeQ(i)}><X size={16} /></button>
      </div>
      <input className="input" placeholder={t('نص السؤال *')} value={q.text}
        onChange={(e) => updateQ(i, 'text', e.target.value)} required />
      <select className="input" value={q.type} onChange={(e) => updateQ(i, 'type', e.target.value)}>
        <option value="text">{t('نص حر')}</option>
        <option value="rating">{t('تقييم (1-5)')}</option>
        <option value="choice">{t('اختيار من متعدد')}</option>
        <option value="checklist">{t('فحص تواجد أصناف ✓ (Checklist مثل زينة)')}</option>
      </select>
      {q.type === 'choice' && (
        <div className="col" style={{ gap: 6, marginTop: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            {t('خيارات الإجابة (اكتب كل خيار في سطر أو مفصولة بفاصلة):')}
          </span>
          <textarea
            className="input"
            rows={3}
            placeholder={t('مثال:\nممتاز\nجيد جداً\nمتوسط\nضعيف')}
            value={(q.options || []).join('\n')}
            onChange={(e) => {
              const opts = e.target.value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
              updateQ(i, 'options', opts as any);
            }}
          />
          {(q.options?.length ?? 0) > 0 && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
              {q.options!.map((opt, idx) => (
                <span key={idx} className="chip" style={{ fontSize: 11 }}>
                  {opt}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {q.type === 'checklist' && (
        <div className="col" style={{ gap: 6, marginTop: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            {t('قائمة الأصناف المطلوب فحص تواجدها (اكتب كل صنف في سطر أو مفصولة بفاصلة):')}
          </span>
          <textarea
            className="input"
            rows={3}
            placeholder={t('مثال:\nمناديل كلاسيك 550 منديل\nمناديل مطبخ سوبر\nمناديل تواليت مضغوط\n...')}
            value={(q.checklist_items || []).join('\n')}
            onChange={(e) => {
              const items = e.target.value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
              updateQ(i, 'checklist_items', items as any);
            }}
          />
          {(q.checklist_items?.length ?? 0) > 0 && (
            <div className="row" style={{ flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
              {q.checklist_items!.map((it, idx) => (
                <span key={idx} className="chip" style={{ fontSize: 11, background: '#E0F2FE', color: '#0369A1' }}>
                  ✓ {it}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>)}
    <button type="button" className="btn ghost" onClick={addQ}><Plus size={16} /> {t('إضافة سؤال')}</button>
    <button className="btn" disabled={m.isPending || !questions.length}>
      {m.isPending ? t('جاري الحفظ...') : t('حفظ')}</button>
  </Modal>;
}
export function AdminSurveys() {
  const q = useAdminSurveys(); const retry = useRefetch(q.refetch);
  const [edit, setEdit] = useState<SurveyRow | null | undefined>(undefined);
  return <>
    <div className="row between"><h2>{t('الاستبيانات')}</h2>
      <button className="btn" onClick={() => setEdit(null)}><Plus size={18} /> {t('استبيان جديد')}</button></div>
    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !q.data?.length ? <EmptyState icon={<FileText />} title={t('لا توجد استبيانات')} action={{ label: t('إنشاء استبيان'), onClick: () => setEdit(null) }} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>{t('العنوان')}</th><th>{t('الأسئلة')}</th><th>{t('الفترة')}</th><th>{t('الحالة')}</th><th /></tr></thead>
          <tbody>{q.data.map((s) => <tr key={s.id}>
            <td><div className="title">{s.title}</div>{s.is_mandatory && <span className="badge b-red" style={{ fontSize: 11 }}>{t('إلزامي')}</span>}</td>
            <td>{s.questions.length}</td>
            <td style={{ fontSize: 12, direction: 'ltr', textAlign: 'start' }}>
              {s.valid_from ? `${s.valid_from.slice(0, 10)} → ${s.valid_to?.slice(0, 10) ?? '∞'}` : '—'}</td>
            <td><span className={`badge ${s.is_active ? 'b-green' : 'b-gray'}`}>{s.is_active ? t('نشط') : t('متوقف')}</span></td>
            <td><button className="btn sm ghost" onClick={() => setEdit(s)}>{t('تعديل')}</button></td>
          </tr>)}</tbody>
        </table></div>}
    {edit !== undefined && <SurveyForm edit={edit} onClose={() => setEdit(undefined)} />}
  </>;
}

/* ---------- Company settings + logo ---------- */
export function AdminSettings() {
  const s = useAppSettings(); const up = useUploadLogo(); const save = useSaveSettings();
  const onLogo = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const url = await up.mutateAsync(file).catch(() => null);
    if (url) save.mutate({ app_name: s.app_name, primary_color: s.primary_color, geofence_radius_m: s.geofence_radius_m,
      target_brand_name: s.target_brand_name, competitor_brands: s.competitor_brands, logo_url: url });
  }, [up, save, s]);
  return <>
    <h2>{t('إعدادات الشركة')}</h2>
    <div className="adm-grid">
      <SettingsForm />
      <div className="card col" style={{ minWidth: 260 }}>
        <div className="title">{t('شعار الشركة')}</div>
        <div style={{
          width: '100%',
          minHeight: 130,
          background: '#F8FAFC',
          border: '1.5px dashed #CBD5E1',
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 14,
          boxSizing: 'border-box',
        }}>
          {s.logo_url ? (
            <img src={s.logo_url} alt={t('شعار الشركة')} style={{ maxWidth: '100%', maxHeight: 110, objectFit: 'contain' }} />
          ) : (
            <div className="muted">{t('لا يوجد شعار.')}</div>
          )}
        </div>
        <label className="btn ghost" style={{ marginTop: 8 }}>
          {up.isPending || save.isPending ? t('جاري الرفع...') : t('رفع شعار جديد')}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={onLogo} data-testid="input-logo" />
        </label>
        <div className="muted" style={{ fontSize: 13 }}>{t('PNG أو JPG أو WEBP أو SVG · حتى 1 ميجابايت')}</div>
      </div>
    </div>
  </>;
}

/* ---------- Prospects (from field survey) ---------- */
export function AdminProspects() {
  const q = useAdminProspects();
  const convert = useConvertProspect();
  const retry = useRefetch(q.refetch);
  return <>
    <div className="row between">
      <h2>{t('العملاء المحتملون')}</h2>
      {q.data && <span className="badge b-blue">{q.data.length}</span>}
    </div>
    <p className="muted" style={{ marginTop: 0 }}>{t('عملاء اكتُشفوا عبر المسح الميداني بالذكاء الاصطناعي. راجعهم وحوّلهم لعملاء نشطين.')}</p>
    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !q.data?.length ? <EmptyState icon={<Store />} title={t('لا يوجد عملاء محتملون')} text={t('استخدم المسح الميداني في التطبيق لاكتشاف عملاء جدد.')} />
      : <div className="adm-table-wrap"><table className="adm-table">
          <thead><tr><th>{t('الاسم')}</th><th>{t('النوع')}</th><th>{t('الموقع')}</th><th>{t('التاريخ')}</th><th /></tr></thead>
          <tbody>{q.data.map((c) => (
            <tr key={c.id}>
              <td className="title">{c.name}</td>
              <td>{c.customer_type ?? '—'}</td>
              <td className="muted" style={{ fontSize: 12 }} dir="ltr">
                {c.latitude && c.longitude ? `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}` : '—'}
              </td>
              <td className="muted" style={{ fontSize: 12 }}>{new Date(c.created_at).toLocaleDateString('ar-EG')}</td>
              <td className="row gap-1">
                <button
                  className="btn sm success"
                  disabled={convert.isPending}
                  onClick={() => convert.mutate({ id: c.id, action: 'activate' })}
                >{t('تفعيل')}</button>
                <button
                  className="btn sm ghost danger"
                  disabled={convert.isPending}
                  onClick={async () => { if (await confirm(t('رفض العميل المحتمل؟'))) convert.mutate({ id: c.id, action: 'reject' }); }}
                >{t('رفض')}</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>}
  </>;
}

/* ---------- Field Survey History ---------- */
const FS_STATUS: Record<string, { label: string; cls: string }> = {
  pending:    { label: 'في الانتظار',   cls: 'b-gray'  },
  in_progress:{ label: 'قيد المعالجة', cls: 'b-blue'  },
  processing: { label: 'قيد المعالجة', cls: 'b-blue'  },
  completed:  { label: 'مكتمل',        cls: 'b-green' },
  rejected:   { label: 'فشل',          cls: 'b-red'   },
  failed:     { label: 'فشل',          cls: 'b-red'   },
};
export function AdminFieldSurveys() {
  const q = useAdminFieldSurveys();
  const retry = useRefetch(q.refetch);

  const [fsCode,       setFsCode]       = useState('');
  const [fsName,       setFsName]       = useState('');
  const [fsBranch,     setFsBranch]     = useState('');
  const [fsRegion,     setFsRegion]     = useState('');
  const [fsDateFrom,   setFsDateFrom]   = useState('');
  const [fsDateTo,     setFsDateTo]     = useState('');
  const [fsStatus,     setFsStatus]     = useState('');

  const hasFilter = !!(fsCode || fsName || fsBranch || fsRegion || fsDateFrom || fsDateTo || fsStatus);

  const clearFilters = useCallback(() => {
    setFsCode(''); setFsName(''); setFsBranch(''); setFsRegion('');
    setFsDateFrom(''); setFsDateTo(''); setFsStatus('');
  }, []);

  const filtered = useMemo(() => {
    if (!q.data) return [];
    return q.data.filter((r) => {
      if (fsCode   && !String(r.supervisors?.supervisor_code ?? '').toLowerCase().includes(fsCode.toLowerCase())) return false;
      if (fsName   && !String(r.supervisors?.full_name ?? '').toLowerCase().includes(fsName.toLowerCase())) return false;
      if (fsBranch && !String(r.supervisors?.branch?.name ?? '').toLowerCase().includes(fsBranch.toLowerCase())) return false;
      if (fsRegion && !String(r.supervisors?.branch?.region ?? '').toLowerCase().includes(fsRegion.toLowerCase())) return false;
      if (fsStatus && r.status !== fsStatus) return false;
      const day = r.created_at.slice(0, 10);
      if (fsDateFrom && day < fsDateFrom) return false;
      if (fsDateTo   && day > fsDateTo)   return false;
      return true;
    });
  }, [q.data, fsCode, fsName, fsBranch, fsRegion, fsDateFrom, fsDateTo, fsStatus]);

  const handleExport = useCallback(() => {
    if (!filtered.length) return;
    exportToCsv<FieldSurveyRecord>('سجل-المسح-الميداني', [
      { header: 'المشرف',         accessor: (r) => r.supervisors?.full_name ?? '' },
      { header: 'كود المشرف',     accessor: (r) => r.supervisors?.supervisor_code ?? '' },
      { header: 'الفرع',          accessor: (r) => r.supervisors?.branch?.name ?? '' },
      { header: 'المنطقة',        accessor: (r) => r.supervisors?.branch?.region ?? '' },
      { header: 'الحالة',         key: 'status' },
      { header: 'محلات مكتشفة',  key: 'stores_found' },
      { header: 'التاريخ',        accessor: (r) => new Date(r.created_at).toLocaleDateString('ar-EG') },
      { header: 'خط العرض',      key: 'latitude' },
      { header: 'خط الطول',      key: 'longitude' },
    ], filtered);
  }, [filtered]);

  return <>
    <div className="row between">
      <h2>{t('سجل المسح الميداني')}</h2>
      <div className="row" style={{ gap: 8 }}>
        {q.data && (
          <span className="badge b-blue">
            {hasFilter ? `${filtered.length} / ${q.data.length}` : q.data.length}
          </span>
        )}
        {!!filtered.length && <button className="btn sm ghost" onClick={handleExport}><Download size={15} /> {t('تصدير CSV')}</button>}
      </div>
    </div>
    <p className="muted" style={{ marginTop: 0 }}>{t('سجلات المسح الميداني بالذكاء الاصطناعي — اكتشاف المحلات عبر الكاميرا.')}</p>

    {/* Filter Bar */}
    {q.data && q.data.length > 0 && (
      <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 16px', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: '#475569' }}>{t('فلترة السجلات')}</span>
          {hasFilter && (
            <button className="btn ghost sm" style={{ fontSize: 12, color: '#EF4444', borderColor: '#EF4444', padding: '2px 10px' }} onClick={clearFilters}>
              {t('مسح الفلاتر')}
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('كود المشرف')}</label>
            <input className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} placeholder="SUP-001..." value={fsCode} onChange={(e) => setFsCode(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('اسم المشرف')}</label>
            <input className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} placeholder={t('بحث...')} value={fsName} onChange={(e) => setFsName(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('الفرع')}</label>
            <input className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} placeholder={t('بحث...')} value={fsBranch} onChange={(e) => setFsBranch(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>Region</label>
            <input className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} placeholder={t('بحث...')} value={fsRegion} onChange={(e) => setFsRegion(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('الحالة')}</label>
            <select className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={fsStatus} onChange={(e) => setFsStatus(e.target.value)}>
              <option value="">{t('الكل')}</option>
              <option value="completed">{t('مكتمل')}</option>
              <option value="pending">{t('في الانتظار')}</option>
              <option value="in_progress">{t('قيد المعالجة')}</option>
              <option value="failed">{t('فشل')}</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('التاريخ من')}</label>
            <input type="date" className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={fsDateFrom} onChange={(e) => setFsDateFrom(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 3 }}>{t('إلى')}</label>
            <input type="date" className="input" style={{ width: '100%', fontSize: 13, padding: '5px 8px' }} value={fsDateTo} onChange={(e) => setFsDateTo(e.target.value)} dir="ltr" />
          </div>
        </div>
      </div>
    )}

    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : !q.data?.length
        ? <EmptyState icon={<Camera />} title={t('لا توجد سجلات مسح')} text={t('استخدم المسح الميداني في التطبيق لاكتشاف عملاء جدد.')} />
        : filtered.length === 0
          ? <div className="muted" style={{ padding: 24, textAlign: 'center' }}>{t('لا توجد سجلات تطابق الفلاتر المحددة.')}</div>
          : <div className="adm-table-wrap"><table className="adm-table">
            <thead><tr>
              <th>{t('المشرف')}</th>
              <th>{t('الفرع')}</th>
              <th>{t('الحالة')}</th>
              <th>{t('المحلات')}</th>
              <th>{t('التاريخ')}</th>
              <th>{t('الموقع')}</th>
            </tr></thead>
            <tbody>{filtered.map((r) => {
              const st = FS_STATUS[r.status] ?? { label: r.status, cls: 'b-gray' };
              return <tr key={r.id}>
                <td className="title">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {r.supervisors?.supervisor_code && (
                      <span className="badge b-blue" style={{ fontFamily: 'monospace', fontSize: 10.5, padding: '1px 5px' }}>
                        {r.supervisors.supervisor_code}
                      </span>
                    )}
                    {r.supervisors?.full_name ?? '—'}
                  </div>
                </td>
                <td className="muted" style={{ fontSize: 13 }}>
                  {r.supervisors?.branch?.name
                    ? <><span>{r.supervisors.branch.name}</span>{r.supervisors.branch.region && <span style={{ fontSize: 11, display: 'block', color: '#94A3B8' }}>{r.supervisors.branch.region}</span>}</>
                    : '—'}
                </td>
                <td><span className={`badge ${st.cls}`}>{t(st.label)}</span></td>
                <td>{r.status === 'completed' ? <strong style={{ color: 'var(--color-success)' }}>{r.stores_found}</strong> : '—'}</td>
                <td className="muted" style={{ fontSize: 12 }}>{new Date(r.created_at).toLocaleDateString('ar-EG')}</td>
                <td style={{ fontSize: 12 }}>
                  {r.latitude && r.longitude
                    ? <a href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 3 }} dir="ltr">
                        📍 {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}
                      </a>
                    : <span className="muted">—</span>}
                </td>
              </tr>;
            })}</tbody>
          </table></div>}
  </>;
}

/* ---------- Orders (Opportunity / Sales Leads) ---------- */
