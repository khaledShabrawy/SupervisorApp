import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  ClipboardList,
  GraduationCap,
  MapPin,
  Plus,
  Route,
  ScanSearch,
  Store,
  Target as TargetIcon,
} from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { useRealtime } from '@/hooks/useRealtime';
import { canAdmin } from '@/lib/policy';
import { useScreenAllowed } from '@/lib/permissions';
import { useScreenDashboard } from '@/lib/screen-data';
import { KPICard } from '@/components/KPICard';
import EmptyState from '@/components/EmptyState';
import { ErrorState } from '@/components/States';
import { PageTitle } from '@/components/Layout';
import { fmtDate, num, todayStr } from '@/lib/format';
import { useRefetch } from '@/screens/shared';
import { t } from '@/i18n';
import { AttendanceWidget } from '../components/AttendanceWidget';
import { RecentVisitItem } from '../components/RecentVisitItem';

export default function DashboardScreen() {
  const nav = useNavigate();
  const { supervisor } = useAuth();
  const settings = useAppSettings();
  const q = useScreenDashboard();
  const d = q.data;
  const L = q.isPending;
  const admin = canAdmin(supervisor);
  const fieldSurveyAllowed = useScreenAllowed('field_survey');
  const newVisitAllowed = useScreenAllowed('new_visit');
  const shelfAuditAllowed = useScreenAllowed('shelf_audit');
  const beatPlanAllowed = useScreenAllowed('beat_plan');
  const reportsAllowed = useScreenAllowed('my_reports');
  const retry = useRefetch(q.refetch);

  useRealtime(
    'visits',
    supervisor
      ? admin
        ? `company_id=eq.${supervisor.company_id}`
        : `supervisor_id=eq.${supervisor.id}`
      : undefined,
    retry
  );

  const go = useCallback((p: string) => nav(p), [nav]);
  const goNew = useCallback(() => nav('/visits/new'), [nav]);
  const open = useCallback((id: string) => nav(`/visits/${id}`), [nav]);
  const recent = useMemo(() => d?.recent.slice(0, 5) ?? [], [d?.recent]);

  return (
    <div className="page" aria-label={settings.app_name} data-role={supervisor?.role}>
      <PageTitle>
        {settings.app_name}
        <span className="muted" style={{ fontSize: 14, fontWeight: 400 }}>
          {' '}
          · {fmtDate(todayStr())}
        </span>
      </PageTitle>

      {q.isError ? (
        <ErrorState error={q.error} onRetry={retry} />
      ) : (
        <>
          <AttendanceWidget />
          <div className="s-kpis">
            <KPICard icon={<MapPin size={16} />} title={t('زيارات اليوم')} value={d && num(d.visits)} loading={L} color="#1A56DB" />
            <KPICard
              icon={<Camera size={16} />}
              title={t('مراجعات الرف')}
              value={d && num(d.audits)}
              loading={L}
              color="#0369A1"
            />
            <KPICard
              icon={<TargetIcon size={16} />}
              title={t('نسبة الهدف%')}
              value={d && `${num(Math.round(d.visitsProgress))}%`}
              loading={L}
              color="var(--color-success)"
            />
          </div>

          {/* ── Module 1: Field Operations (Salesbuzz HH Core) ── */}
          <section className="mod-section" aria-label={t('وحدة الميدان والزيارات')}>
            <div className="mod-head">
              <span>{t('وحدة الميدان والزيارات')}</span>
            </div>
            <div className="mod-grid">
              {newVisitAllowed && (
                <button
                  type="button"
                  className="mod-tile mod-tile-primary"
                  style={{ ['--mc' as string]: '#1A56DB' }}
                  onClick={() => go('/visits/new')}
                  data-testid="button-new-visit"
                >
                  <span className="mod-tile__ic"><Plus size={20} /></span>
                  <span className="mod-tile__body">
                    <span className="mod-tile__title">{t('زيارة جديدة')}</span>
                    <span className="mod-tile__sub">{t('تسجيل حضور GPS وبدء المهام')}</span>
                  </span>
                </button>
              )}
              {beatPlanAllowed && (
                <button
                  type="button"
                  className="mod-tile"
                  style={{ ['--mc' as string]: '#0369A1' }}
                  onClick={() => go('/beat-plan')}
                >
                  <span className="mod-tile__ic"><Route size={20} /></span>
                  <span className="mod-tile__body">
                    <span className="mod-tile__title">{t('خطة الزيارات')}</span>
                    <span className="mod-tile__sub">{t('مسار اليوم وترتيب العملاء')}</span>
                  </span>
                </button>
              )}
              <button
                type="button"
                className="mod-tile"
                style={{ ['--mc' as string]: '#0F766E' }}
                onClick={() => go('/visits')}
              >
                <span className="mod-tile__ic"><ClipboardList size={20} /></span>
                <span className="mod-tile__body">
                  <span className="mod-tile__title">{t('سجل الزيارات')}</span>
                  <span className="mod-tile__sub">{t('متابعة وتفاصيل الزيارات')}</span>
                </span>
              </button>
              <button
                type="button"
                className="mod-tile"
                style={{ ['--mc' as string]: '#1E40AF' }}
                onClick={() => go('/customers')}
              >
                <span className="mod-tile__ic"><Store size={20} /></span>
                <span className="mod-tile__body">
                  <span className="mod-tile__title">{t('العملاء والمنافذ')}</span>
                  <span className="mod-tile__sub">{t('بطاقات العملاء والمواقع')}</span>
                </span>
              </button>
            </div>
          </section>

          {/* ── Module 2: Commercial Intelligence & Shelf Execution ── */}
          {(shelfAuditAllowed || fieldSurveyAllowed) && (
            <section className="mod-section" aria-label={t('وحدة الذكاء التجاري والرف')}>
              <div className="mod-head">
                <span>{t('وحدة الذكاء التجاري والرف')}</span>
              </div>
              <div className="mod-grid">
                {shelfAuditAllowed && (
                  <button
                    type="button"
                    className="mod-tile"
                    style={{ ['--mc' as string]: '#0369A1' }}
                    onClick={() => go('/shelf-audit')}
                  >
                    <span className="mod-tile__ic"><Camera size={20} /></span>
                    <span className="mod-tile__body">
                      <span className="mod-tile__title">{t('مراجعة الرف')}</span>
                      <span className="mod-tile__sub">{t('تحليل الصور ونسبة الظهور')}</span>
                    </span>
                  </button>
                )}
                {fieldSurveyAllowed && (
                  <button
                    type="button"
                    className="mod-tile"
                    style={{ ['--mc' as string]: '#108981' }}
                    onClick={() => go('/field-survey')}
                  >
                    <span className="mod-tile__ic"><ScanSearch size={20} /></span>
                    <span className="mod-tile__body">
                      <span className="mod-tile__title">{t('مسح ميداني')}</span>
                      <span className="mod-tile__sub">{t('الاستبيانات واستكشاف السوق')}</span>
                    </span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* ── Module 3: Performance & Capability ── */}
          <section className="mod-section" aria-label={t('وحدة الأداء والتطوير')}>
            <div className="mod-head">
              <span>{t('وحدة الأداء والتطوير')}</span>
            </div>
            <div className="mod-grid">
              {reportsAllowed && (
                <button
                  type="button"
                  className="mod-tile"
                  style={{ ['--mc' as string]: '#0F172A' }}
                  onClick={() => go('/targets')}
                >
                  <span className="mod-tile__ic"><TargetIcon size={20} /></span>
                  <span className="mod-tile__body">
                    <span className="mod-tile__title">{t('الأهداف والتقارير')}</span>
                    <span className="mod-tile__sub">{t('إنجاز المستهدف الشهري')}</span>
                  </span>
                </button>
              )}
              <button
                type="button"
                className="mod-tile"
                style={{ ['--mc' as string]: '#1A56DB' }}
                onClick={() => go('/training')}
              >
                <span className="mod-tile__ic"><GraduationCap size={20} /></span>
                <span className="mod-tile__body">
                  <span className="mod-tile__title">{t('أكاديمية التدريب')}</span>
                  <span className="mod-tile__sub">{t('المسارات التدريبية والمحاكاة')}</span>
                </span>
              </button>
            </div>
          </section>

          <PageTitle>{t('آخر الزيارات')}</PageTitle>
          {L ? (
            <div className="skel" style={{ height: 70 }} />
          ) : d!.recent.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<ClipboardList />}
                title={t('لا توجد زيارات بعد')}
                action={newVisitAllowed ? { label: t('بدء زيارة'), onClick: goNew } : undefined}
              />
            </div>
          ) : (
            recent.map((v) => <RecentVisitItem key={v.id} v={v} onOpen={open} />)
          )}
        </>
      )}
    </div>
  );
}
