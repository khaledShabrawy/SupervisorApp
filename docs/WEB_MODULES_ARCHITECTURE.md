# هيكلة وحدات الويب الإداري لتطبيق ميدان (Mydan Modular Web Back Office Architecture)

> **المرجعية الهندسية:** صُممت هذه الوثيقة استناداً إلى تحليل مراجع **SalesBuzz Back Office** المتصلة عبر Google Drive والوثائق المرفقة من إدارة المشروع، مع مواءمتها بالكامل مع قاعدة بيانات **Mydan (Supabase)** وميثاق الفصل الثلاثي الصارم في `GEMINI.md` (**الويب للإدارة والـ Back Office فقط**، وتطبيق الأندرويد الأصلي للمشرف والميدان، وقاعدة Supabase الموحدة).

---

## 1. المصادر المرجعية المعتمدة (Verified Sources)

### أ. مجلدات Google Drive المتصلة (`Salesbuzz`)
| المجلد / الملف | المعرف على Drive | الدور المرجعي |
|---|---|---|
| `Salesbuzz` / `Salesbuzz Best practise` | `1W8r16pgIZPw8A5uiCyaHIK9M3Y2f5BMw` / `1v1ZHG6GmAMzd2BtBzKuizLGY9ig67xLM` | الهيكل العام لمنظومة SalesBuzz وتطبيقات الميدان والباك أوفيس |
| `salesbuzz Reference` (`home-page-bo.pdf`, `create-menu.pdf`, `Feature_in_Salesbuzz.jpeg`) | `13uhgXZ6gZ5-mlzvCtwBWshQKNkwUx9fy` | شكل الشاشة الرئيسية، الصفحات المفضلة والأخيرة، شجرة الموديولات، مصمم مسارات العمل `Create Menu`، وجدول الـ 39 حركة أساسية `BO Feature.xlsx` |
| `RM_ReportingSalesbuzz` (`rm.xlsx`, `features_Review.xlsx`) | `1HLfwPbykPKH-s8n8xDs2zKt9RXRpjPRY` | تصنيف تقارير Report Manager على مستوى الموديولات (فلاتر التواريخ والـ `BUID` وصلاحيات الأدوار والمندوبين) |
| `ROI` (`ROI.xlsx`) | `1_yGpCLCAgC7w4xwatRE3lfaoJcqi1W9y` | شجرة حسابات العائد على الاستثمار (Working Capital, Stock Value, Cash Box, Market Credit, Expenses Hierarchy) |
| `Salesbuzz schema` | `1CTSAfVNQ3JbzvZk2yfTtAccIhMbXnHDA` | مرجعية الجداول والعلاقات لبيانات المبيعات والميدان |

### ب. الوثائق ولقطات الشاشة المرفقة
- لقطة شاشة **SalesBuzz Back Office** (`CoronaSalesBuzzBO/#/Home`) الموضحة للشريط العلوي (`Home | ROI Formula | Report Manager | About`) وقائمة الوحدات الـ 11 والشجرة الرباعية (`Setup | Journals | Inquiries | Periodics`).
- دليل ميزات **SalesBuzz 2025** (`SalesBuzz_2025_Features.pdf` — 20 ميزة تشغيلية متقدمة: Multi-Divisions، Van-to-Van 2-Way Verification، BU Period Closing، Credit Budgets، Customizing Grids/Layouts، Proof of Visit GPS).
- أدلة الاستخدام والتشغيل المرفقة (`الحسابات.pdf`، `دورة_شاملة_لمندوب_التجزئة_.pdf`، `المرتجع_المباشر.pdf`، `أمين_المخزن.pdf`، `استقصاء_لعملاء_الثلاجات.pdf`، `Handheld_manual_guide.ppt`).

---

## 2. التشريح المعماري لواجهة SalesBuzz Back Office (UI Shell Blueprint)

| المنطقة في الواجهة | العنصر في SalesBuzz | التنفيذ في Mydan Web (`/admin/*`) |
|---|---|---|
| **الشريط العلوي (Top Header)** | `Home \| ROI Formula \| Report Manager \| About` + بيانات المستخدم (`Change User Password \| Log out`) | شريط داكن متوافق مع RTL/LTR يضم: `الرئيسية` (`/admin`)، `مدير التقارير` (`/admin/reports`)، `ROI Formula` (خارطة طريق المالية)، و`عن النظام` (نافذة بيانات الإصدار والترخيص)، إضافة إلى زر تغيير كلمة المرور والخروج الآمن وشارات المزامنة والإشعارات. |
| **مبدل الوحدات الجانبي (Module Switcher)** | شريط وحدات قابل للطي والفتح + اختصارات `Home / Favorite Pages / Recent Pages` + بحث سريع (Quick Jump) | قائمة الوحدات الوظيفية أسفل الشريط الجانبي (تُظهر فقط الوحدات والشاشات المصرح بها لدور المستخدم)، مع بحث لحظي عبر شاشات Back Office. |
| **الشجرة الوظيفية للموديول (Module Tree)** | تصنيف قياسي من 4 أقسام داخل كل وحدة: **Setup (الإعدادات)**، **Journals (الحركات / المعاملات)**، **Inquiries (الاستعلامات والتقارير)**، **Periodics (الحركات الدورية والتبادل)** (+ `Imports` في BO 2023) | شجرة تتغير تلقائياً حسب الوحدة المختارة، وتغلق المجموعات غير النشطة مع فتح المجموعة التي تحتوي المسار الحالي تلقائياً. |
| **منطقة العمل متعددة التبويبات (Tabbed Workspace)** | `Main Page` (Tiles + Recent Pages + Favorite Pages) + تبويبات قابلة للإغلاق للشاشات المفتوحة | شريط تبويبات (`adm-tabs`) مع إمكانية التثبيت في **المفضلة** (Favorite Pin) وتتبع **أحدث الصفحات** (Recent Pages) مع عزل التخزين حسب الشركة والمستخدم (`companyId:supervisorId`) ومسحه عند تسجيل الخروج. |

---

## 3. المصفوفة الكاملة للوحدات (11 SalesBuzz Modules → Mydan Mapping)

تم إسقاط الوحدات الـ 11 القياسية في SalesBuzz على شاشات ميدان الحالية (24 مساراً تحت `/admin`) وخارطة التوسع المستقبلية:

### المجموعات النشطة حالياً في Mydan Web (`Implemented / Phase 2–4`)

| # | وحدة SalesBuzz (EN) | المسمى الموحد في Mydan (AR) | الحالة | تقسيم `Setup / Journals / Inquiries / Periodics` على شاشات ميدان | الحد الأدنى للدور (RBAC) |
|---|---|---|---|---|---|
| 1 | **Field Service & Supervision** (`خدمات المجال والقيادة`) | **لوحة القيادة والميدان** | نشط بالكامل | **Setup:** `خطط الزيارات` (`/admin/beat-plans`)، `أكاديمية التدريب` (`/admin/training`)<br>**Journals:** `سجل المسح الميداني` (`/admin/field-surveys`)، `العملاء المحتملون` (`/admin/prospects`)<br>**Inquiries:** `لوحة المؤشرات` (`/admin`)، `تتبع المشرفين` (`/admin/live-map`) | `canAdminPanel` (يشمل `senior_supervisor` لمراقبة الميدان مع تقييد التعديلات الحساسة لـ `canAdmin`) |
| 2 | **Accounts Receivable** (`حسابات العملاء والمبيعات`) | **المبيعات وحسابات العملاء** | نشط (Phase 2A/3.2/4.3) | **Setup:** `العملاء` (`/admin/customers`)، `المنتجات` (`/admin/products`)، `المسارات` (`/admin/routes`)، `قوائم الأسعار` (`/admin/price-list`)<br>**Journals:** `التحصيلات` (`/admin/collections`) *(شيك/نقدي/تحويل/تسوية)*<br>**Inquiries:** `الذمم المدينة (AR Ageing)` (`/admin/ar-ageing`) | العملاء والمنتجات للمراقبة والتعديل وفق الصلاحية؛ أما **المسارات، قوائم الأسعار، التحصيلات، الذمم المدينة** فتتطلب `canAdmin` (محجوبة عن `senior_supervisor`). |
| 3 | **Merchandising** (`التسويق والتجارة`) | **التسويق وحصة الرف** | نشط بالكامل | **Setup:** `الاستبيانات` (`/admin/surveys`)<br>**Inquiries:** `حصة الرف والذكاء التجاري` (`/admin/shelf-share`) | `canAdminPanel` (تحرير الاستبيانات يخضع لـ `canAdmin` في البيانات) |
| 4 | **Fixed Assets** (`الأصول الثابتة`) | **الأصول الثابتة والمعدات** | نشط بالكامل | **Setup:** أنواع الأصول وأصول الشركة (`/admin/assets` — الثلاجات، الرفوف، سيارات ومعدات نقاط البيع)<br>**Journals / Inquiries:** فحوصات الـ QR وحالة الأصول وصيانتها من خلال `/admin/assets` و`/admin/field-surveys` | `canAdminPanel` للعرض، و`canAdmin` للتعديل وفق سياسات RLS |
| 5 | **Sales Commissions** (`حوافز المبيعات`) | **الأهداف والحوافز** | نشط جزئياً | **Setup / Inquiries:** `الأهداف والمستهدفات` (`/admin/targets`)<br>**Roadmap:** محرك شرائح العمولات الشهرية وصرفها بناءً على التحصيل والمبيعات الصافية (`SalesCommission 02`) | `canAdminPanel` للعرض؛ التعديل مقيد إدارياً |
| 6 | **Administration** (`إدارة البرنامج`) | **إدارة البرنامج والحوكمة** | نشط بالكامل | **Setup:** `الشركات` (`/admin/companies` — `super_admin` فقط)، `الفروع` (`/admin/branches`)، `المستخدمين` (`/admin/users`)، `إعدادات الشركة` (`/admin/settings`)، `الإشعارات` (`/admin/notifications`)<br>**Inquiries:** `سجل المراجعة (Audit Logs)` (`/admin/audit`)، `مدير التقارير` (`/admin/reports`)<br>**Periodics:** `استيراد جماعي (Bulk Import)` (`/admin/bulk-import`) | `super_admin` لـ `/admin/companies`؛ و**`canAdmin`** إلزامي على `/admin/users` و`/admin/branches` و`/admin/settings` و`/admin/audit` و`/admin/bulk-import` |

### الوحدات المخطط لها في خارطة الطريق (`SalesBuzz Parity Roadmap`)

| # | وحدة SalesBuzz (EN) | المسمى المقترح في Mydan | النطاق الوظيفي المستمد من Drive والمستندات | المتطلب الأساسي قبل البناء |
|---|---|---|---|---|
| 7 | **Inventory Management** (`إدارة المخزون`) | **إدارة المخازن وعهدة السيارات** | `Warehouses Setup`, `Bin Location per Channel`, `Load/Unload Requests`, `Van-to-Van 2-Way Transfer`, `Stock Replenishment`, `Batch Expiry` (من `أمين_المخزن.pdf` و`SalesBuzz 2025` #4, #5, #19) | تصميم جداول `warehouses`, `stock_movements`, `van_stock` في Supabase + موافقة مدير المشروع على مسار المستودع |
| 8 | **General Ledger & ROI** (`المالية وعائد الاستثمار`) | **دفتر الأستاذ وROI Formula** | `Chart of Accounts`, `Financial Years & Periods` (قفل على مستوى الفرع #15), `Cash/Bank Journals`, `Expenses Payment`, وأداة حساب `ROI Formula` من `ROI.xlsx` | تحديد ارتباط الحركات المحاسبية بـ ERP خارجي أو عمل Ledger مستقل داخل Mydan |
| 9 | **Accounts Payable** (`حسابات الموردين`) | **المشتريات والموردون** | `Vendors Setup`, `Purchase Orders & Returns`, `Vendor Payments` | يرتبط بتفعيل وحدة المخزون أولاً لتحديث أرصدة المستودع الرئيسي عند الاستلام |
| 10 | **Point of Sale** (`نقطة البيع`) | **نقاط البيع المباشرة** | فواتير البيع السريع والورديات (`Z Report`, Cashier Shift) | في نموذج Mydan الأساسي، البيع الميداني يتم عبر الأندرويد؛ هذه الوحدة اختيارية لمنصات الكاشير أو الموزعين فقط |
| 11 | **Fleet Integration** (`إدارة الأسطول`) | **تكامل الأسطول والرحلات** | فحص المركبة قبل الرحلة (`DVIR / Pre-Route Check` من ميزة #6)، عدادات الكيلومترات، تكاليف الصيانة واستهلاك الوقود | ربط `AdminLiveMap` و`AdminRoutes` ببيانات المركبات والفحوصات الدورية |

---

## 4. سياسات الأمان والتحكم في الوصول (`/application-security-testing`)

### أ. مصفوفة الصلاحيات المطبقة على المسارات (Per-Route RBAC Matrix)

1. **بوابة الدخول العامة (`/admin/*`):** يتحقق `RequireAdminPanel` عبر `canAdminPanel(supervisor)` للأدوار النشطة فقط (`super_admin`, `admin`, `manager`, `branch_manager`, `senior_supervisor`).
2. **عزل المستأجرين والشركات (`/admin/companies`):** يتطلب `super_admin` صراحة (`RequireSuperAdmin`).
3. **حماية العمليات الإدارية والمالية ضد التصعيد الأفقي/الرأسي (`senior_supervisor`):**
   - المسارات التالية محمية بـ `RequireAdmin` (`canAdmin(supervisor)`):
     `/admin/users`, `/admin/branches`, `/admin/routes`, `/admin/price-list`, `/admin/ar-ageing`, `/admin/collections`, `/admin/settings`, `/admin/audit`, `/admin/bulk-import`.
   - في القوائم الجانبية (`MODULES`, `ADMIN_NAV`) والبحث السريع (`Quick Jump`) والمفضلة والأخيرة، تُصفّى العناصر تلقائياً بناءً على مستوى الدور حتى لا تظهر شاشات أو تبويبات لا يملك المستخدم صلاحية فتحها.
   - في `AdminUsers.tsx`، لا تُعرض أزرار التعديل/التعطيل/الحذف/فك ربط الجهاز/تعديل الصلاحيات لغير `canAdmin(supervisor)` حتى لو تم الوصول للمكوّن برمجياً.

### ب. ملخص الفحص الأمني (AppSec Summary & Boundaries)

| الفئة | الحالة | التفاصيل والتحصين المطبق / الملاحظ |
|---|---|---|
| **RLS وعزل الشركات والعمليات المالية** | محصّن في SQL (`20261129000001_phase3_security_hardening.sql`) + موثّق للتحقق الحي | تفعيل RLS وقيود `company_id` و`branch_id` ودوال التحصيل `create_collection_with_ledger` و`confirm_collection_with_settlement` وتقارير الذمم في الترحيل `20261129000001`. **تنبيه تشغيل:** لم يتسنَّ الاتصال بقاعدة بيانات staging/prod مباشرة للتحقق من تطبيق الترحيل حياً، لذا يجب التحقق من حالة `supabase migration list` قبل الإطلاق. |
| **صلاحيات مسارات لوحة الإدارة (Client-Side RBAC)** | تم الرصد والمعالجة | كانت مسارات `/admin/users` و`/admin/settings` والملف المالي والشركات غير مغلقة على مستوى المسار عند دخول `senior_supervisor`؛ تم إغلاقها بحراس `RequireAdmin` و`RequireSuperAdmin` وتصفية `ADMIN_NAV` وأزرار `AdminUsers`. |
| **التخزين المحلي واستعلامات التقارير (`localStorage` Injection)** | تم الرصد والمعالجة | تعزيز `loadReports` و`loadSavedReportIds` في `AdminReports.tsx` للتحقق الصارم من أن `source` ينتمي إلى قائمة `SOURCES` المسموح بها (allowlist) والتحقق من أنواع الأعمدة و`chartType` و`rowLimit` قبل الحفظ أو الاستعلام، وتنظيف بيانات المفضلة والأخيرة المقترنة بـ `${companyId}:${supervisorId}` عند تسجيل الخروج. |
| **تغيير كلمة المرور (`PwdDialog`)** | تم الرصد والمعالجة | إضافة تحقق JavaScript صارم لرفض كلمات المرور المكونة من مسافات فارغة أو أقل من 8 أحرف، وإضافة `minLength={8}` على حقل التأكيد. |
| **رفع شعار الشركة (`SVG Stored XSS`)** | ملاحظ للمعالجة التشغيلية | دالة `useUploadLogo` في `src/lib/admin-data.ts` ما زالت تقبل `image/svg+xml` في حاوية عامة (`company-logos`)؛ يُوصى بالاقتصار على صيغ نقطية (`PNG/JPG/WEBP`) أو تقديم الشعارات عبر نطاق معزول برؤوس `Content-Security-Policy: sandbox`. |
| **سياسة CSP للويب (`public/_headers`)** | ملاحظ معماري | الرأس الحالي يتضمن `script-src 'self' 'unsafe-inline'` بسبب سكربت إلغاء تسجيل Service Worker في `index.html`؛ يُوصى مستقبلاً بنقله إلى ملف JS ثابت أو استخدام SHA-256 hash لإزالة `'unsafe-inline'`. |
| **تعاريف الاعتماديات ومفاتيح الأسرار** | نظيف | لا توجد أي مفاتيح `service_role` أو أسرار API في كود العميل (`VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` فقط)، و`npm audit` نظيف (`0 vulnerabilities`)، مع استمرار عزل الأندرويد عن حزمة `/admin` عبر `IS_ANDROID`. |

> **ملاحظة الموثوقية ونطاق الاختبار:** هذا التقييم أُجري كمراجعة شاملة للشيفرة المصدرية والتهيئة (**White-Box AppSec Review**). لم تُنفذ اختبارات اختراق ديناميكية حية (DAST / Strix Sandbox) لعدم توفر أداة `strix` أو حاويات `Docker` أو بيئة Staging حية في بيئة التنفيذ الحالية.
