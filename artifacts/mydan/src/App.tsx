import { lazy, Suspense, type FC } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import type { AdminComingSoonProps } from '@/admin/AdminComingSoon';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { AppSettingsProvider } from '@/contexts/AppSettingsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';
import Toast from '@/components/Toast';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { RequireAuth } from '@/components/Layout';
import { RequireScreen } from '@/components/RequireScreen';
import { RequireAdmin } from '@/components/RequireAdmin';

// Excluded from Android APK (VITE_PLATFORM=android) via Vite dead-code elimination
const IS_ANDROID = import.meta.env.VITE_PLATFORM === 'android';
const NoAdmin: FC = () => null;
const noAdmin = () => Promise.resolve({ default: NoAdmin });

const Login = lazy(() => import('@/screens/LoginScreen'));
const Dashboard = lazy(() => import('@/screens/DashboardScreen'));
const Visits = lazy(() => import('@/screens/VisitsScreen'));
const NewVisit = lazy(() => import('@/screens/NewVisitScreen'));
const VisitDetail = lazy(() => import('@/screens/VisitDetailScreen'));
const ShelfAudit = lazy(() => import('@/screens/ShelfAuditScreen'));
const Competitors = lazy(() => import('@/screens/CompetitorScreen'));
const Customers = lazy(() => import('@/screens/CustomersScreen'));
const Targets = lazy(() => import('@/screens/TargetsScreen'));
const BeatPlan = lazy(() => import('@/screens/BeatPlanScreen'));
const Notifications = lazy(() => import('@/screens/NotificationsScreen'));
const FieldSurvey = lazy(() => import('@/screens/FieldSurveyScreen'));
const SetPassword = lazy(() => import('@/screens/SetPasswordScreen'));
const TrainingAcademy = lazy(() => import('@/screens/TrainingAcademyScreen'));
const NotFound = lazy(() => import('@/pages/NotFound'));

const AdminLayout = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminLayout'));
const AdminDashboard = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminDashboard'));
const AdminTraining = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminTraining'));
const AdminShelfShare = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminShelfShare'));
const AdminUsers = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminUsers'));
const section = (name: 'AdminBranches' | 'AdminCustomers' | 'AdminProducts' | 'AdminTargets' | 'AdminAssets' | 'AdminSurveys' | 'AdminNotifications' | 'AdminSettings' | 'AdminAuditLogs' | 'AdminProspects' | 'AdminFieldSurveys') =>
  lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminSections').then((m) => ({ default: m[name] })));
const AdminBranches = section('AdminBranches'), AdminCustomers = section('AdminCustomers'), AdminProducts = section('AdminProducts'),
  AdminTargets = section('AdminTargets'), AdminAssets = section('AdminAssets'), AdminSurveys = section('AdminSurveys'),
  AdminNotifications = section('AdminNotifications'), AdminSettings = section('AdminSettings'), AdminAuditLogs = section('AdminAuditLogs'),
  AdminProspects = section('AdminProspects'),
  AdminFieldSurveys = section('AdminFieldSurveys');
const BulkImport = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/BulkTemplates').then(m => ({ default: m.BulkTemplates })));
const AdminCompanies = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminCompanies'));
const AdminReports = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminReports'));
const AdminLiveMap = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminLiveMap'));
const AdminARAgeing = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminARAgeing'));
const AdminCollections = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminCollections'));
const AdminPriceList = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminPriceList'));
const AdminBeatPlanning = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminBeatPlanning'));
const AdminRoutes = lazy(IS_ANDROID ? noAdmin : () => import('@/admin/AdminRoutes'));
const AdminComingSoon = lazy(IS_ANDROID ? (noAdmin as () => Promise<{ default: FC<AdminComingSoonProps> }>) : () => import('@/admin/AdminComingSoon'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 10 * 60 * 1000,       // Keep unused query data in memory for 10 minutes
      staleTime: 60 * 1000,         // Treat data as fresh for 60 seconds (prevents refetch spam)
      refetchOnWindowFocus: false,  // Avoid annoying refetches when switching tabs or apps
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppSettingsProvider>
          <ErrorBoundary>
            <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/set-password" element={<SetPassword />} />
                  {!IS_ANDROID && (
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboard />} />
                        <Route path="live-map" element={<AdminLiveMap />} />
                        <Route path="shelf-share" element={<AdminShelfShare />} />
                        <Route path="users" element={<RequireAdmin minRole="admin"><AdminUsers /></RequireAdmin>} />
                        <Route path="branches" element={<RequireAdmin minRole="admin"><AdminBranches /></RequireAdmin>} />
                        <Route path="customers" element={<AdminCustomers />} />
                        <Route path="products" element={<AdminProducts />} />
                        <Route path="price-list" element={<RequireAdmin minRole="admin"><AdminPriceList /></RequireAdmin>} />
                        <Route path="beat-plans" element={<AdminBeatPlanning />} />
                        <Route path="routes" element={<RequireAdmin minRole="admin"><AdminRoutes /></RequireAdmin>} />
                        <Route path="ar-ageing" element={<RequireAdmin minRole="admin"><AdminARAgeing /></RequireAdmin>} />
                        <Route path="collections" element={<RequireAdmin minRole="admin"><AdminCollections /></RequireAdmin>} />
                        <Route
                          path="ar-invoices"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="أوامر البيع والفواتير"
                                moduleEn="Accounts Receivable — Sales Orders & Invoices"
                                description="إدارة أوامر البيع، الفواتير النقدية والآجلة، المرتجعات، وتسوية حسابات العملاء المتكاملة مع المخزون والأستاذ العام."
                                plannedFeatures={[
                                  'إنشاء واعتماد أوامر البيع والفواتير',
                                  'الفواتير النقدية والآجلة وحد الائتمان',
                                  'إدارة مرتجعات المبيعات وإشعارات الخصم',
                                  'التسوية التلقائية مع سندات التحصيل',
                                ]}
                                phaseLabel="المرحلة 2 — استكمال الذمم المدينة"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route
                          path="inventory"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="إدارة المخزون والمستودعات"
                                moduleEn="Inventory Management"
                                description="التحكم الكامل في أرصدة المستودعات الرئيسية، أذون تحميل وتفريغ سيارات المناديب، التحويلات المخزنية ثنائية التحقق، وتتبع الصلاحية والتشغيلة."
                                plannedFeatures={[
                                  'إعداد المستودعات ومواقع التخزين',
                                  'طلبات التحميل والتفريغ للمناديب',
                                  'التحويلات المخزنية وجرد السيارات',
                                  'تتبع أرقام التشغيلة وتواريخ الصلاحية',
                                ]}
                                phaseLabel="المرحلة 2 — أولوية التنفيذ التالية"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route
                          path="gl"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="المالية والأستاذ العام"
                                moduleEn="General Ledger & Financial Periods"
                                description="شجرة الحسابات المحاسبية، قيود اليومية التلقائية واليدوية، إدارة الفترات المحاسبية على مستوى الفرع، ومتابعة استلام النقدية والعائد على الاستثمار."
                                plannedFeatures={[
                                  'دليل الحسابات ومراكز التكلفة',
                                  'الأرصدة الافتتاحية والقيود المدينة والدائنة',
                                  'إعداد الضرائب ومعالجتها المحاسبية',
                                  'القيود اليومية واستلام نقدية المندوب',
                                  'فتح وإغلاق الفترات المحاسبية للفرع',
                                  'تقارير ميزان المراجعة و ROI Formula',
                                ]}
                                phaseLabel="المرحلة 2 — بعد المخزون والذمم"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route
                          path="ap"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="حسابات الموردين والمشتريات"
                                moduleEn="Accounts Payable"
                                description="إدارة الموردين، دورة أوامر الشراء واستلام البضائع بالمستودعات، مرتجعات المشتريات، وسداد المستحقات والتسويات المالية للموردين."
                                plannedFeatures={[
                                  'تعريف الموردين وشروط السداد',
                                  'أوامر الشراء والاستلام المخزني',
                                  'فواتير ومرتجعات الموردين',
                                  'مدفوعات الموردين وتسوية الحسابات',
                                ]}
                                phaseLabel="المرحلة 2 — بعد الأستاذ العام"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route
                          path="pos"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="نقاط البيع المباشرة"
                                moduleEn="Point of Sale (POS)"
                                description="شاشة بيع مباشر سريعة للفروع ونقاط البيع، إدارة ورديات الكاشير، تسليم العهدة، وإصدار تقارير إغلاق اليوم (Z-Report)."
                                plannedFeatures={[
                                  'شاشة البيع السريع بالباركود',
                                  'إدارة ورديات الكاشير والصناديق',
                                  'تعدد طرق الدفع والخصومات',
                                  'تقرير إغلاق الوردية Z-Report',
                                ]}
                                phaseLabel="المرحلة 2 — توسعة المبيعات"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route
                          path="commissions"
                          element={(
                            <RequireAdmin minRole="admin">
                              <AdminComingSoon
                                moduleName="احتساب عمولات وحوافز المبيعات"
                                moduleEn="Sales Commissions"
                                description="محرك قواعد العمولات المتدرجة للمشرفين والمندوبين بناءً على تحقيق الأهداف البيعية، نسب التحصيل، والتغطية الميدانية."
                                plannedFeatures={[
                                  'شرائح ونسب العمولات المتدرجة',
                                  'ربط العمولة بالتحصيل وصافي المبيعات',
                                  'اعتماد الكشوف الشهرية للحوافز',
                                  'كشف عمولات تفصيلي لكل مندوب',
                                ]}
                                phaseLabel="المرحلة 2 — استكمال الحوافز"
                              />
                            </RequireAdmin>
                          )}
                        />
                        <Route path="targets" element={<AdminTargets />} />
                        <Route path="assets" element={<AdminAssets />} />
                        <Route path="surveys" element={<AdminSurveys />} />
                        <Route path="notifications" element={<AdminNotifications />} />
                        <Route path="settings" element={<RequireAdmin minRole="admin"><AdminSettings /></RequireAdmin>} />
                        <Route path="audit" element={<RequireAdmin minRole="admin"><AdminAuditLogs /></RequireAdmin>} />
                        <Route path="bulk-import" element={<RequireAdmin minRole="admin"><BulkImport /></RequireAdmin>} />
                        <Route path="companies" element={<RequireAdmin minRole="super_admin"><AdminCompanies /></RequireAdmin>} />
                        <Route path="training" element={<AdminTraining />} />
                        <Route path="reports" element={<AdminReports />} />
                        <Route path="prospects" element={<AdminProspects />} />
                        <Route path="field-surveys" element={<AdminFieldSurveys />} />
                      </Route>
                  )}
                  <Route element={<RequireAuth />}>
                    <Route index element={<Dashboard />} />
                    <Route path="training" element={<TrainingAcademy />} />
                    <Route path="visits" element={<Visits />} />
                    <Route path="visits/new" element={<RequireScreen screen="new_visit"><NewVisit /></RequireScreen>} />
                    <Route path="visits/:id" element={<VisitDetail />} />
                    <Route path="shelf-audit" element={<RequireScreen screen="shelf_audit"><ShelfAudit /></RequireScreen>} />
                    <Route path="competitors" element={<RequireScreen screen="competitor_products"><Competitors /></RequireScreen>} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="targets" element={<RequireScreen screen="my_reports"><Targets /></RequireScreen>} />
                    <Route path="beat-plan" element={<RequireScreen screen="beat_plan"><BeatPlan /></RequireScreen>} />
                    <Route path="notifications" element={<RequireScreen screen="notifications"><Notifications /></RequireScreen>} />
                    <Route path="field-survey" element={<RequireScreen screen="field_survey"><FieldSurvey /></RequireScreen>} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              <Toast />
              <ConfirmSheet />
            </BrowserRouter>
          </ErrorBoundary>
        </AppSettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
