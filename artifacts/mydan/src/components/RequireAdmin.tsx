import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { canAccessAdminRole, type AdminMinRole } from '@/lib/policy';
import { ShieldAlert } from '@/components/Icons';
import EmptyState from '@/components/EmptyState';
import { t } from '@/i18n';

interface Props {
  minRole: AdminMinRole;
  children: ReactNode;
}

/**
 * Route-level authorization gate for sensitive Back Office routes.
 * Fails closed whenever the user's role does not meet the required minimum tier.
 */
export function RequireAdmin({ minRole, children }: Props) {
  const { supervisor, isLoading } = useAuth();
  const navigate = useNavigate();
  if (isLoading) return null;

  if (!canAccessAdminRole(supervisor, minRole)) {
    return (
      <div style={{ paddingBlock: 32 }}>
        <EmptyState
          icon={<ShieldAlert />}
          title={t('غير مصرح لك بالوصول إلى هذه الصفحة')}
          text={
            minRole === 'super_admin'
              ? t('هذه الصفحة مخصصة لمسؤول المنصة الرئيسي فقط.')
              : t('هذه الصفحة مخصصة لمدراء النظام والفروع فقط.')
          }
          action={{ label: t('العودة للوحة القيادة'), onClick: () => navigate('/admin') }}
        />
      </div>
    );
  }

  return <>{children}</>;
}
