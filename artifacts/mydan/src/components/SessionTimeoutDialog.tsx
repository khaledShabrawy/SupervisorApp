import { useDialogFocus } from '@/hooks/useDialogFocus';
import { t } from '@/i18n';

interface SessionTimeoutDialogProps {
  secondsLeft: number | null;
  onContinue: () => void;
  onSignOutNow: () => void;
}

/** Accessible pre-logout countdown warning rendered over any active route. */
export function SessionTimeoutDialog({
  secondsLeft,
  onContinue,
  onSignOutNow,
}: SessionTimeoutDialogProps) {
  const open = secondsLeft !== null && secondsLeft > 0;
  const dialogRef = useDialogFocus(open, onContinue);

  if (!open) return null;

  return (
    <div className="sheet-bg">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="sheet"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-timeout-title"
        aria-describedby="session-timeout-desc"
        style={{ paddingBottom: 'calc(16px + var(--sab, 0px))' }}
      >
        <h2
          id="session-timeout-title"
          style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700 }}
        >
          {t('تنبيه انتهاء الجلسة')}
        </h2>
        <p
          id="session-timeout-desc"
          style={{ margin: '0 0 20px', fontSize: 14, lineHeight: 1.6, color: 'var(--ink-2)' }}
        >
          {t('لم يتم رصد أي نشاط مؤخراً. سيتم تسجيل خروجك تلقائياً خلال {seconds} ثانية للحفاظ على أمان حسابك.', {
            seconds: secondsLeft,
          })}
        </p>
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="btn ghost grow" onClick={onSignOutNow}>
            {t('تسجيل الخروج الآن')}
          </button>
          <button type="button" className="btn grow" onClick={onContinue}>
            {t('متابعة الجلسة')}
          </button>
        </div>
      </div>
    </div>
  );
}
