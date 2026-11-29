-- ═══════════════════════════════════════════════════════════════════════════
-- Migration: 20261129000001_phase3_security_hardening.sql
-- Project: Mydan (ميدان) — Security & View Hardening for Phase 2A / 3.2 / 4.3
-- Fixes:
--   1. Replace permissive "tenant_isolation" FOR ALL policies on financial tables
--      with active-user, role-scoped SELECT/INSERT/UPDATE/DELETE policies.
--   2. Harden price_list RLS (separate SELECT vs admin-only WRITE + product ownership).
--   3. Fix vw_rep_performance (LEFT JOIN branches, accurate beat_plans count, company_id).
--   4. Harden create_collection_with_ledger & get_ar_ageing_summary SECURITY DEFINER RPCs
--      against inactive users, cross-tenant IDOR, and branch/region scope bypass.
--   5. Add confirm_collection_with_settlement RPC to link confirmed payments to AR ledger.
-- ═══════════════════════════════════════════════════════════════════════════

SET search_path = public, pg_temp;

-- ───────────────────────────────────────────────────────────────────────────
-- 1. Helper: get caller's active supervisor row attributes cleanly
-- ───────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_my_branch_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.branch_id
  FROM public.supervisors s
  WHERE s.user_id = (SELECT auth.uid())
    AND s.is_active = true
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.get_my_branch_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_branch_id() TO authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 2. Harden RLS on Financial Core Tables (routes, invoices, invoice_items,
--    customer_ledger, collections, ledger_settlements) + price_list
-- ───────────────────────────────────────────────────────────────────────────

-- ROUTES: company read for active users; admin/branch_manager write only
DROP POLICY IF EXISTS "tenant_isolation" ON public.routes;
DROP POLICY IF EXISTS "routes_company_select" ON public.routes;
DROP POLICY IF EXISTS "routes_admin_insert" ON public.routes;
DROP POLICY IF EXISTS "routes_admin_update" ON public.routes;
DROP POLICY IF EXISTS "routes_admin_delete" ON public.routes;

CREATE POLICY "routes_company_select" ON public.routes
  FOR SELECT TO authenticated
  USING (company_id = public.get_my_company_id());

CREATE POLICY "routes_admin_insert" ON public.routes
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND (
      branch_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.branches b
        WHERE b.id = branch_id AND b.company_id = public.get_my_company_id()
      )
    )
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND branch_id = public.get_my_branch_id()
      )
    )
  );

CREATE POLICY "routes_admin_update" ON public.routes
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND branch_id = public.get_my_branch_id()
      )
    )
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND (
      branch_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.branches b
        WHERE b.id = branch_id AND b.company_id = public.get_my_company_id()
      )
    )
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND branch_id = public.get_my_branch_id()
      )
    )
  );

CREATE POLICY "routes_admin_delete" ON public.routes
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND branch_id = public.get_my_branch_id()
      )
    )
  );

-- INVOICES: active company users read (scoped for supervisors/branch_managers), insert own or admin, admin update/delete
DROP POLICY IF EXISTS "tenant_isolation" ON public.invoices;
DROP POLICY IF EXISTS "invoices_scoped_select" ON public.invoices;
DROP POLICY IF EXISTS "invoices_scoped_insert" ON public.invoices;
DROP POLICY IF EXISTS "invoices_admin_update" ON public.invoices;
DROP POLICY IF EXISTS "invoices_admin_delete" ON public.invoices;

CREATE POLICY "invoices_scoped_select" ON public.invoices
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'senior_supervisor')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = invoices.supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id IS NOT NULL
            AND s.branch_id = public.get_my_branch_id()
        )
      )
    )
  );

CREATE POLICY "invoices_scoped_insert" ON public.invoices
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
    )
    AND EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.company_id = public.get_my_company_id()
    )
  );

CREATE POLICY "invoices_admin_update" ON public.invoices
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "invoices_admin_delete" ON public.invoices
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

-- INVOICE ITEMS: follow parent invoice access and restrict updates/deletes to admins
DROP POLICY IF EXISTS "tenant_isolation" ON public.invoice_items;
DROP POLICY IF EXISTS "invoice_items_scoped_select" ON public.invoice_items;
DROP POLICY IF EXISTS "invoice_items_scoped_insert" ON public.invoice_items;
DROP POLICY IF EXISTS "invoice_items_admin_update" ON public.invoice_items;
DROP POLICY IF EXISTS "invoice_items_admin_delete" ON public.invoice_items;

CREATE POLICY "invoice_items_scoped_select" ON public.invoice_items
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.company_id = public.get_my_company_id()
    )
  );

CREATE POLICY "invoice_items_scoped_insert" ON public.invoice_items
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.invoices i
      WHERE i.id = invoice_id
        AND i.company_id = public.get_my_company_id()
        AND (
          i.supervisor_id = public.get_my_supervisor_id()
          OR public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
        )
    )
  );

CREATE POLICY "invoice_items_admin_update" ON public.invoice_items
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "invoice_items_admin_delete" ON public.invoice_items
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

-- CUSTOMER LEDGER: scoped read; mutations restricted to admin roles or controlled RPCs
DROP POLICY IF EXISTS "tenant_isolation" ON public.customer_ledger;
DROP POLICY IF EXISTS "customer_ledger_scoped_select" ON public.customer_ledger;
DROP POLICY IF EXISTS "customer_ledger_admin_write" ON public.customer_ledger;
DROP POLICY IF EXISTS "customer_ledger_admin_update" ON public.customer_ledger;
DROP POLICY IF EXISTS "customer_ledger_admin_delete" ON public.customer_ledger;

CREATE POLICY "customer_ledger_scoped_select" ON public.customer_ledger
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'senior_supervisor')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = customer_ledger.supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id IS NOT NULL
            AND s.branch_id = public.get_my_branch_id()
        )
      )
    )
  );

CREATE POLICY "customer_ledger_admin_write" ON public.customer_ledger
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "customer_ledger_admin_update" ON public.customer_ledger
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "customer_ledger_admin_delete" ON public.customer_ledger
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

-- COLLECTIONS: scoped select; field/admin insert; admin update/delete
DROP POLICY IF EXISTS "tenant_isolation" ON public.collections;
DROP POLICY IF EXISTS "collections_scoped_select" ON public.collections;
DROP POLICY IF EXISTS "collections_scoped_insert" ON public.collections;
DROP POLICY IF EXISTS "collections_admin_update" ON public.collections;
DROP POLICY IF EXISTS "collections_admin_delete" ON public.collections;

CREATE POLICY "collections_scoped_select" ON public.collections
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'senior_supervisor')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = collections.supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id IS NOT NULL
            AND s.branch_id = public.get_my_branch_id()
        )
      )
    )
  );

CREATE POLICY "collections_scoped_insert" ON public.collections
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
    )
    AND EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = customer_id AND c.company_id = public.get_my_company_id()
    )
  );

CREATE POLICY "collections_admin_update" ON public.collections
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "collections_admin_delete" ON public.collections
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

-- LEDGER SETTLEMENTS: company read for active users; admin-only write
DROP POLICY IF EXISTS "tenant_isolation" ON public.ledger_settlements;
DROP POLICY IF EXISTS "ledger_settlements_scoped_select" ON public.ledger_settlements;
DROP POLICY IF EXISTS "ledger_settlements_admin_write" ON public.ledger_settlements;
DROP POLICY IF EXISTS "ledger_settlements_admin_update" ON public.ledger_settlements;
DROP POLICY IF EXISTS "ledger_settlements_admin_delete" ON public.ledger_settlements;

CREATE POLICY "ledger_settlements_scoped_select" ON public.ledger_settlements
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      supervisor_id = public.get_my_supervisor_id()
      OR public.get_my_role() IN ('admin', 'super_admin', 'senior_supervisor', 'branch_manager', 'manager')
    )
  );

CREATE POLICY "ledger_settlements_admin_write" ON public.ledger_settlements
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "ledger_settlements_admin_update" ON public.ledger_settlements
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

CREATE POLICY "ledger_settlements_admin_delete" ON public.ledger_settlements
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin')
  );

-- PRICE LIST: clean split between SELECT and admin-only INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "price_list_admin" ON public.price_list;
DROP POLICY IF EXISTS "price_list_admin_write" ON public.price_list;
DROP POLICY IF EXISTS "price_list_company_read" ON public.price_list;
DROP POLICY IF EXISTS "price_list_read" ON public.price_list;
DROP POLICY IF EXISTS "price_list_super_admin" ON public.price_list;
DROP POLICY IF EXISTS "price_list_tenant_admin" ON public.price_list;
DROP POLICY IF EXISTS "price_list_tenant_isolation" ON public.price_list;

CREATE POLICY "price_list_company_select" ON public.price_list
  FOR SELECT TO authenticated
  USING (company_id = public.get_my_company_id());

CREATE POLICY "price_list_admin_insert" ON public.price_list
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.company_id = public.get_my_company_id()
    )
  );

CREATE POLICY "price_list_admin_update" ON public.price_list
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.company_id = public.get_my_company_id()
    )
  );

CREATE POLICY "price_list_admin_delete" ON public.price_list
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND public.get_my_role() IN ('admin', 'super_admin', 'branch_manager', 'manager')
  );

-- ───────────────────────────────────────────────────────────────────────────
-- 3. Fix vw_rep_performance (LEFT JOIN branches, customer_ids_ordered count,
--    strict company_id joins & expose s.company_id)
-- ───────────────────────────────────────────────────────────────────────────
DROP VIEW IF EXISTS public.vw_rep_performance;
CREATE VIEW public.vw_rep_performance
WITH (security_invoker = true)
AS
WITH monthly_visits AS (
  SELECT
    company_id,
    supervisor_id,
    DATE_TRUNC('month', visit_date)                                    AS month,
    COUNT(*)                                                           AS actual_visits,
    COUNT(CASE WHEN visit_outcome = 'متعامل' THEN 1 END)              AS positive_visits
  FROM public.visits
  WHERE supervisor_id IS NOT NULL
  GROUP BY company_id, supervisor_id, DATE_TRUNC('month', visit_date)
),
monthly_plans AS (
  SELECT
    company_id,
    supervisor_id,
    DATE_TRUNC('month', plan_date)                                     AS month,
    COALESCE(SUM(
      GREATEST(
        COALESCE(cardinality(customer_ids_ordered), 0),
        CASE WHEN customer_id IS NOT NULL THEN 1 ELSE 0 END
      )
    ), 0)                                                              AS planned_visits
  FROM public.beat_plans
  WHERE supervisor_id IS NOT NULL
  GROUP BY company_id, supervisor_id, DATE_TRUNC('month', plan_date)
),
monthly_sales AS (
  SELECT
    company_id,
    supervisor_id,
    DATE_TRUNC('month', invoice_date)                                  AS month,
    SUM(net_total)                                                     AS net_sales
  FROM public.invoices
  WHERE invoice_type = 1
    AND status != 'cancelled'
  GROUP BY company_id, supervisor_id, DATE_TRUNC('month', invoice_date)
)
SELECT
  s.company_id,
  s.id                                                                 AS supervisor_id,
  s.full_name,
  s.supervisor_code,
  b.name                                                               AS branch_name,
  mv.month,
  COALESCE(mv.actual_visits, 0)                                        AS actual_visits,
  COALESCE(mp.planned_visits, 0)                                       AS planned_visits,
  COALESCE(mv.positive_visits, 0)                                      AS positive_visits,
  ROUND(
    COALESCE(mv.actual_visits, 0)::numeric / NULLIF(COALESCE(mp.planned_visits, 0), 0) * 100, 2
  )                                                                    AS coverage_pct,
  ROUND(
    COALESCE(mv.positive_visits, 0)::numeric / NULLIF(mv.actual_visits, 0) * 100, 2
  )                                                                    AS strike_rate_pct,
  COALESCE(ms.net_sales, 0)                                            AS net_sales,
  ROUND(
    COALESCE(ms.net_sales, 0) / NULLIF(mv.positive_visits, 0), 2
  )                                                                    AS drop_size
FROM public.supervisors          s
LEFT JOIN public.branches        b   ON s.branch_id = b.id AND b.company_id = s.company_id
LEFT JOIN monthly_visits         mv  ON mv.supervisor_id = s.id AND mv.company_id = s.company_id
LEFT JOIN monthly_plans          mp  ON mp.supervisor_id = s.id AND mp.company_id = s.company_id AND mp.month = mv.month
LEFT JOIN monthly_sales          ms  ON ms.supervisor_id = s.id AND ms.company_id = s.company_id AND ms.month = mv.month
WHERE s.is_active = true;

REVOKE ALL ON public.vw_rep_performance FROM PUBLIC;
GRANT SELECT ON public.vw_rep_performance TO authenticated, service_role;

-- ───────────────────────────────────────────────────────────────────────────
-- 4. Harden create_collection_with_ledger (active user, role & tenant IDOR checks)
-- ───────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.create_collection_with_ledger(
  p_collection_no   text,
  p_invoice_id      uuid    DEFAULT NULL,
  p_customer_id     uuid    DEFAULT NULL,
  p_supervisor_id   uuid    DEFAULT NULL,
  p_payment_type    smallint DEFAULT 1,
  p_amount          numeric DEFAULT 0,
  p_cheque_no       text    DEFAULT NULL,
  p_cheque_bank     text    DEFAULT NULL,
  p_cheque_date     date    DEFAULT NULL,
  p_collection_date date    DEFAULT CURRENT_DATE,
  p_notes           text    DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller      RECORD;
  v_coll_id     uuid;
  v_sup_branch  uuid;
BEGIN
  SELECT id, company_id, role, branch_id
  INTO v_caller
  FROM public.supervisors
  WHERE user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;

  IF v_caller.company_id IS NULL THEN
    RAISE EXCEPTION 'غير مصرح لك بهذه العملية';
  END IF;

  IF v_caller.role NOT IN ('admin', 'super_admin', 'branch_manager', 'manager', 'supervisor') THEN
    RAISE EXCEPTION 'غير مصرح لك بتسجيل التحصيلات';
  END IF;

  IF v_caller.role = 'supervisor' AND p_supervisor_id IS DISTINCT FROM v_caller.id THEN
    RAISE EXCEPTION 'غير مصرح لك بتسجيل تحصيل لمشرف آخر';
  END IF;

  IF NULLIF(BTRIM(COALESCE(p_collection_no, '')), '') IS NULL THEN
    RAISE EXCEPTION 'رقم التحصيل مطلوب';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'المبلغ يجب أن يكون أكبر من صفر';
  END IF;

  IF p_payment_type NOT IN (1, 2, 3) THEN
    RAISE EXCEPTION 'نوع الدفع غير صالح';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.customers c
    WHERE c.id = p_customer_id AND c.company_id = v_caller.company_id
  ) THEN
    RAISE EXCEPTION 'العميل غير تابع لهذه الشركة أو غير موجود';
  END IF;

  SELECT s.branch_id INTO v_sup_branch
  FROM public.supervisors s
  WHERE s.id = p_supervisor_id AND s.company_id = v_caller.company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'المشرف غير تابع لهذه الشركة أو غير موجود';
  END IF;

  IF v_caller.role IN ('branch_manager', 'manager')
     AND v_caller.branch_id IS NOT NULL
     AND v_sup_branch IS DISTINCT FROM v_caller.branch_id THEN
    RAISE EXCEPTION 'غير مصرح لك بتسجيل تحصيل لفرع آخر';
  END IF;

  IF p_invoice_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.invoices i
    WHERE i.id = p_invoice_id
      AND i.company_id = v_caller.company_id
      AND i.customer_id = p_customer_id
  ) THEN
    RAISE EXCEPTION 'الفاتورة غير مرتبطة بهذا العميل أو هذه الشركة';
  END IF;

  INSERT INTO public.collections (
    company_id, collection_no, invoice_id, customer_id, supervisor_id,
    payment_type, amount, cheque_no, cheque_bank, cheque_date,
    collection_date, status, notes
  ) VALUES (
    v_caller.company_id, BTRIM(p_collection_no), p_invoice_id, p_customer_id, p_supervisor_id,
    p_payment_type, p_amount, p_cheque_no, p_cheque_bank, p_cheque_date,
    COALESCE(p_collection_date, CURRENT_DATE), 'pending', p_notes
  )
  RETURNING id INTO v_coll_id;

  INSERT INTO public.customer_ledger (
    company_id, customer_id, trans_type, ref_id, ref_table,
    amount, settled_amount, trx_date, due_date, supervisor_id
  ) VALUES (
    v_caller.company_id, p_customer_id, 2, v_coll_id::text, 'collections',
    p_amount, 0, COALESCE(p_collection_date, CURRENT_DATE), NULL, p_supervisor_id
  );

  RETURN v_coll_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_collection_with_ledger(text, uuid, uuid, uuid, smallint, numeric, text, text, date, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_collection_with_ledger(text, uuid, uuid, uuid, smallint, numeric, text, text, date, date, text) TO authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 5. Confirm collection + apply settlement to invoice ledger cleanly
-- ───────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.confirm_collection_with_settlement(
  p_collection_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller      RECORD;
  v_coll        RECORD;
  v_pay_ledger  uuid;
  v_inv_ledger  RECORD;
  v_to_apply    numeric;
BEGIN
  SELECT id, company_id, role, branch_id
  INTO v_caller
  FROM public.supervisors
  WHERE user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;

  IF v_caller.company_id IS NULL OR v_caller.role NOT IN ('admin', 'super_admin', 'branch_manager', 'manager') THEN
    RAISE EXCEPTION 'غير مصرح لك بتأكيد التحصيلات';
  END IF;

  SELECT c.*
  INTO v_coll
  FROM public.collections c
  WHERE c.id = p_collection_id
    AND c.company_id = v_caller.company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'سند التحصيل غير موجود';
  END IF;

  IF v_caller.role IN ('branch_manager', 'manager') THEN
    IF v_caller.branch_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.supervisors s
      WHERE s.id = v_coll.supervisor_id
        AND s.company_id = v_caller.company_id
        AND s.branch_id = v_caller.branch_id
    ) THEN
      RAISE EXCEPTION 'غير مصرح لك بتأكيد تحصيل لفرع آخر';
    END IF;
  END IF;

  IF v_coll.status = 'confirmed' THEN
    RETURN true;
  END IF;

  IF v_coll.status != 'pending' THEN
    RAISE EXCEPTION 'لا يمكن تأكيد تحصيل بحالة غير معلقة';
  END IF;

  UPDATE public.collections
  SET status = 'confirmed'
  WHERE id = v_coll.id AND company_id = v_caller.company_id;

  IF v_coll.invoice_id IS NOT NULL THEN
    SELECT id INTO v_pay_ledger
    FROM public.customer_ledger
    WHERE company_id = v_caller.company_id
      AND ref_table = 'collections'
      AND ref_id = v_coll.id::text
      AND trans_type = 2
    LIMIT 1;

    SELECT id, amount, settled_amount
    INTO v_inv_ledger
    FROM public.customer_ledger
    WHERE company_id = v_caller.company_id
      AND ref_table = 'invoices'
      AND ref_id = v_coll.invoice_id::text
      AND trans_type IN (1, 4)
    LIMIT 1
    FOR UPDATE;

    IF v_inv_ledger.id IS NOT NULL AND v_pay_ledger IS NOT NULL THEN
      v_to_apply := LEAST(v_coll.amount, GREATEST(0, v_inv_ledger.amount - v_inv_ledger.settled_amount));
      IF v_to_apply > 0 THEN
        UPDATE public.customer_ledger
        SET settled_amount = settled_amount + v_to_apply
        WHERE id = v_inv_ledger.id;

        UPDATE public.customer_ledger
        SET settled_amount = settled_amount + v_to_apply
        WHERE id = v_pay_ledger;

        INSERT INTO public.ledger_settlements (
          company_id, source_type, source_id, target_type, target_id,
          settled_amount, supervisor_id, is_closed
        ) VALUES (
          v_caller.company_id, 1, v_inv_ledger.id, 2, v_pay_ledger,
          v_to_apply, v_coll.supervisor_id, (v_inv_ledger.settled_amount + v_to_apply >= v_inv_ledger.amount)
        );
      END IF;
    END IF;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_collection_with_settlement(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_collection_with_settlement(uuid) TO authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 6. Harden get_ar_ageing_summary (active check, admin-panel role guard,
--    automatic branch_manager branch lock & senior_supervisor region lock)
-- ───────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_ar_ageing_summary(
  p_supervisor_id uuid DEFAULT NULL,
  p_branch_name   text DEFAULT NULL
)
RETURNS TABLE(aging_bucket text, record_count bigint, total_outstanding numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller      RECORD;
  v_branch_name text;
  v_region_id   uuid;
BEGIN
  SELECT id, company_id, role, branch_id
  INTO v_caller
  FROM public.supervisors
  WHERE user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;

  IF v_caller.company_id IS NULL
     OR v_caller.role NOT IN ('admin', 'super_admin', 'branch_manager', 'manager', 'senior_supervisor') THEN
    RAISE EXCEPTION 'غير مصرح لك بعرض ملخص الذمم';
  END IF;

  IF v_caller.role IN ('branch_manager', 'manager') THEN
    IF v_caller.branch_id IS NULL THEN
      RETURN;
    END IF;
    SELECT b.name INTO v_branch_name
    FROM public.branches b
    WHERE b.id = v_caller.branch_id AND b.company_id = v_caller.company_id;
    IF v_branch_name IS NULL THEN
      RETURN;
    END IF;
  ELSIF v_caller.role = 'senior_supervisor' THEN
    IF v_caller.branch_id IS NULL THEN
      RETURN;
    END IF;
    SELECT b.region_id, b.name INTO v_region_id, v_branch_name
    FROM public.branches b
    WHERE b.id = v_caller.branch_id AND b.company_id = v_caller.company_id;
    IF v_region_id IS NOT NULL THEN
      v_branch_name := NULL; -- regional manager sees all branches in their region
    ELSIF v_branch_name IS NULL THEN
      RETURN;
    END IF;
  END IF;

  RETURN QUERY
  SELECT
    v.aging_bucket,
    COUNT(*)         AS record_count,
    SUM(v.outstanding) AS total_outstanding
  FROM public.vw_customer_aging v
  WHERE v.company_id = v_caller.company_id
    AND (p_supervisor_id IS NULL OR v.supervisor_id = p_supervisor_id)
    AND (
      CASE
        WHEN v_branch_name IS NOT NULL THEN v.branch_name = v_branch_name
        WHEN p_branch_name IS NOT NULL THEN v.branch_name = p_branch_name
        ELSE true
      END
    )
    AND (
      v_region_id IS NULL
      OR v.branch_name IN (
        SELECT b2.name FROM public.branches b2
        WHERE b2.company_id = v_caller.company_id AND b2.region_id = v_region_id
      )
    )
  GROUP BY v.aging_bucket;
END;
$$;

REVOKE ALL ON FUNCTION public.get_ar_ageing_summary(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_ar_ageing_summary(uuid, text) TO authenticated;

-- ───────────────────────────────────────────────────────────────────────────
-- 6. Harden beat_plans RLS (replace permissive TO PUBLIC company-wide ALL)
-- ───────────────────────────────────────────────────────────────────────────
ALTER TABLE IF EXISTS public.beat_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "beat_plans_own" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_insert" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_read" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_scoped_select" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_scoped_insert" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_scoped_update" ON public.beat_plans;
DROP POLICY IF EXISTS "beat_plans_scoped_delete" ON public.beat_plans;

CREATE POLICY "beat_plans_scoped_select" ON public.beat_plans
  FOR SELECT TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      public.get_my_role() IN ('admin', 'super_admin', 'senior_supervisor', 'branch_manager', 'manager')
      OR supervisor_id = public.get_my_supervisor_id()
    )
  );

CREATE POLICY "beat_plans_scoped_insert" ON public.beat_plans
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.supervisors s
      WHERE s.id = supervisor_id AND s.company_id = public.get_my_company_id()
    )
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id = public.get_my_branch_id()
        )
      )
      OR supervisor_id = public.get_my_supervisor_id()
    )
  );

CREATE POLICY "beat_plans_scoped_update" ON public.beat_plans
  FOR UPDATE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = beat_plans.supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id = public.get_my_branch_id()
        )
      )
      OR supervisor_id = public.get_my_supervisor_id()
    )
  )
  WITH CHECK (
    company_id = public.get_my_company_id()
    AND EXISTS (
      SELECT 1 FROM public.supervisors s
      WHERE s.id = supervisor_id AND s.company_id = public.get_my_company_id()
    )
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id = public.get_my_branch_id()
        )
      )
      OR supervisor_id = public.get_my_supervisor_id()
    )
  );

CREATE POLICY "beat_plans_scoped_delete" ON public.beat_plans
  FOR DELETE TO authenticated
  USING (
    company_id = public.get_my_company_id()
    AND (
      public.get_my_role() IN ('admin', 'super_admin')
      OR (
        public.get_my_role() IN ('branch_manager', 'manager')
        AND public.get_my_branch_id() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.supervisors s
          WHERE s.id = beat_plans.supervisor_id
            AND s.company_id = public.get_my_company_id()
            AND s.branch_id = public.get_my_branch_id()
        )
      )
      OR supervisor_id = public.get_my_supervisor_id()
    )
  );
