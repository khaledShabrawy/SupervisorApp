import { VerificationError } from '@/components/VerificationError';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Bell, Building2, Calendar, Camera, ChevronDown, ClipboardList, Download, FileText, GraduationCap, Home, Landmark, LogOut, MapPin, Package, PieChart, Route, ScanSearch, Settings2, ShieldCheck, ShoppingCart, Store, Tag, Target, Users } from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { canAdminPanel } from '@/lib/policy';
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

const ADMIN_NAV_GROUPS = [
  { label: 'وحدة المتابعة والتقارير', paths: ['/admin', '/admin/live-map', '/admin/shelf-share', '/admin/reports', '/admin/field-surveys'] },
  { label: 'الوحدة التجارية والتحصيل', paths: ['/admin/products', '/admin/price-list', '/admin/ar-ageing', '/admin/collections', '/admin/targets'] },
  { label: 'وحدة الميدان والعملاء', paths: ['/admin/users', '/admin/branches', '/admin/routes', '/admin/beat-plans', '/admin/customers', '/admin/prospects', '/admin/assets', '/admin/surveys', '/admin/training', '/admin/bulk-import'] },
  { label: 'إعدادات النظام والحوكمة', paths: ['/admin/companies', '/admin/notifications', '/admin/settings', '/admin/audit'] },
];

/** Auth + role gate for /admin/*; renders the desktop admin shell instead of the mobile one. */
export default function AdminLayout() {
  const { isAuthenticated, isLoading, supervisor, signOut } = useAuth();
  const subscription = useCompanySubscription();
  const s = useAppSettings();
  const { pathname } = useLocation();
  const [openGroup, setOpenGroup] = useState(() => ADMIN_NAV_GROUPS.findIndex(group => group.paths.includes(pathname)));
  const logout = useCallback(() => void signOut().catch((e: Error) => notify(e.message, 'error')), [signOut]);
  useEffect(() => {
    const group = ADMIN_NAV_GROUPS.findIndex(item => item.paths.includes(pathname));
    if (group !== -1) setOpenGroup(group);
  }, [pathname]);
  useEffect(() => {
    const page = ADMIN_NAV.find((n) => n.to === pathname)?.label ?? t('الإدارة');
    document.title = `${page} | ${t('إدارة {app}', { app: s.app_name })}`;
  }, [pathname, s.app_name]);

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

  return <div className="adm">
    <aside className="adm-side">
      <div className="adm-brand">
        {s.logo_url ? <img className="logo" src={s.logo_url} alt="" /> : <span className="logo">{s.app_name.slice(0, 1)}</span>}
        <div className="grow">{s.app_name}<small style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', flex: 'none' }} />{supervisor!.full_name}</small></div>
        <span className="adm-lang-mobile"><LanguageToggle /></span>
      </div>
      <nav className="adm-nav" aria-label={t('قائمة الإدارة')}>
        {ADMIN_NAV_GROUPS.map((group, index) => <section className="adm-nav-group" key={group.label}>
          <button type="button" className="adm-nav-group-toggle" aria-expanded={openGroup === index}
            aria-controls={`admin-group-${index}`} onClick={() => setOpenGroup(openGroup === index ? -1 : index)}>
            <span>{t(group.label)}</span><ChevronDown size={17} />
          </button>
          <div id={`admin-group-${index}`} className="adm-nav-group-items" hidden={openGroup !== index}>
          {ADMIN_NAV.filter(item => group.paths.includes(item.to))
            .filter(item => !('superAdminOnly' in item) || supervisor?.role === 'super_admin')
            .map(({ to, label, icon: Icon, ...rest }) => <NavLink key={to} to={to} end={'end' in rest}
              data-testid={`admin-nav-${to.split('/').pop()}`}><Icon size={18} />{label}</NavLink>)}
          </div>
        </section>)}
      </nav>
      {/* صف ثابت على الموبايل — دائماً مرئي بدون تمرير */}
      <div className="adm-mobile-actions">
        <NavLink to="/" className="adm-mobile-btn adm-mobile-back"><Home size={16} />{t('الرئيسية')}</NavLink>
        <button type="button" className="adm-mobile-btn adm-mobile-logout" onClick={logout}><LogOut size={16} />{t('تسجيل الخروج')}</button>
      </div>
      <div className="adm-foot">
        <LanguageToggle className="lang-toggle" verbose />
        <button type="button" className="logout-btn" onClick={logout}><LogOut size={18} />{t('تسجيل الخروج')}</button>
      </div>
    </aside>
    <main className="adm-main">
      <div className="adm-shell-content">
        <TrialBanner />
        <Suspense fallback={<LoadingSpinner />}><Outlet /></Suspense>
      </div>
    </main>
  </div>;
}
