-- ==============================================================================
-- MYDAN MIGRATION 26: Fix Notifications Table Grants & Admin/Manager RLS
-- Fixes "permission denied for table notifications" when admins/managers send
-- broadcast alerts or mark operational alerts as read.
-- Safe to run multiple times (Idempotent).
-- ==============================================================================

BEGIN;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notifications TO authenticated;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_admin_insert" ON public.notifications;
CREATE POLICY "notifications_admin_insert" ON public.notifications
FOR INSERT TO authenticated
WITH CHECK (
  company_id = get_my_company_id()
  AND get_my_role() IN ('admin', 'super_admin', 'manager', 'branch_manager')
  AND EXISTS (
    SELECT 1 FROM public.supervisors s
    WHERE s.id = notifications.supervisor_id
      AND s.company_id = notifications.company_id
  )
);

DROP POLICY IF EXISTS "notifications_admin_update" ON public.notifications;
CREATE POLICY "notifications_admin_update" ON public.notifications
FOR UPDATE TO authenticated
USING (
  company_id = get_my_company_id()
  AND (
    supervisor_id = get_my_supervisor_id()
    OR get_my_role() IN ('admin', 'super_admin', 'manager', 'branch_manager')
  )
)
WITH CHECK (
  company_id = get_my_company_id()
  AND (
    supervisor_id = get_my_supervisor_id()
    OR get_my_role() IN ('admin', 'super_admin', 'manager', 'branch_manager')
  )
);

COMMIT;
