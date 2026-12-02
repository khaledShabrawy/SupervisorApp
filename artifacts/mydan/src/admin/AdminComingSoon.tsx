import { Link } from 'react-router-dom';
import { Clock, CheckCircle2, ArrowRight } from '@/components/Icons';
import { t } from '@/i18n';

export interface AdminComingSoonProps {
  moduleName: string;
  moduleEn: string;
  description: string;
  plannedFeatures: readonly string[];
  phaseLabel?: string;
}

export default function AdminComingSoon({
  moduleName,
  moduleEn,
  description,
  plannedFeatures,
  phaseLabel,
}: AdminComingSoonProps) {
  return (
    <section
      aria-label={t(moduleName)}
      style={{
        maxWidth: 760,
        margin: '16px auto',
        background: '#FFFFFF',
        border: '1px solid #CBD5E1',
        borderInlineStart: '4px solid #D97706',
        borderRadius: 10,
        padding: '24px 28px',
        color: '#0F172A',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBlockEnd: 14,
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              color: '#B45309',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBlockEnd: 8,
            }}
          >
            <Clock size={13} />
            {phaseLabel ? t(phaseLabel) : t('قيد التطوير — المرحلة القادمة')}
          </span>
          <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0F172A' }}>
            {t(moduleName)}
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.8125rem', color: '#64748B' }} dir="ltr">
            {moduleEn}
          </p>
        </div>
      </div>

      <p style={{ margin: '0 0 18px', fontSize: '0.9375rem', lineHeight: 1.65, color: '#334155' }}>
        {t(description)}
      </p>

      <div
        style={{
          background: '#F8FAFC',
          border: '1px solid #E2E8F0',
          borderRadius: 8,
          padding: '14px 16px',
          marginBlockEnd: 20,
        }}
      >
        <h2
          style={{
            margin: '0 0 10px',
            fontSize: '0.8125rem',
            fontWeight: 700,
            color: '#475569',
          }}
        >
          {t('نطاق الوحدة المخطط تنفيذه (SalesBuzz Parity)')}
        </h2>
        <ul
          style={{
            margin: 0,
            paddingInlineStart: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 8,
          }}
        >
          {plannedFeatures.map((feat) => (
            <li
              key={feat}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.85rem',
                color: '#1E293B',
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 6,
                padding: '8px 10px',
              }}
            >
              <CheckCircle2 size={15} style={{ color: '#0284C7', flexShrink: 0 }} />
              <span>{t(feat)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Link
          to="/admin"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 16px',
            borderRadius: 8,
            background: '#1A56DB',
            color: '#FFFFFF',
            textDecoration: 'none',
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <ArrowRight size={15} />
          <span>{t('العودة للوحة القيادة')}</span>
        </Link>
      </div>
    </section>
  );
}
