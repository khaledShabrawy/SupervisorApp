import { VerificationError } from '@/components/VerificationError';
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, Building2, Calendar, Camera, ChevronDown, ClipboardList,
  Download, FileText, GraduationCap, Key, Landmark, LogOut, MapPin, Package,
  PieChart, Route, ScanSearch, Search, Settings2, ShieldCheck, ShoppingCart,
  Store, Tag, Target, Users,
} from '@/components/Icons';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { canAdminPanel } from '@/lib/policy';
import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/toast';
import LoadingSpinner from '@/components/LoadingSpinner';
import { LanguageToggle } from '@/components/LanguageToggle';
import './admin.css';
import { t } from '@/i18n';
import { TrialBanner } from '@/components/TrialBanner';
import { useCompanySubscription, SubscriptionLockedView } from '@/lib/subscription';

export const ADMIN_NAV = [
  { to: '/admin', label: t('لوحة المؤشرات'), icon: BarChart3, end: true },
  { to: '/admin/live-map', label: t('تتبع المشرفين'), icon: MapPin },
  { to: '/admin/shelf-share', label: t('حصة الرف'), icon: BarChart3 },
  { to: '/admin/training', label: t('أكاديمية التدريب'), icon: GraduationCap },
  { to: '/admin/users', label: t('المستخدمين'), icon: Users },
  { to: '/admin/companies', label: t('الشركات'), icon: Building2, superAdminOnly: true },
  { to: '/admin/branches', label: t('الفروع'), icon: MapPin },
  { to: '/admin/routes', label: t('المسارات'), icon: Route },
  { to: '/admin/beat-plans', label: t('خطط الزيارات'), icon: Calendar },
  { to: '/admin/customers', label: t('العملاء'), icon: Store },
  { to: '/admin/products', label: t('المنتجات'), icon: Package },
  { to: '/admin/price-list', label: t('قوائم الأسعار'), icon: Tag },
  { to: '/admin/ar-ageing', label: t('الذمم المدينة'), icon: Landmark },
  { to: '/admin/collections', label: t('التحصيلات'), icon: ShoppingCart },
  { to: '/admin/targets', label: t('الأهداف'), icon: Target },
  { to: '/admin/assets', label: t('الأصول'), icon: ShieldCheck },
  { to: '/admin/surveys', label: t('الاستبيانات'), icon: FileText },
  { to: '/admin/notifications', label: t('الإشعارات'), icon: Bell },
  { to: '/admin/settings', label: t('إعدادات الشركة'), icon: Settings2 },
  { to: '/admin/audit', label: t('سجل المراجعة'), icon: ClipboardList },
  { to: '/admin/bulk-import', label: t('استيراد جماعي'), icon: Download },
  { to: '/admin/reports', label: t('التقارير المخصصة'), icon: PieChart },
  { to: '/admin/prospects', label: t('العملاء المحتملون'), icon: ScanSearch },
  { to: '/admin/field-surveys', label: t('سجل المسح الميداني'), icon: Camera },
] as const;

interface TabEntry { to: string; label: string }

const TREE_CATS = [
  { key: 'journals' as const, label: t('معاملات') },
  { key: 'setup'    as const, label: t('إعدادات') },
  { key: 'inquiries'as const, label: t('استفسارات') },
  { key: 'periodics'as const, label: t('دوريات') },
];
type CatKey = typeof TREE_CATS[number]['key'];

interface ModuleCfg {
  key: string;
  label: string;
  icon: (typeof ADMIN_NAV)[number]['icon'];
  paths: readonly string[];
  tree: Partial<Record<CatKey, readonly string[]>>;
}

const MODULES: ModuleCfg[] = [
  {
    key: 'kpi',
    label: t('لوحة القيادة'),
    icon: BarChart3,
    paths: ['/admin', '/admin/live-map', '/admin/shelf-share', '/admin/reports', '/admin/field-surveys'],
    tree: {
      inquiries: ['/admin', '/admin/live-map', '/admin/shelf-share', '/admin/reports', '/admin/field-surveys'],
    },
  },
  {
    key: 'field',
    label: t('الميدان والمبيعات'),
    icon: Route,
    paths: ['/admin/users', '/admin/branches', '/admin/routes', '/admin/beat-plans', '/admin/targets', '/admin/training'],
    tree: {
      setup:    ['/admin/users', '/admin/branches', '/admin/routes'],
      journals: ['/admin/beat-plans'],
      inquiries:['/admin/targets'],
      periodics:['/admin/training'],
    },
  },
  {
    key: 'customers',
    label: t('العملاء والمنتجات'),
    icon: Store,
    paths: ['/admin/customers', '/admin/prospects', '/admin/products', '/admin/price-list', '/admin/assets', '/admin/surveys'],
    tree: {
      setup:    ['/admin/products', '/admin/price-list'],
      journals: ['/admin/surveys'],
      inquiries:['/admin/customers', '/admin/prospects', '/admin/assets'],
    },
  },
  {
    key: 'finance',
    label: t('التحصيلات والذمم'),
    icon: Landmark,
    paths: ['/admin/collections', '/admin/ar-ageing'],
    tree: {
      journals: ['/admin/collections'],
      inquiries:['/admin/ar-ageing'],
    },
  },
  {
    key: 'system',
    label: t('النظام والحوكمة'),
    icon: Settings2,
    paths: ['/admin/companies', '/admin/settings', '/admin/notifications', '/admin/audit', '/admin/bulk-import'],
    tree: {
      setup:    ['/admin/settings', '/admin/notifications', '/admin/companies'],
      journals: ['/admin/audit'],
      periodics:['/admin/bulk-import'],
    },
  },
];

function detectModuleIdx(path: string): number {
  return MODULES.findIndex(m =>
    m.paths.some(p => p === path || (p !== '/admin' && path.startsWith(p + '/')))
  );
}

function detectCat(path: string, modIdx: number): CatKey | null {
  const mod = MODULES[modIdx];
  if (!mod) return null;
  for (const cat of TREE_CATS) {
    if (mod.tree[cat.key]?.includes(path)) return cat.key;
  }
  return (Object.keys(mod.tree)[0] as CatKey) ?? null;
}

function PwdDialog({ onClose }: { onClose: () => void }) {
  const [pwd, setPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const dialogRef = useDialogFocus(true, onClose);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pwd !== confirm) {
      notify(t('كلمتا المرور غير متطابقتين.'), 'error');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setLoading(false);
    if (error) { notify(error.message, 'error'); return; }
    notify(t('تم تحديث كلمة المرور'), 'success');
    onClose();
  };

  return (
    <div className="adm-pwd-overlay" role="dialog" aria-modal="true" aria-label={t('تغيير كلمة المرور')} onClick={onClose}>
      <div ref={dialogRef} className="adm-pwd-modal" tabIndex={-1} onClick={e => e.stopPropagation()}>
        <h3><Key size={18} /> {t('تغيير كلمة المرور')}</h3>
        <form onSubmit={submit}>
          <input
            type="password"
            value={pwd}
            onChange={e => setPwd(e.target.value)}
            placeholder={t('كلمة المرور الجديدة')}
            required
            minLength={8}
            autoComplete="new-password"
          />
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            placeholder={t('تأكيد كلمة المرور')}
            required
            autoComplete="new-password"
          />
          <div className="adm-pwd-actions">
            <button type="submit" disabled={loading}>{loading ? '…' : t('حفظ')}</button>
            <button type="button" onClick={onClose}>{t('إغلاق')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { isAuthenticated, isLoading, supervisor, signOut } = useAuth();
  const subscription = useCompanySubscription();
  const s = useAppSettings();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const sideRef = useRef<HTMLElement>(null);

  const [activeModIdx, setActiveModIdx] = useState<number>(() => Math.max(0, detectModuleIdx(pathname)));
  const [openCat, setOpenCat] = useState<CatKey | null>(() => detectCat(pathname, Math.max(0, detectModuleIdx(pathname))));
  const [sideOpen, setSideOpen] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [tabs, setTabs] = useState<TabEntry[]>([{ to: '/admin', label: t('لوحة المؤشرات') }]);
  const [search, setSearch] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);

  const logout = useCallback(() => void signOut().catch((e: Error) => notify(e.message, 'error')), [signOut]);

  useEffect(() => {
    const idx = detectModuleIdx(pathname);
    if (idx !== -1) setActiveModIdx(idx);
  }, [pathname]);

  useEffect(() => {
    setOpenCat(prev => detectCat(pathname, activeModIdx) ?? prev);
  }, [pathname, activeModIdx]);

  useEffect(() => {
    if (pathname === '/admin') return;
    const nav = ADMIN_NAV.find(n => n.to === pathname);
    if (!nav) return;
    setTabs(prev =>
      prev.some(tab => tab.to === pathname) ? prev : [...prev, { to: pathname, label: nav.label }]
    );
  }, [pathname]);

  useEffect(() => {
    const page = ADMIN_NAV.find(n => n.to === pathname)?.label ?? t('الإدارة');
    document.title = `${page} | ${t('إدارة {app}', { app: s.app_name })}`;
  }, [pathname, s.app_name]);

  const closeTab = useCallback((to: string) => {
    setTabs(prev => prev.filter(tab => tab.to !== to));
    if (pathname === to) navigate('/admin');
  }, [pathname, navigate]);

  const searchResults = searchFocus && search.trim()
    ? ADMIN_NAV.filter(n =>
        (!('superAdminOnly' in n) || supervisor?.role === 'super_admin') &&
        n.label.toLowerCase().includes(search.trim().toLowerCase())
      )
    : [];

  if (isLoading || subscription.isLoading) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (subscription.isError) return <VerificationError
    message="تعذر التحقق من اشتراك الشركة. تحقق من الاتصال وأعد المحاولة."
    onRetry={() => void subscription.retry()} />;
  if (supervisor?.force_password_change) return <Navigate to="/set-password" replace />;
  if (!canAdminPanel(supervisor)) return <Navigate to="/" replace />;
  if (subscription.isLocked) {
    return (
      <SubscriptionLockedView
        companyName={subscription.company?.name}
        expiresAt={subscription.company?.expires_at}
        isInactive={subscription.isInactive}
      />
    );
  }

  const activeMod = MODULES[activeModIdx] ?? MODULES[0];

  return (
    <div className="adm">
      {/* Dark top header */}
      <header className="adm-topbar">
        <button
          type="button"
          className="adm-hamburger"
          onClick={() => setSideOpen(o => !o)}
          aria-label={t('القائمة الجانبية')}
          aria-expanded={sideOpen}
        >
          <span aria-hidden="true">☰</span>
        </button>
        <div className="adm-topbar-brand">
          {s.logo_url ? <img className="adm-topbar-logo" src={s.logo_url} alt="" /> : null}
          <span className="adm-topbar-title">Mydan Back Office</span>
        </div>
        <nav className="adm-topbar-links" aria-label={t('روابط سريعة')}>
          <NavLink to="/admin" end className="adm-topbar-link">{t('الرئيسية')}</NavLink>
          <NavLink to="/admin/reports" className="adm-topbar-link">{t('مدير التقارير')}</NavLink>
        </nav>
        <LanguageToggle className="adm-topbar-lang" />
      </header>

      {/* Amber welcome strip */}
      <div className="adm-welcome-strip">
        <span className="adm-status-dot" aria-hidden="true" />
        <span className="adm-welcome-name">{supervisor!.full_name} : {s.app_name}</span>
        <div className="adm-welcome-actions">
          {s.allow_password_change !== false && (
            <button type="button" onClick={() => setShowPwd(true)}>
              <Key size={14} />{t('تغيير كلمة المرور')}
            </button>
          )}
          <button type="button" onClick={logout}>
            <LogOut size={14} />{t('تسجيل الخروج')}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="adm-body">
        {sideOpen && (
          <div className="adm-overlay" aria-hidden="true" onClick={() => setSideOpen(false)} />
        )}

        <aside
          ref={sideRef}
          className={`adm-side${sideOpen ? ' adm-side--open' : ''}`}
          aria-label={t('قائمة الإدارة')}
        >
          {/* Upper: module tree */}
          <div className="adm-module-tree" role="navigation" aria-label={t('شجرة النظام')}>
            {TREE_CATS.map(cat => {
              const paths = activeMod.tree[cat.key];
              if (!paths?.length) return null;
              return (
                <section key={cat.key} className="adm-tree-cat">
                  <button
                    type="button"
                    className="adm-tree-cat-toggle"
                    aria-expanded={openCat === cat.key}
                    onClick={() => setOpenCat(openCat === cat.key ? null : cat.key)}
                  >
                    <span>{cat.label}</span>
                    <ChevronDown size={15} />
                  </button>
                  <div className="adm-tree-cat-items" hidden={openCat !== cat.key}>
                    {paths.map(p => {
                      const nav = ADMIN_NAV.find(n => n.to === p);
                      if (!nav) return null;
                      if ('superAdminOnly' in nav && supervisor?.role !== 'super_admin') return null;
                      const Icon = nav.icon;
                      return (
                        <NavLink
                          key={p}
                          to={p}
                          end={'end' in nav}
                          data-testid={`admin-nav-${p.split('/').pop()}`}
                          onClick={() => setSideOpen(false)}
                        >
                          <Icon size={16} />{nav.label}
                        </NavLink>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Quick jump search */}
          <div className="adm-quick-jump">
            <Search size={14} />
            <label className="sr-only" htmlFor="adm-search">{t('ملاحة سريعة')}</label>
            <input
              id="adm-search"
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setTimeout(() => setSearchFocus(false), 150)}
              placeholder={t('بحث...')}
              autoComplete="off"
            />
            {searchResults.length > 0 && (
              <div className="adm-search-dropdown" role="listbox">
                {searchResults.map(n => (
                  <button
                    key={n.to}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => { navigate(n.to); setSearch(''); setSideOpen(false); }}
                  >
                    {n.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Lower: module buttons */}
          <nav className="adm-module-btns" aria-label={t('وحدات النظام')}>
            {MODULES.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.key}
                  type="button"
                  className={`adm-mod-btn${activeModIdx === idx ? ' adm-mod-btn--active' : ''}`}
                  aria-pressed={activeModIdx === idx}
                  onClick={() => { setActiveModIdx(idx); navigate(mod.paths[0] as string); setSideOpen(false); }}
                  title={mod.label}
                >
                  <Icon size={18} /><span>{mod.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content area */}
        <div className="adm-content-area">
          <div className="adm-tabs" role="tablist">
            {tabs.map(tab => (
              <div
                key={tab.to}
                role="tab"
                aria-selected={pathname === tab.to}
                className={`adm-tab${pathname === tab.to ? ' adm-tab--active' : ''}`}
              >
                <NavLink to={tab.to} end={tab.to === '/admin'} className="adm-tab-link">
                  {tab.label}
                </NavLink>
                {tab.to !== '/admin' && (
                  <button
                    type="button"
                    className="adm-tab-close"
                    onClick={() => closeTab(tab.to)}
                    aria-label={t('إغلاق')}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <main className="adm-main">
            <div className="adm-shell-content">
              <TrialBanner />
              <Suspense fallback={<LoadingSpinner />}><Outlet /></Suspense>
            </div>
          </main>
        </div>
      </div>

      {showPwd && <PwdDialog onClose={() => setShowPwd(false)} />}
    </div>
  );
}
