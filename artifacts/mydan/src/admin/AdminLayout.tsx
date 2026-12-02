import { VerificationError } from '@/components/VerificationError';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle, Award, BarChart3, Bell, BookOpen, Building2, Calendar, Camera, ChevronDown, ClipboardList,
  Clock, Download, FileText, GraduationCap, Key, Landmark, LogOut, MapPin, Package,
  PackageOpen, PieChart, Route, ScanSearch, Search, Settings2, ShieldCheck, ShoppingCart,
  Store, Tag, Target, Users, X,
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
import './salesbuzz-shell.css';
import { MODULES, TREE_CATS, type CatKey, type ModuleCfg } from './admin-modules';
import { t } from '@/i18n';
import { TrialBanner } from '@/components/TrialBanner';
import { useCompanySubscription, SubscriptionLockedView } from '@/lib/subscription';
import {
  ADM_FAV_STORAGE_PREFIX,
  ADM_RECENT_STORAGE_PREFIX,
  canAccessAdminPath,
  clearScopedAdminPrefs,
  normalizeAdminPath,
  sanitizeAdminNavPaths,
  scopedAdminStorageKey,
  validatePasswordChange,
} from './admin-shell-policy';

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
  { to: '/admin/ar-invoices', label: t('أوامر البيع والفواتير'), icon: FileText },
  { to: '/admin/inventory', label: t('حركات المخازن والسيارات'), icon: PackageOpen },
  { to: '/admin/gl', label: t('القيود ودليل الحسابات'), icon: BookOpen },
  { to: '/admin/ap', label: t('أوامر الشراء والموردون'), icon: ClipboardList },
  { to: '/admin/pos', label: t('نقطة البيع المباشر'), icon: ShoppingCart },
  { to: '/admin/commissions', label: t('حساب وصرف العمولات'), icon: Award },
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

function detectModuleIdx(path: string, mods: readonly ModuleCfg[] = MODULES): number {
  const norm = normalizeAdminPath(path);
  return mods.findIndex(m =>
    m.paths.some(p => p === norm || (p !== '/admin' && norm.startsWith(p + '/')))
  );
}

function detectCat(path: string, mods: readonly ModuleCfg[], modIdx: number): CatKey | null {
  const norm = normalizeAdminPath(path);
  const mod = mods[modIdx];
  if (!mod) return null;
  for (const cat of TREE_CATS) {
    if (mod.tree[cat.key]?.includes(norm)) return cat.key;
  }
  return (Object.keys(mod.tree)[0] as CatKey) ?? null;
}

function StarGlyph({ filled }: { filled?: boolean }) {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function AboutDialog({
  onClose, appName, companyName, licenseType, expiresAt, maxSupervisors, role,
}: {
  onClose: () => void;
  appName: string;
  companyName?: string | null;
  licenseType?: string | null;
  expiresAt?: string | null;
  maxSupervisors?: number | null;
  role?: string | null;
}) {
  const dialogRef = useDialogFocus(true, onClose);
  return (
    <div className="adm-pwd-overlay" role="dialog" aria-modal="true" aria-label={t('حول النظام والترخيص')} onClick={onClose}>
      <div ref={dialogRef} className="adm-pwd-modal adm-about-modal" tabIndex={-1} onClick={e => e.stopPropagation()}>
        <div className="adm-about-head">
          <h3><AlertCircle size={18} /> {t('حول النظام والترخيص')}</h3>
          <button type="button" className="adm-about-close" aria-label={t('إغلاق')} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <dl className="adm-about-grid">
          <dt>{t('النظام')}</dt><dd>{appName}</dd>
          <dt>{t('الإصدار')}</dt><dd dir="ltr">2026.11 Back Office</dd>
          <dt>{t('الشركة / المستأجر')}</dt><dd>{companyName || t('غير محدد')}</dd>
          <dt>{t('نوع الترخيص')}</dt><dd>{licenseType || t('قياسي')}</dd>
          <dt>{t('تاريخ الانتهاء')}</dt><dd dir="ltr">{expiresAt ? expiresAt.slice(0, 10) : t('غير محدد')}</dd>
          <dt>{t('الحد الأقصى للمشرفين')}</dt><dd className="tabular-nums">{maxSupervisors ?? '—'}</dd>
          <dt>{t('الدور الحالي')}</dt><dd>{role || '—'}</dd>
          <dt>{t('البنية المعمارية')}</dt><dd>{t('الويب للإدارة والـ Back Office + تطبيق الأندرويد Offline-First + Supabase RLS')}</dd>
        </dl>
        <div className="adm-pwd-actions">
          <button type="button" onClick={onClose}>{t('إغلاق')}</button>
        </div>
      </div>
    </div>
  );
}

function PwdDialog({ onClose }: { onClose: () => void }) {
  const [pwd, setPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const dialogRef = useDialogFocus(true, onClose);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validatePasswordChange(pwd, confirm);
    if (!check.ok) {
      notify(
        check.reason === 'mismatch'
          ? t('كلمتا المرور غير متطابقتين.')
          : t('كلمة المرور يجب أن تكون 8 أحرف على الأقل بدون الاكتفاء بمسافات.'),
        'error',
      );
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
            minLength={8}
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

const ALLOWED_ADMIN_PATHS = new Set<string>(ADMIN_NAV.map(n => n.to));

export default function AdminLayout() {
  const { isAuthenticated, isLoading, supervisor, signOut } = useAuth();
  const subscription = useCompanySubscription();
  const s = useAppSettings();
  const { pathname } = useLocation();
  const normPath = normalizeAdminPath(pathname);
  const navigate = useNavigate();
  const sideRef = useRef<HTMLElement>(null);

  const visibleModules = useMemo(() => MODULES
    .map(m => {
      const paths = m.paths.filter(p => canAccessAdminPath(supervisor, p));
      const tree: Partial<Record<CatKey, readonly string[]>> = {};
      for (const cat of TREE_CATS) {
        const filtered = (m.tree[cat.key] ?? []).filter(p => canAccessAdminPath(supervisor, p));
        if (filtered.length > 0) tree[cat.key] = filtered;
      }
      return { ...m, paths, tree };
    })
    .filter(m => m.paths.length > 0), [supervisor]);

  const [activeModIdx, setActiveModIdx] = useState<number>(() => Math.max(0, detectModuleIdx(normPath, visibleModules)));
  const [openCat, setOpenCat] = useState<CatKey | null>(() => detectCat(normPath, visibleModules, Math.max(0, detectModuleIdx(normPath, visibleModules))));
  const [sideOpen, setSideOpen] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [tabs, setTabs] = useState<TabEntry[]>([{ to: '/admin', label: t('لوحة المؤشرات') }]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentPages, setRecentPages] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [searchFocus, setSearchFocus] = useState(false);

  const favKey = scopedAdminStorageKey(ADM_FAV_STORAGE_PREFIX, supervisor?.company_id, supervisor?.id);
  const recentKey = scopedAdminStorageKey(ADM_RECENT_STORAGE_PREFIX, supervisor?.company_id, supervisor?.id);

  const logout = useCallback(() => {
    clearScopedAdminPrefs();
    void signOut().catch((e: Error) => notify(e.message, 'error'));
  }, [signOut]);

  useEffect(() => {
    if (!favKey) { setFavorites([]); } else {
      try {
        setFavorites(sanitizeAdminNavPaths(JSON.parse(localStorage.getItem(favKey) ?? '[]'), supervisor, ALLOWED_ADMIN_PATHS, 8));
      } catch { setFavorites([]); }
    }
    if (!recentKey) { setRecentPages([]); } else {
      try {
        setRecentPages(sanitizeAdminNavPaths(JSON.parse(localStorage.getItem(recentKey) ?? '[]'), supervisor, ALLOWED_ADMIN_PATHS, 6));
      } catch { setRecentPages([]); }
    }
  }, [favKey, recentKey, supervisor]);

  useEffect(() => {
    const idx = detectModuleIdx(normPath, visibleModules);
    if (idx !== -1) setActiveModIdx(idx);
  }, [normPath, visibleModules.length]);

  useEffect(() => {
    setOpenCat(prev => detectCat(normPath, visibleModules, activeModIdx) ?? prev);
  }, [normPath, activeModIdx]);

  useEffect(() => {
    if (normPath === '/admin') return;
    const nav = ADMIN_NAV.find(n => n.to === normPath);
    if (!nav || !canAccessAdminPath(supervisor, nav.to)) return;
    setTabs(prev =>
      prev.some(tab => tab.to === normPath) ? prev : [...prev, { to: normPath, label: nav.label }]
    );
    if (recentKey) {
      setRecentPages(prev => {
        const next = [normPath, ...prev.filter(p => p !== normPath)].slice(0, 6);
        try { localStorage.setItem(recentKey, JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    }
  }, [normPath, supervisor, recentKey]);

  const toggleFavorite = useCallback((to: string) => {
    const norm = normalizeAdminPath(to);
    if (!favKey || norm === '/admin' || !canAccessAdminPath(supervisor, norm)) return;
    setFavorites(prev => {
      const next = prev.includes(norm) ? prev.filter(p => p !== norm) : [norm, ...prev].slice(0, 8);
      try { localStorage.setItem(favKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, [favKey, supervisor]);

  useEffect(() => {
    const page = ADMIN_NAV.find(n => n.to === normPath)?.label ?? t('الإدارة');
    document.title = `${page} | ${t('إدارة {app}', { app: s.app_name })}`;
  }, [normPath, s.app_name]);

  const closeTab = useCallback((to: string) => {
    setTabs(prev => prev.filter(tab => tab.to !== to));
    if (normPath === to) navigate('/admin');
  }, [normPath, navigate]);

  const searchResults = searchFocus && search.trim()
    ? ADMIN_NAV.filter(n =>
        canAccessAdminPath(supervisor, n.to) &&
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

  const safeModIdx = Math.min(activeModIdx, Math.max(0, visibleModules.length - 1));
  const activeMod = visibleModules[safeModIdx] ?? visibleModules[0];
  const isFav = normPath !== '/admin' && favorites.includes(normPath);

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
          <span className="adm-topbar-title">{t('لوحة ميدان الإدارية')}</span>
        </div>
        <nav className="adm-topbar-links" aria-label={t('روابط سريعة')}>
          <NavLink to="/admin" end className="adm-topbar-link">{t('الرئيسية')}</NavLink>
          <NavLink to="/admin/reports" className="adm-topbar-link">{t('مدير التقارير')}</NavLink>
          <button type="button" className="adm-topbar-link adm-topbar-link--btn" onClick={() => setShowAbout(true)}>
            {t('عن النظام')}
          </button>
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
            {activeMod && <div className="adm-module-heading">{activeMod.label}</div>}
            {activeMod && TREE_CATS.map(cat => {
              const paths = activeMod.tree[cat.key] ?? [];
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
                    {paths.length === 0 && <div className="adm-tree-empty">{t('لا توجد بنود متاحة في هذا القسم بعد.')}</div>}
                    {paths.map(p => {
                      const nav = ADMIN_NAV.find(n => n.to === p);
                      if (!nav || !canAccessAdminPath(supervisor, p)) return null;
                      const Icon = nav.icon;
                      return (
                        <NavLink
                          key={p}
                          to={p}
                          end={'end' in nav}
                          data-testid={`admin-nav-${p === '/admin' ? 'admin' : p.split('/').pop()}`}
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
            {visibleModules.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.key}
                  type="button"
                  className={`adm-mod-btn${safeModIdx === idx ? ' adm-mod-btn--active' : ''}`}
                  aria-pressed={safeModIdx === idx}
                  onClick={() => {
                    const firstCat = TREE_CATS.find(c => mod.tree[c.key]?.length)?.key ?? null;
                    setActiveModIdx(idx);
                    setOpenCat(firstCat);
                  }}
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
                aria-selected={normPath === tab.to}
                className={`adm-tab${normPath === tab.to ? ' adm-tab--active' : ''}`}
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
            {normPath !== '/admin' && canAccessAdminPath(supervisor, normPath) && (
              <button
                type="button"
                className={`adm-fav-pin${isFav ? ' adm-fav-pin--on' : ''}`}
                aria-pressed={isFav}
                aria-label={isFav ? t('إزالة من المفضلة') : t('تثبيت في المفضلة')}
                title={isFav ? t('إزالة من المفضلة') : t('تثبيت في المفضلة')}
                onClick={() => toggleFavorite(normPath)}
              >
                <StarGlyph filled={isFav} />
              </button>
            )}
          </div>

          <main className="adm-main">
            <div className="adm-shell-content">
              <TrialBanner />
              {normPath === '/admin' && (
                <div className="adm-bo-home">
                  <div className="adm-bo-panes">
                    <section className="adm-bo-pane" aria-label={t('الصفحات المفضلة')}>
                      <div className="adm-bo-pane-head">
                        <StarGlyph filled /><span>{t('الصفحات المفضلة')}</span>
                      </div>
                      {favorites.length === 0 ? (
                        <p className="adm-bo-empty">{t('لا توجد صفحات مفضلة بعد. اضغط على النجمة في شريط التبويبات لتثبيت أي شاشة.')}</p>
                      ) : (
                        <div className="adm-bo-chips">
                          {favorites.map(p => {
                            const nav = ADMIN_NAV.find(n => n.to === p);
                            if (!nav) return null;
                            return (
                              <span key={p} className="adm-bo-chip">
                                <NavLink to={p}>{nav.label}</NavLink>
                                <button type="button" aria-label={t('إزالة من المفضلة')} onClick={() => toggleFavorite(p)}>×</button>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </section>
                    <section className="adm-bo-pane" aria-label={t('الصفحات الأخيرة')}>
                      <div className="adm-bo-pane-head">
                        <Clock size={14} /><span>{t('الصفحات الأخيرة')}</span>
                      </div>
                      {recentPages.length === 0 ? (
                        <p className="adm-bo-empty">{t('افتح أي شاشة للوصول السريع لها هنا.')}</p>
                      ) : (
                        <div className="adm-bo-chips">
                          {recentPages.map(p => {
                            const nav = ADMIN_NAV.find(n => n.to === p);
                            if (!nav) return null;
                            return (
                              <NavLink key={p} to={p} className="adm-bo-chip">{nav.label}</NavLink>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                  <div className="adm-bo-mod-strip" aria-label={t('وحدات النظام الإداري')}>
                    {visibleModules.map((mod, idx) => {
                      const Icon = mod.icon;
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          className="adm-bo-mod-tile"
                          onClick={() => { setActiveModIdx(idx); navigate(mod.paths[0] as string); }}
                        >
                          <Icon size={16} />
                          <span className="adm-bo-mod-name">{mod.label}</span>
                          <span className="adm-bo-mod-count tabular-nums">{mod.paths.length}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {!canAccessAdminPath(supervisor, normPath) ? (
                <div className="adm-bo-pane" style={{ paddingBlock: 28, textAlign: 'center' }}>
                  <p style={{ margin: '0 0 12px', fontWeight: 700 }}>{t('غير مصرح لك بالوصول إلى هذه الصفحة')}</p>
                  <NavLink to="/admin" className="btn primary">{t('العودة للوحة القيادة')}</NavLink>
                </div>
              ) : (
                <Suspense fallback={<LoadingSpinner />}><Outlet /></Suspense>
              )}
            </div>
          </main>
        </div>
      </div>

      {showPwd && <PwdDialog onClose={() => setShowPwd(false)} />}
      {showAbout && (
        <AboutDialog
          onClose={() => setShowAbout(false)}
          appName={s.app_name}
          companyName={subscription.company?.name}
          licenseType={subscription.company?.license_type}
          expiresAt={subscription.company?.expires_at}
          maxSupervisors={subscription.company?.max_supervisors}
          role={supervisor?.role}
        />
      )}
    </div>
  );
}
