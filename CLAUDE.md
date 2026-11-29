CLAUDE.md — Mydan SFA Platform
Project: Mydan (ميدان) | Supabase Ref: ywdlrrdkjbtpfgacuuoy
Product Goal: Build & sell a Salesbuzz-compatible SFA to small FMCG companies
1. System Overview
Property	Value
Product	ميدان (Mydan v1.0) — Enterprise FMCG Field Force Automation & Shelf Intelligence
Tech Stack	React 18, TypeScript, Vite, Tailwind CSS, Supabase (PostgreSQL 17.11, Auth, Realtime, Storage, Edge Functions)
Production URL	https://mydan.digityoucan.com (Cloudflare Pages) — ONLY this domain, never replit.app
Database State	24 ACTIVE base tables with RLS + 5 Power BI Views + 6 Analytical Views
Frontend Progress	React PWA (~85% complete) — 9 Mobile Screens + Standalone Web Admin
AI Vision Engine	Supabase Edge Function analyze-shelf (v2) → Claude Vision API (Sonnet 4.6)
Design Language	Arabic RTL, Cairo Font

Design Tokens:

Primary: #1A56DB | Success: #108981 | Danger: #EF4444 | Warning: #F59E0B | Background: #F8FAFC
2. Hard Security Guardrails (Non-Negotiable)
Client Credential Boundary: Frontend MUST ONLY use VITE_SUPABASE_ANON_KEY. NEVER embed service_role or secret keys in client bundles.
Fail-Closed Authorization: If supervisor_permissions fails to load → deny access immediately with Arabic warning.
No Direct LLM Calls from Frontend: Image audits route ONLY through /functions/v1/analyze-shelf.
Phase 0 Security:
Supervisors update ONLY full_name and phone via client. Role, company_id, and is_active are locked.
Tenant isolation enforced on app_settings and price_list via company_id.
All security definer functions: pinned search_path = public, pg_temp.
Freeze RTM Intelligence Tables: Tables territories, routes, sales_facts, customer_actions etc. are NOT in live DB. Never query or invent them in v1.0.
No Destructive Refactoring: Do not rewrite functioning screens or modify package.json library versions. Modify only the specific target file.
Email & User Lifecycle: Real mailboxes required (Gmail, Outlook). No auto-confirm. Provisioning via future Admin Control.
3. Live Database Contract (24 Tables)

Query ONLY these exact tables and columns:

A. Administration & FMCG Core
companies: id, name, name_en, logo_url, primary_color, secondary_color, industry, country, city, license_key, license_type, max_supervisors, is_active, expires_at
app_settings: id, company_id, app_name, app_name_en, app_tagline, logo_url, favicon_url, primary_color, success_color, danger_color, background_color, geofence_radius_m, visit_types, target_brand_name, competitor_brands, ai_audit_enabled, whatsapp_number
supervisors: id, user_id, company_id, branch_id, full_name, phone, branch, role ('supervisor', 'senior_supervisor', 'branch_manager', 'admin', 'super_admin'), is_active
supervisor_permissions: id, company_id, supervisor_id, screen_key, is_enabled
branches: id, company_id, name, region, manager_id, latitude, longitude, is_active
customers: id, company_id, supervisor_id, name, type, customer_type, owner_name, phone, address, latitude, longitude, branch, created_by, is_active
products: id, company_id, name, category, sku_code, image_url, is_active
price_list: id, company_id, product_id, customer_type, unit_price, min_quantity, valid_from, valid_to, is_active
B. Execution, Visits & Attendance
visits: id, company_id, supervisor_id, customer_id, visit_date, visit_outcome ('متعامل', 'غير متعامل', 'غير موجود'), check_in_time, check_out_time, latitude, longitude, geo_distance, on_beat, status, notes
visit_tasks: id, company_id, visit_id, task_type ('shelf_audit', 'competitor_check', 'order', 'survey', 'other'), title_ar, is_completed, is_mandatory, order_num, completed_at
beat_plans: id, company_id, supervisor_id, customer_id, plan_date, day_of_week, customer_ids_ordered (UUID[]), total_distance_km, status
attendance: id, company_id, supervisor_id, attendance_date, check_in_time, check_out_time, check_in_lat, check_in_lng, selfie_url, notes
C. Commercial, Audits & Targets
shelf_audit: id, company_id, visit_id, supervisor_id, product_id, photo_url, audit_score, audit_summary_ar, ai_detailed_report (JSONB), status, is_present, quantity
competitor_products: id, company_id, visit_id, brand_name, product_name, quantity, photo_url, notes
orders: id, company_id, visit_id, supervisor_id, customer_id, product_id, quantity, unit_price, total_price, status, notes
targets: id, company_id, supervisor_id, target_date, month, year, visits_target, audit_target, orders_target, actual_visits, actual_audits, actual_orders
planograms: id, company_id, category, image_url, description, is_active
D. Governance & Asset Management
surveys: id, company_id, title, questions (JSONB), target_customer_type, is_mandatory, is_active, valid_from, valid_to
survey_responses: id, company_id, survey_id, visit_id, supervisor_id, answers (JSONB), submitted_at
notifications: id, company_id, supervisor_id, type ('ai_result', 'target_alert', 'admin_message', 'system'), title_ar, body_ar, action_url, is_read
audit_logs: id, company_id, table_name, action ('INSERT', 'UPDATE', 'DELETE'), performed_by, old_data (JSONB), new_data (JSONB)
asset_types: id, company_id, name_ar, name_en, icon, color, requires_qr, requires_serial, custom_fields (JSONB), is_active
assets: id, company_id, asset_type_id, customer_id, asset_code, serial_number, model, assigned_technician_name, assigned_technician_phone, status, custom_field_values (JSONB), is_active
asset_tickets: id, company_id, asset_id, visit_id, reported_by, fault_type, fault_description, photo_url, ai_priority, status, resolved_at, resolution_notes
E. Analytical Views (Read-Only)
vw_daily_kpi_supervisor, vw_perfect_store_index, vw_branch_performance
vw_competitor_heatmap, vw_oor_analysis, vw_asset_fleet_health
4. Frontend Engineering Rules
Single Supabase Client: Use ONLY src/lib/supabase.ts. No redundant client instances.
Selective Queries: Never run unbounded select('*') on transactional tables. Always constrain columns, apply .limit(), and filter by date.
Proximity Calculation: Haversine formula client-side or RPC public.mdn_nearest_customers_v1. Navigation: https://www.google.com/maps/dir/?api=1&destination=LAT,LNG
Image Compression: Canvas compress before upload — max width 1200px, JPEG quality 0.85.
Realtime Cleanup: Always call supabase.removeChannel() in useEffect return.
Mobile Sharing: Use native Android Share Sheet. No external webhooks.
5. Development Commands
bash
pnpm install       # Install dependencies
pnpm run build     # Type-check + compile — run after EVERY screen edit
pnpm run dev       # Local dev server
6. Skills — Auto-Invoke Rules

Load these skills automatically based on the trigger context:

Skill	Slash Command	Trigger When
SFA App Builder	/salesbuzz-app-builder	ANY feature: visit flow, order taking, journey plan, collections, Flutter screens
Salesbuzz Data Engineer	/salesbuzz-sfa-data-engineer-v2	ANY schema question, SQL query, table join, KPI formula
Code Review & Quality	/code-review-and-quality	Before ANY merge, after ANY feature implementation
Code Simplification	/code-simplification	After ANY working implementation
Test-Driven Development	/test-driven-development	ANY new logic, bug fix, or behavior change
Security & Hardening	/security-and-hardening	ANY auth flow, user input, API endpoint, data storage
Frontend UI Engineering	/frontend-ui-engineering	ANY React component, UI layout, dashboard widget
Performance Optimization	/performance-optimization	N+1 queries, slow API, Core Web Vitals issues
API & Interface Design	/api-and-interface-design	ANY new REST endpoint, module boundary, frontend-backend contract
Incremental Implementation	/incremental-implementation	ANY feature touching more than one file
Source-Driven Development	/source-driven-development	Verify approach against official docs before implementing
Debugging & Recovery	/debugging-and-error-recovery	Tests fail, builds break, unexpected errors

Prefix for all Anthropic skills: anthropic-skills:<skill-name> Example: /anthropic-skills:salesbuzz-app-builder

7. Salesbuzz Reference — SFA Domain Knowledge
Database Topology
DB	Code	Purpose
Salesbuzz Distributors DB	SB1	Core SFA — orders, invoices, visits, collections, route management
Salesbuzz Direct Sales DB	SB2	Direct sales channel — same schema, separate tenant
BUID = Business Unit ID — scope EVERY query by BUID
Critical Schema Rules (NEVER VIOLATE)
Column is SalesManID (capital M) in Actual_Visits — NOT SalesmanID
Always filter FreeItem = 0 for revenue/volume metrics
All monetary fields = numeric(28,8) — no BINUMERIC_L type
Active reps: HH_Salesman.Inactive = 0
Use ModifiedOn as incremental watermark across ALL fact tables
Order Status: 1=Open → 2=Confirmed → 3=Delivered → 4=Invoiced → 5=Cancelled
TransType (AR_CustTrans): 0=OB, 1=Invoice, 2=Payment, 3=CreditNote, 4=DebitNote
Core Tables Reference
Table	PK	Purpose
Customer	CustomerNo	Customer master — ROUTEID, Balance, BUID
HH_Salesman	SalesmanNo	Sales rep — ParentSalesmanID (self-join hierarchy)
HH_Route	RouteID	Route master — RouteChannel, RouteGTM
HH_Item	ItemNo	Product — barcode1, GroupID, DefaultUOM
JourneyPlan	ID	Visit plan — AssignedTO → SalesmanNo
AR_Order	OrderID	Order header — 97 cols, OrderType, NetTotal
AR_OrderLines	OrderID+Serial	Lines — FreeItem flag, LineTotal, DeliveredQty
AR_Invoice	InvoiceID	Invoice header
AR_CustTrans	CustTransID	AR transactions — AmountToSettle for aging
Actual_Visits	—	Visit log — SalesManID (capital M!), Planned, Visited
BI_DW_Customers	—	Pre-aggregated monthly RTM KPIs
RTM KPI Formulas
sql
-- Coverage%  (source: BI_DW_Customers — use this, don't recompute from scratch)
ActualVisits / NoOfPlannedVisits * 100

-- Strike Rate%
PositiveVisits / ActualVisits * 100

-- Productivity%
OrdersDelivered / ActualVisits * 100

-- Revenue (ALWAYS FreeItem = 0)
SUM(AR_OrderLines.LineTotal) WHERE FreeItem = 0
Salesman Hierarchy (Self-Join)
sql
SELECT
    s.SalesmanNo,
    s.SalesmanNameA,
    s.BUID,
    s.ParentSalesmanID   AS SupervisorNo,
    sup.SalesmanNameA    AS SupervisorName,
    sup.ParentSalesmanID AS UnitManagerNo,
    um.SalesmanNameA     AS UnitManagerName
FROM HH_Salesman s
LEFT JOIN HH_Salesman sup ON s.ParentSalesmanID = sup.SalesmanNo
LEFT JOIN HH_Salesman um  ON sup.ParentSalesmanID = um.SalesmanNo
WHERE s.Inactive = 0
8. Meydan SFA — Build Modules
Module 1: Field Rep Mobile (Flutter / Offline-First)
Journey Plan display → journey_plans.assigned_to
Visit check-in/out → visits (rep_id = SalesManID mapping)
Order taking → orders + order_items
Collections → payments + customer_ledger
Offline-first: SQLite (drift) local → REST sync when online
Module 2: Supervisor Web (React + TypeScript)
Coverage / Strike Rate → kpi_snapshots (materialized view)
Rep hierarchy → sales_reps self-join
AR Aging → customer_ledger.outstanding > 0
Live map tracking → GPS coordinates from visits
Module 3: Back-Office Admin
Customer / Salesman / Route CRUD
Journey Plan setup & assignment
Target management → rep_targets
User management & multi-tenant BUID isolation
Module 4: Analytics Dashboard
Power BI embedded OR Metabase embedded
KPIs: Coverage%, Strike Rate%, Productivity%, Revenue vs Target
Drill-down: Branch → Route → Rep → Customer
9. Salesbuzz → Supabase Schema Mapping
Salesbuzz Table	Supabase Table	Key Notes
Customer	customers	Same column semantics + credit fields
HH_Salesman	sales_reps	ParentSalesmanID → parent_rep_id
HH_Route	routes	RouteChannel → channel
HH_Item	products	barcode1 → barcode_1
AR_Order	orders	OrderStatus → status (int)
AR_OrderLines	order_items	FreeItem → is_free_item (boolean)
AR_Invoice	invoices	net_total GENERATED COLUMN
AR_CustTrans	customer_ledger	AmountToSettle → outstanding
Actual_Visits	visits	SalesManID → rep_id
BI_DW_Customers	kpi_snapshots	Materialized view or Edge Function
JourneyPlan	journey_plans	AssignedTO → assigned_to

Already migrated tables: customers (+7 fields), products (+8 fields), routes, invoices (net_total GENERATED), invoice_items (is_free_item boolean NOT NULL), customer_ledger (outstanding GENERATED)

10. Multi-Tenant Architecture
Every table has tenant_id UUID (= BUID equivalent)
RLS ON for all tables — every policy filters by tenant_id
auth.uid() → maps to tenant_id via user_tenants junction table
JWT claims carry tenant_id — never trust tenant_id from request body
11. Visit Business Flow
journey_plans (assigned_to = rep_id)
  → visits (Planned=1 → Visited=1)
      → orders (if sale)
          → order_items (is_free_item = false for revenue)
              → invoices
                  → customer_ledger (type='invoice', outstanding)
                      → payments (type='payment')
                          → customer_ledger (type='payment', settles invoice)
12. Tech Stack
Layer	Technology
Mobile	Flutter 3.x (offline-first, SQLite/drift → REST sync)
Backend	FastAPI (Python) — REST API + WebSocket for live tracking
Database	Supabase (PostgreSQL 17) — RLS + Edge Functions
Web Dashboard	React 18 + TypeScript + Tailwind CSS + shadcn/ui
Auth	Supabase Auth (JWT) — multi-tenant via RLS
Automation	n8n (deployed at Corona) — alerts, reports, sync
Analytics	Power BI embedded + Metabase (self-hosted)
Maps	Google Maps Flutter SDK + Mapbox for routing
13. Coding Standards
SQL / PostgreSQL
Parameterized queries only — no string concatenation
Always add tenant_id = $1 to every WHERE clause
Index on: tenant_id, rep_id, date, status
Use EXPLAIN ANALYZE before finalizing any complex query
FastAPI
Pydantic v2 for all request/response models
Dependency injection for auth (get_current_user)
Validate tenant_id from JWT — never from request body
async def + await everywhere
Flutter
BLoC pattern for state management
Repository pattern for data layer
SQLite (drift) for offline storage
Sync queue for offline operations
React / TypeScript
Strict TypeScript — no any
React Query for server state
Zustand for client state
shadcn/ui component library
14. Product Positioning (للبيع للشركات الصغيرة)
Target Customers
FMCG distributors: 5–50 reps, 1–5 branches
Food & Beverage SMEs with field sales force
Regional distributors without ERP/SFA
SaaS Pricing Model
Starter: Up to 10 reps
Growth: Up to 50 reps
Enterprise: Unlimited + custom integrations
Competitive Advantage vs Salesbuzz
Mobile-first (Flutter offline)
Self-service onboarding — no implementation fees
Multi-tenant SaaS — one codebase, multiple clients
Open API for ERP integration (D365, SAP, Odoo)
Lower cost, faster deployment
15. Communication Style
Bilingual English + Egyptian Arabic
Action-Oriented: Executive Summary first
Copy-paste-ready code — no preamble
Markdown tables for comparisons
Code blocks for SQL / Python / TypeScript
Bold critical KPIs and business rules