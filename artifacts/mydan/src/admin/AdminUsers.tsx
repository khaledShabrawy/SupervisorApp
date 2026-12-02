import { memo, useCallback, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Key, Plus, RefreshCw, ShieldCheck, X, Pencil, Trash2, UserCheck, UserX } from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useSupervisors, useUpdateSupervisor } from '@/lib/data';
import {
  useBranches, useEditSupervisorProfile, useInviteSupervisor, isValidEmail, useDeleteSupervisor,
  useResendInvite, useSavePermissions, useSetUserPassword,
  useSupervisorPermissions, type InviteRole
} from '@/lib/admin-data';
import { SCREENS, isScreenAllowed, type ScreenKey } from '@/lib/permissions';
import { ErrorState, LoadMore, SkeletonList } from '@/components/States';
import EmptyState from '@/components/EmptyState';
import { ROLE } from '@/screens/AdminPanel';
import { useInput, useRefetch } from '@/screens/shared';
import type { Supervisor } from '@/types/database';
import { useResetDeviceBinding } from '@/lib/device-binding';
import { t } from '@/i18n';
import { canAdmin } from '@/lib/policy';
import { confirm } from '@/lib/confirm';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useCompanySubscription, useRedeemLicenseCode } from '@/lib/subscription';
import { notify } from '@/lib/toast';

type SortKey = 'full_name' | 'role' | 'is_active';
const INVITE_ROLES: InviteRole[] = ['supervisor', 'senior_supervisor', 'branch_manager', 'admin'];
const defaults = () => Object.fromEntries(SCREENS.map((s) => [s.key, s.byDefault])) as Record<ScreenKey, boolean>;

function Toggles({ values, onChange }: { values: Record<ScreenKey, boolean>; onChange: (k: ScreenKey, v: boolean) => void }) {
  return <div>{SCREENS.map((s) => <label key={s.key} className="adm-toggle">
    <span>{t(s.label)}</span>
    <input type="checkbox" checked={values[s.key]} onChange={(e) => onChange(s.key, e.target.checked)} data-testid={`perm-${s.key}`} />
  </label>)}</div>;
}

function UserModal({ title, onClose, onSubmit, children }: {
  title: string; onClose: () => void; onSubmit: (event: FormEvent) => void; children: ReactNode;
}) {
  const dialog = useDialogFocus(true, onClose);
  return <div className="adm-modal-bg" onClick={onClose}>
    <div ref={dialog} tabIndex={-1} className="adm-modal col" role="dialog" aria-modal="true" aria-label={title}
      onClick={(event) => event.stopPropagation()}>
      <form className="col" onSubmit={onSubmit}>{children}</form>
    </div>
  </div>;
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const m = useInviteSupervisor(); const branches = useBranches();
  const [email, setEmail] = useState(''); const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState<InviteRole>('supervisor'); const [branch, setBranch] = useState('');
  const [perms, setPerms] = useState(defaults);
  const onEmail = useInput(setEmail); const onName = useInput(setName); const onPhone = useInput(setPhone); const onBranch = useInput(setBranch);
  const onCode = useInput(setCode);
  const toggle = useCallback((k: ScreenKey, v: boolean) => setPerms((p) => ({ ...p, [k]: v })), []);
  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    m.mutate({ email, full_name: name, phone, role, branch_id: branch, supervisor_code: code.trim() || undefined, permissions: perms }, { onSuccess: onClose });
  }, [m, email, name, phone, role, branch, code, perms, onClose]);
  return <UserModal title={t('دعوة مستخدم جديد')} onClose={onClose} onSubmit={submit}>
      <div className="row between"><h2 style={{ margin: 0, fontSize: 18 }}>{t('دعوة مستخدم جديد')}</h2>
        <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button></div>
      <label className="f">{t('البريد الإلكتروني *')}
        <input className="input" type="email" dir="ltr" required placeholder="user@company.com" value={email} onChange={onEmail} data-testid="input-invite-email" />
        {email.trim().length > 0 && !isValidEmail(email) && (
          <span style={{ fontSize: 11, color: '#EF4444', marginTop: 2 }}>{t('صيغة البريد المطلوبة: user@company.com')}</span>
        )}
      </label>
      <label className="f">{t('الاسم بالكامل *')}<input className="input" required value={name} onChange={onName} /></label>
      <div className="row">
        <label className="f grow">{t('كود المشرف')}<input className="input" dir="ltr" placeholder="SUP-001" value={code} onChange={onCode} /></label>
        <label className="f grow">{t('الهاتف')}<input className="input" dir="ltr" inputMode="tel" value={phone} onChange={onPhone} /></label>
      </div>
      <div className="row">
        <label className="f grow">{t('الدور')}<select className="input" value={role} onChange={(e) => setRole(e.target.value as InviteRole)}>
          {INVITE_ROLES.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select></label>
        <label className="f grow">{t('الفرع')}<select className="input" value={branch} onChange={onBranch}>
          <option value="">{t('بدون فرع')}</option>{branches.data?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      </div>
      <div className="title" style={{ marginTop: 8 }}>{t('صلاحيات الشاشات')}</div>
      <Toggles values={perms} onChange={toggle} />
      <div className="muted" style={{ fontSize: 13 }}>{t('سيصل للمستخدم بريد دعوة لتعيين كلمة المرور.')}</div>
      <button className="btn" disabled={m.isPending} data-testid="button-send-invite">{m.isPending ? t('جاري الإرسال...') : t('إرسال الدعوة')}</button>
  </UserModal>;
}

function SetPasswordModal({ s, onClose }: { s: Supervisor; onClose: () => void }) {
  const m = useSetUserPassword();
  const [pw, setPw] = useState('');
  const [force, setForce] = useState(true);
  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return;
    m.mutate({ supervisorId: s.id, newPassword: pw, forceChange: force }, { onSuccess: onClose });
  }, [m, s.id, pw, force, onClose]);
  return <UserModal title={t('تعيين كلمة المرور')} onClose={onClose} onSubmit={submit}>
      <div className="row between">
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('تعيين كلمة المرور: {name}', { name: s.full_name })}</h2>
        <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button>
      </div>
      <label className="f">{t('كلمة المرور الجديدة *')}
        <input className="input" type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder={t('8 أحرف على الأقل')} />
      </label>
      <label className="row" style={{ minHeight: 40, gap: 8, cursor: 'pointer' }}>
        <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} style={{ width: 20, height: 20 }} />
        <span style={{ fontSize: 13 }}>{t('إجبار المستخدم على تغيير كلمة المرور عند أول تسجيل دخول')}</span>
      </label>
      <button className="btn" disabled={pw.length < 8 || m.isPending}>
        {m.isPending ? t('جاري الحفظ...') : t('حفظ كلمة المرور')}
      </button>
  </UserModal>;
}

function EditSupervisorModal({ s, onClose }: { s: Supervisor; onClose: () => void }) {
  const m = useEditSupervisorProfile(); const branches = useBranches();
  const [name, setName] = useState(s.full_name); const [phone, setPhone] = useState(s.phone ?? '');
  const [code, setCode] = useState(s.supervisor_code ?? '');
  const [role, setRole] = useState<InviteRole>((['supervisor', 'senior_supervisor', 'branch_manager', 'admin'].includes(s.role) ? s.role : 'supervisor') as InviteRole);
  const [branch, setBranch] = useState(s.branch_id ?? '');
  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    m.mutate({ id: s.id, full_name: name, phone, role, branch_id: branch, supervisor_code: code }, { onSuccess: onClose });
  }, [m, s.id, name, phone, role, branch, code, onClose]);
  return <UserModal title={t('تعديل بيانات المستخدم')} onClose={onClose} onSubmit={submit}>
      <div className="row between"><h2 style={{ margin: 0, fontSize: 18 }}>{t('تعديل بيانات المستخدم')}</h2>
        <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button></div>
      <label className="f">{t('الاسم بالكامل *')}<input className="input" required value={name} onChange={useInput(setName)} /></label>
      <div className="row">
        <label className="f grow">{t('كود المشرف')}<input className="input" dir="ltr" placeholder="SUP-001" value={code} onChange={useInput(setCode)} /></label>
        <label className="f grow">{t('الهاتف')}<input className="input" dir="ltr" inputMode="tel" value={phone} onChange={useInput(setPhone)} /></label>
      </div>
      <div className="row">
        <label className="f grow">{t('الدور')}<select className="input" value={role} onChange={(e) => setRole(e.target.value as InviteRole)}>
          {INVITE_ROLES.map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}</select></label>
        <label className="f grow">{t('الفرع')}<select className="input" value={branch} onChange={useInput(setBranch)}>
          <option value="">{t('بدون فرع')}</option>{branches.data?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      </div>
      <button className="btn" disabled={m.isPending}>{m.isPending ? t('جاري الحفظ...') : t('حفظ')}</button>
  </UserModal>;
}

function PermissionsDrawer({ s, onClose }: { s: Supervisor; onClose: () => void }) {
  const q = useSupervisorPermissions(s.id); const m = useSavePermissions(); const retry = useRefetch(q.refetch);
  const [overrides, setOverrides] = useState<Partial<Record<ScreenKey, boolean>>>({});
  const initialValues = useMemo(() => {
    if (!q.data) return null;
    return Object.fromEntries(SCREENS.map((x) => [x.key, isScreenAllowed(q.data, x.key)])) as Record<ScreenKey, boolean>;
  }, [q.data]);
  const values = useMemo(() => (initialValues ? { ...initialValues, ...overrides } : null), [initialValues, overrides]);
  const toggle = useCallback((k: ScreenKey, v: boolean) => setOverrides((p) => ({ ...p, [k]: v })), []);
  const save = useCallback(() => { if (values) m.mutate({ supervisorId: s.id, values }, { onSuccess: onClose }); }, [m, s.id, values, onClose]);
  const dialog = useDialogFocus(true, onClose);
  return <>
    <div className="adm-modal-bg" onClick={onClose} />
    <div ref={dialog} tabIndex={-1} className="adm-drawer col" role="dialog" aria-modal="true" aria-label={t('صلاحيات {name}', { name: s.full_name })}>
      <div className="row between"><h2 style={{ margin: 0, fontSize: 18 }}>{t('صلاحيات {name}', { name: s.full_name })}</h2>
        <button className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button></div>
      {q.isPending || !values ? q.isError ? <ErrorState error={q.error} onRetry={retry} /> : <SkeletonList n={3} />
        : <><Toggles values={values} onChange={toggle} />
          <button className="btn" disabled={m.isPending} onClick={save} data-testid="button-save-permissions">{m.isPending ? t('جاري الحفظ...') : t('حفظ الصلاحيات')}</button></>}
    </div>
  </>;
}

const Row = memo(function Row({
  s, self, branch, canManageOps, canManageCredentials, onPatch, onPerms, onEdit, onSetPw, onResend, resending,
  onResetDevice, resettingDevice, onDelete, deleting
}: {
  s: Supervisor; self: boolean; branch: string; canManageOps: boolean; canManageCredentials: boolean;
  onPatch: (s: Supervisor, p: { is_active?: boolean; role?: 'admin' | 'supervisor' }) => void;
  onPerms: (s: Supervisor) => void; onEdit: (s: Supervisor) => void;
  onSetPw: (s: Supervisor) => void; onResend: (s: Supervisor) => void; resending: boolean;
  onResetDevice: (s: Supervisor) => void; resettingDevice: boolean;
  onDelete: (s: Supervisor) => void; deleting: boolean;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const closeDelete = useCallback(() => setConfirmDelete(false), []);
  const deleteDialog = useDialogFocus(confirmDelete, closeDelete);
  const locked = self || s.role === 'super_admin';
  const canModify = canManageOps && !locked;
  const toggle = useCallback(async () => {
    if (!canModify) return;
    if (!s.is_active || await confirm(`تعطيل حساب ${s.full_name}؟`)) onPatch(s, { is_active: !s.is_active });
  }, [canModify, s, onPatch]);

  return <tr data-testid={`row-supervisor-${s.id}`}>
    <td>
      <span className="title">{s.full_name}{self && t(' (أنت)')}</span>
      <div className="muted" dir="ltr" style={{ textAlign: 'start', fontSize: 12 }}>{s.phone ?? '—'}</div>
    </td>
    <td dir="ltr" style={{ textAlign: 'center' }}>
      {s.supervisor_code
        ? <span className="badge b-blue" style={{ fontSize: 11, fontFamily: 'monospace' }}>{s.supervisor_code}</span>
        : <span className="muted">—</span>}
    </td>
    <td>{branch}</td>
    <td><span className="badge b-gray"><ShieldCheck size={14} /> {ROLE[s.role] ?? s.role}</span></td>
    <td>
      {s.device_id ? (
        <div className="row gap-1 items-center" style={{ flexWrap: 'wrap' }}>
          <span className="badge b-blue" title={s.device_id} style={{ fontSize: 11 }}>
            📱 {t('مقترن')}
          </span>
          {canModify && (
            <button
              type="button"
              className="btn sm ghost danger"
              style={{ fontSize: 11, padding: '2px 6px' }}
              onClick={() => onResetDevice(s)}
              disabled={resettingDevice}
              title={t('إلغاء اقتران هذا الجهاز ليتمكن المشرف من ربط هاتف جديد')}
            >
              {t('إلغاء الربط')}
            </button>
          )}
        </div>
      ) : (
        <span className="muted" style={{ fontSize: 12 }}>{t('غير مقترن')}</span>
      )}
    </td>
    <td><span className={`badge ${s.is_active ? 'b-green' : 'b-red'}`}>{s.is_active ? t('نشط') : t('معطل')}</span></td>
    <td>
      <div className="row items-center" style={{ gap: 6, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}>
        {canManageCredentials && s.role !== 'super_admin' && <>
        <button
          type="button"
          className="btn sm ghost"
          style={{ padding: '6px 8px' }}
          onClick={() => onSetPw(s)}
          title={t('تعيين كلمة المرور')}
          aria-label={t('تعيين كلمة المرور')}
        >
          <Key size={14} />
        </button>
        <button
          type="button"
          className="btn sm ghost"
          style={{ padding: '6px 8px' }}
          onClick={() => onResend(s)}
          disabled={resending}
          title={t('إعادة إرسال رابط التفعيل والدعوة')}
          aria-label={t('إعادة إرسال رابط التفعيل والدعوة')}
        >
          <RefreshCw size={14} />
        </button>
        </>}
        {canModify && (
          <button
            type="button"
            className="btn sm ghost"
            style={{ padding: '6px 8px' }}
            onClick={() => onEdit(s)}
            title={t('تعديل')}
            aria-label={t('تعديل')}
          >
            <Pencil size={14} />
          </button>
        )}
        {canModify && (
          <button
            type="button"
            className={`btn sm ${s.is_active ? 'danger-ghost' : 'success'}`}
            style={{ padding: '6px 8px' }}
            onClick={toggle}
            title={s.is_active ? t('تعطيل الحساب') : t('تفعيل الحساب')}
            aria-label={s.is_active ? t('تعطيل الحساب') : t('تفعيل الحساب')}
          >
            {s.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
        )}
        {canModify && (
          <button
            type="button"
            className="btn sm danger-ghost"
            style={{ padding: '6px 8px', color: '#ef4444', borderColor: '#fca5a5' }}
            onClick={() => setConfirmDelete(true)}
            title={t('حذف المستخدم نهائياً')}
            aria-label={t('حذف المستخدم نهائياً')}
          >
            <Trash2 size={14} />
          </button>
        )}
        {canManageOps && !['admin', 'super_admin'].includes(s.role) && (
          <button
            type="button"
            className="btn sm ghost"
            style={{ padding: '6px 8px' }}
            onClick={() => onPerms(s)}
            data-testid={`button-perms-${s.id}`}
            title={t('الصلاحيات')}
            aria-label={t('الصلاحيات')}
          >
            <ShieldCheck size={14} />
          </button>
        )}
      </div>

      {confirmDelete && (
        <div className="adm-modal-bg" onClick={closeDelete}>
          <div ref={deleteDialog} tabIndex={-1} className="adm-modal col" role="alertdialog" aria-modal="true"
            aria-label={t('تأكيد حذف المستخدم')} style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0, color: '#ef4444' }}>{t('تأكيد حذف المستخدم')}</h3>
            <p style={{ margin: '8px 0', lineHeight: 1.5 }}>
              {t('هل أنت متأكد من حذف حساب "{name}" نهائياً من النظام؟ هذا الإجراء لا يمكن التراجع عنه.', { name: s.full_name })}
            </p>
            <div className="row end gap-2" style={{ marginTop: 14 }}>
              <button type="button" className="btn ghost" onClick={closeDelete}>
                {t('إلغاء')}
              </button>
              <button
                type="button"
                className="btn danger"
                disabled={deleting}
                onClick={() => {
                  onDelete(s);
                  setConfirmDelete(false);
                }}
              >
                {deleting ? t('جاري الحذف...') : t('تأكيد الحذف')}
              </button>
            </div>
          </div>
        </div>
      )}
    </td>
  </tr>;
});

function RedeemLicenseModal({ onClose }: { onClose: () => void }) {
  const redeem = useRedeemLicenseCode();
  const [code, setCode] = useState('');
  const submit = useCallback((e: FormEvent) => {
    e.preventDefault();
    redeem.mutate(code, {
      onSuccess: () => {
        notify(t('تم تفعيل الترخيص بنجاح.'), 'success');
        onClose();
      },
      onError: (err) => notify(err instanceof Error ? err.message : String(err), 'error'),
    });
  }, [redeem, code, onClose]);
  return (
    <UserModal title={t('تفعيل كود ترخيص')} onClose={onClose} onSubmit={submit}>
      <div className="row between">
        <h2 style={{ margin: 0, fontSize: 18 }}>{t('تفعيل كود ترخيص')}</h2>
        <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}><X /></button>
      </div>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>
        {t('أدخل كود الترخيص المرسل بعد الشراء لتحديث عدد المقاعد وتمديد الاشتراك.')}
      </p>
      <label className="f">{t('كود الترخيص')} *
        <input className="input" dir="ltr" required placeholder="MYD-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
      </label>
      <button className="btn" disabled={redeem.isPending}>
        {redeem.isPending ? t('جاري التفعيل...') : t('تفعيل الكود')}
      </button>
    </UserModal>
  );
}

export default function AdminUsers() {
  const { supervisor } = useAuth();
  const subscription = useCompanySubscription();
  const canManageOps = canAdmin(supervisor);
  const canManageCredentials = ['admin', 'super_admin'].includes(supervisor?.role ?? '');
  const q = useSupervisors();
  const branches = useBranches();
  const m = useUpdateSupervisor();
  const resend = useResendInvite();
  const del = useDeleteSupervisor();
  const retry = useRefetch(q.refetch);
  const onDelete = useCallback((target: Supervisor) => del.mutate(target), [del]);

  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'full_name', asc: true });
  const isBranchLocked = (supervisor?.role === 'branch_manager' || supervisor?.role === 'manager') && Boolean(supervisor.branch_id);
  const [branchFilter, setBranchFilter] = useState<string>(() => {
    if (isBranchLocked) return supervisor.branch_id!;
    try { return localStorage.getItem('mydan_active_branch_id') || 'all'; } catch { return 'all'; }
  });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [invite, setInvite] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [perms, setPerms] = useState<Supervisor | null>(null);
  const [editing, setEditing] = useState<Supervisor | null>(null);
  const [pwTarget, setPwTarget] = useState<Supervisor | null>(null);

  const mutate = m.mutate;
  const onPatch = useCallback((target: Supervisor, patch: { is_active?: boolean; role?: 'admin' | 'supervisor' }) => mutate({ target, patch }), [mutate]);
  const branchName = useMemo(() => new Map(branches.data?.map((b) => [b.id, b.name]) ?? []), [branches.data]);

  const onResend = useCallback(async (target: Supervisor) => {
    if (await confirm(`إعادة إرسال رابط الدعوة إلى بريد ${target.full_name}؟`)) {
      resend.mutate(target.id);
    }
  }, [resend]);

  // Scoping: branch_managers only see their branch
  const effectiveBranchFilter = isBranchLocked ? supervisor.branch_id! : branchFilter;

  const rows = useMemo(() => {
    let list = [...q.items];
    if (effectiveBranchFilter !== 'all') {
      list = list.filter((s) => s.branch_id === effectiveBranchFilter);
    }
    if (statusFilter === 'active') {
      list = list.filter((s) => s.is_active);
    } else if (statusFilter === 'inactive') {
      list = list.filter((s) => !s.is_active);
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter((s) =>
        s.full_name.toLowerCase().includes(term) ||
        (s.phone && s.phone.includes(term)) ||
        (s.supervisor_code && s.supervisor_code.toLowerCase().includes(term))
      );
    }
    return list.sort((a, b) => {
      const x = String(a[sort.key]), y = String(b[sort.key]);
      return (sort.asc ? 1 : -1) * x.localeCompare(y, 'ar');
    });
  }, [q.items, sort, effectiveBranchFilter, statusFilter, search]);

  const th = (key: SortKey, label: string) => (
    <th aria-sort={sort.key === key ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }))}>
        {label}{sort.key === key ? (sort.asc ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );

  const closeInvite = useCallback(() => setInvite(false), []);
  const closePerms = useCallback(() => setPerms(null), []);
  const closeEdit = useCallback(() => setEditing(null), []);
  const closePw = useCallback(() => setPwTarget(null), []);

  const resetDevice = useResetDeviceBinding();
  const onResetDevice = useCallback(async (target: Supervisor) => {
    if (await confirm(`إلغاء ارتباط جهاز المشرف ${target.full_name}؟ سيتمكن من ربط جهاز جديد عند تسجيل الدخول القادم.`)) {
      resetDevice.mutate(target.id);
    }
  }, [resetDevice]);

  const activeSeats = useMemo(
    () => q.items.filter((u) => u.is_active && u.role !== 'super_admin').length,
    [q.items],
  );
  const seatLimit = subscription.company?.max_supervisors ?? null;
  const seatLimitReached = seatLimit !== null && activeSeats >= seatLimit;

  if (!canManageOps) {
    return (
      <EmptyState
        icon={<ShieldCheck />}
        title={t('غير مصرح لك بعرض هذه الشاشة')}
        text={t('إدارة حسابات المستخدمين والصلاحيات مقتصرة على مدراء النظام والفروع.')}
      />
    );
  }

  return <>
    <div className="row between" style={{ flexWrap: 'wrap', gap: 12 }}>
      <div>
        <h2 style={{ margin: 0 }}>{t('المستخدمين')}</h2>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
          {t('إدارة حسابات المشرفين والمدراء، الفروع، الصلاحيات، وتعيين كلمات المرور.')}
        </p>
      </div>
      <div className="row gap-2 items-center" style={{ flexWrap: 'wrap' }}>
        {seatLimit !== null && (
          <span
            className={`badge ${seatLimitReached ? 'badge-danger' : 'badge-info'}`}
            style={{ fontVariantNumeric: 'tabular-nums', padding: '6px 12px', fontSize: 13 }}
          >
            {t('المقاعد النشطة:')} {activeSeats} / {seatLimit}
          </span>
        )}
        {canManageCredentials && supervisor?.role !== 'super_admin' && (
          <button type="button" className="btn ghost" onClick={() => setRedeemOpen(true)}>
            <Key size={16} /> {t('تفعيل كود ترخيص')}
          </button>
        )}
        {canManageCredentials && (
          <button
            className="btn"
            onClick={() => {
              if (seatLimitReached) {
                notify(t('تم الوصول للحد الأقصى للمقاعد النشطة في باقتك الحالية.'), 'error');
                return;
              }
              setInvite(true);
            }}
            data-testid="button-invite"
          >
            <Plus size={18} /> {t('دعوة مستخدم جديد')}
          </button>
        )}
      </div>
    </div>

    {/* Filters Toolbar */}
    <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 14 }}>
      {!isBranchLocked && (
        <select
          className="input"
          style={{ width: 180 }}
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="all">{t('كل الفروع')}</option>
          {branches.data?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      )}

      <select
        className="input"
        style={{ width: 160 }}
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
      >
        <option value="all">{t('كل الحالات')}</option>
        <option value="active">{t('النشط فقط')}</option>
        <option value="inactive">{t('المعطل فقط')}</option>
      </select>

      <input
        className="input grow"
        placeholder={t('بحث بالاسم أو الكود أو الهاتف...')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {((!isBranchLocked && branchFilter !== 'all') || statusFilter !== 'all' || search) && (
        <button
          className="btn sm ghost"
          onClick={() => {
            setBranchFilter(isBranchLocked ? supervisor.branch_id! : 'all');
            setStatusFilter('all');
            setSearch('');
          }}
        >
          {t('إعادة ضبط')}
        </button>
      )}
    </div>

    {q.isPending ? <SkeletonList /> : q.isError ? <ErrorState error={q.error} onRetry={retry} />
      : rows.length === 0 ? <EmptyState icon={<ShieldCheck />} title={t('لا يوجد مستخدمون')} />
      : <div className="adm-table-wrap" style={{ marginTop: 12 }}>
          <table className="adm-table">
            <thead>
              <tr>
                {th('full_name', t('الاسم'))}
                <th>{t('الكود')}</th>
                <th>{t('الفرع')}</th>
                {th('role', t('الدور'))}
                <th>{t('جهاز العمل')}</th>
                {th('is_active', t('الحالة'))}
                <th>{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <Row
                  key={s.id}
                  s={s}
                  self={s.id === supervisor?.id}
                  canManageOps={canManageOps}
                  canManageCredentials={canManageCredentials}
                  branch={(s.branch_id && branchName.get(s.branch_id)) || '—'}
                  onPatch={onPatch}
                  onPerms={setPerms}
                  onEdit={setEditing}
                  onSetPw={setPwTarget}
                  onResend={onResend}
                  resending={resend.isPending}
                  onResetDevice={onResetDevice}
                  resettingDevice={resetDevice.isPending}
                  onDelete={onDelete}
                  deleting={del.isPending}
                />
              ))}
            </tbody>
          </table>
        </div>}

    <LoadMore q={q} />
    {invite && <InviteModal onClose={closeInvite} />}
    {redeemOpen && <RedeemLicenseModal onClose={() => setRedeemOpen(false)} />}
    {editing && <EditSupervisorModal s={editing} onClose={closeEdit} />}
    {perms && <PermissionsDrawer s={perms} onClose={closePerms} />}
    {pwTarget && <SetPasswordModal s={pwTarget} onClose={closePw} />}
  </>;
}
