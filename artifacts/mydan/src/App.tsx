import { lazy, Suspense, type FC } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { AppSettingsProvider } from '@/contexts/AppSettingsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import LoadingSpinner from '@/components/LoadingSpinner';
import Toast from '@/components/Toast';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { RequireAuth } from '@/components/Layout';
import { RequireScreen } from '@/components/RequireScreen';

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
                        <Route path="users" element={<AdminUsers />} />
                        <Route path="branches" element={<AdminBranches />} />
                        <Route path="customers" element={<AdminCustomers />} />
                        <Route path="products" element={<AdminProducts />} />
                        <Route path="price-list" element={<AdminPriceList />} />
                        <Route path="beat-plans" element={<AdminBeatPlanning />} />
                        <Route path="routes" element={<AdminRoutes />} />
                        <Route path="ar-ageing" element={<AdminARAgeing />} />
                        <Route path="collections" element={<AdminCollections />} />
                        <Route path="targets" element={<AdminTargets />} />
                        <Route path="assets" element={<AdminAssets />} />
                        <Route path="surveys" element={<AdminSurveys />} />
                        <Route path="notifications" element={<AdminNotifications />} />
                        <Route path="settings" element={<AdminSettings />} />
                        <Route path="audit" element={<AdminAuditLogs />} />
                        <Route path="bulk-import" element={<BulkImport />} />
                        <Route path="companies" element={<AdminCompanies />} />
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