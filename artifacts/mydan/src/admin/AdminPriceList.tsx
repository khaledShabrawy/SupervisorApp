import { memo, useCallback, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle, CheckCircle2, Download, ListOrdered, Pencil, Plus, Tag, Trash2, X,
} from '@/components/Icons';
import { useAuth } from '@/contexts/AuthContext';
import { canAdmin } from '@/lib/policy';
import {
  type PriceListRow, useAdminPriceList, useDeletePriceEntry, useSavePriceEntry, useTogglePriceActive,
} from '@/lib/admin-data';
import { useAdminProducts, type CatalogProduct } from '@/lib/screen-data';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { confirm } from '@/lib/confirm';
import { exportToCsv } from '@/lib/csv-export';
import { num } from '@/lib/format';
import { t } from '@/i18n';

const CUSTOMER_TYPES = [
  'بقالة', 'سوبرماركت', 'هايبرماركت', 'كيوسك', 'محل جملة', 'منظفات', 'صيدليات', 'ضيافة', 'أخرى',
] as const;

function fmtPrice(v: number) {
  return Number(v).toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

interface PriceFormState {
  id?: string;
  product_id: string;
  customer_type: string;
  unit_price: string;
  min_quantity: string;
  valid_from: string;
  valid_to: string;
  is_active: boolean;
}

function emptyPriceForm(): PriceFormState {
  return {
    product_id: '',
    customer_type: CUSTOMER_TYPES[0],
    unit_price: '',
    min_quantity: '1',
    valid_from: '',
    valid_to: '',
    is_active: true,
  };
}

function PriceModal({
  initial,
  products,
  onClose,
}: {
  initial: PriceFormState;
  products: CatalogProduct[];
  onClose: () => void;
}) {
  const [form, setForm] = useState<PriceFormState>(initial);
  const save = useSavePriceEntry();
  const dialogRef = useDialogFocus(true, onClose);

  const typeOptions = useMemo(() => {
    const base = [...CUSTOMER_TYPES] as string[];
    if (form.customer_type && !base.includes(form.customer_type)) {
      base.unshift(form.customer_type);
    }
    return base;
  }, [form.customer_type]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await save.mutateAsync({
        id: form.id,
        product_id: form.product_id,
        customer_type: form.customer_type,
        unit_price: parseFloat(form.unit_price),
        min_quantity: form.min_quantity.trim() ? Math.max(1, parseInt(form.min_quantity, 10) || 1) : 1,
        valid_from: form.valid_from || null,
        valid_to: form.valid_to || null,
        is_active: form.is_active,
      });
      onClose();
    } catch {
      // onError notifies user cleanly
    }
  }

  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-modal-title"
        className="adm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 520 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <h2 id="price-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0F172A' }}>
            {form.id ? t('تعديل تسعير الصنف') : t('إضافة تسعير جديد')}
          </h2>
          <button type="button" className="icon-btn" aria-label={t('إغلاق')} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
            {t('الصنف / المنتج')} *
            <select
              className="adm-field"
              required
              value={form.product_id}
              onChange={(e) => setForm((p) => ({ ...p, product_id: e.target.value }))}
            >
              <option value="">{t('اختر المنتج')}</option>
              {products.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name}{pr.item_code || pr.sku ? ` (${pr.item_code || pr.sku})` : ''}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
            {t('نوع / قناة العميل')} *
            <select
              className="adm-field"
              required
              value={form.customer_type}
              onChange={(e) => setForm((p) => ({ ...p, customer_type: e.target.value }))}
            >
              {typeOptions.map((ct) => (
                <option key={ct} value={ct}>{t(ct)}</option>
              ))}
            </select>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
              {t('سعر الوحدة')} *
              <input
                className="adm-field"
                type="number"
                required
                min="0.01"
                step="0.01"
                dir="ltr"
                value={form.unit_price}
                onChange={(e) => setForm((p) => ({ ...p, unit_price: e.target.value }))}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
              {t('الحد الأدنى للكمية')}
              <input
                className="adm-field"
                type="number"
                min="1"
                step="1"
                dir="ltr"
                value={form.min_quantity}
                onChange={(e) => setForm((p) => ({ ...p, min_quantity: e.target.value }))}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
              {t('تاريخ البداية')}
              <input
                className="adm-field"
                type="date"
                dir="ltr"
                value={form.valid_from}
                onChange={(e) => setForm((p) => ({ ...p, valid_from: e.target.value }))}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, fontWeight: 600, color: '#374151' }}>
              {t('تاريخ النهاية')}
              <input
                className="adm-field"
                type="date"
                dir="ltr"
                value={form.valid_to}
                onChange={(e) => setForm((p) => ({ ...p, valid_to: e.target.value }))}
              />
            </label>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#374151', minHeight: 36 }}>
            <input
              type="checkbox"
              style={{ width: 17, height: 17, accentColor: '#1A56DB', cursor: 'pointer' }}
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
            />
            {t('السعر نشط')}
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 8, borderTop: '1px solid #E2E8F0', marginTop: 4 }}>
            <button type="button" className="btn ghost" onClick={onClose} style={{ minHeight: 38, padding: '0 18px', fontSize: 13.5 }}>
              {t('إلغاء')}
            </button>
            <button type="submit" className="btn primary" disabled={save.isPending} style={{ minHeight: 38, padding: '0 22px', fontSize: 13.5 }}>
              {save.isPending ? t('جارٍ الحفظ...') : t('حفظ السعر')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const PriceRowView = memo(function PriceRowView({
  row,
  canWrite,
  onEdit,
  onToggle,
  onDelete,
}: {
  row: PriceListRow;
  canWrite: boolean;
  onEdit: (r: PriceListRow) => void;
  onToggle: (r: PriceListRow) => void;
  onDelete: (r: PriceListRow) => void;
}) {
  return (
    <tr>
      <td>
        <div style={{ fontWeight: 600, color: '#0F172A' }}>{row.products?.name ?? '—'}</div>
        {(row.products?.sku_code || row.products?.category) && (
          <div className="muted" style={{ fontSize: 11.5 }}>
            {row.products?.sku_code ? <span dir="ltr">{row.products.sku_code}</span> : null}
            {row.products?.sku_code && row.products?.category ? ' · ' : null}
            {row.products?.category ?? ''}
          </div>
        )}
      </td>
      <td>
        <span className="badge b-blue">{t(row.customer_type)}</span>
      </td>
      <td style={{ textAlign: 'end', fontWeight: 700, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
        {fmtPrice(row.unit_price)}
      </td>
      <td style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums', color: '#475569' }}>
        {num(row.min_quantity ?? 1)}
      </td>
      <td style={{ fontSize: 12.5, color: '#64748B', fontVariantNumeric: 'tabular-nums' }} dir="ltr">
        {row.valid_from || row.valid_to
          ? `${row.valid_from?.slice(0, 10) ?? '—'} → ${row.valid_to?.slice(0, 10) ?? '∞'}`
          : t('دائم')}
      </td>
      <td>
        {canWrite ? (
          <button
            type="button"
            className={`badge ${row.is_active ? 'b-green' : 'b-gray'}`}
            style={{ border: 0, cursor: 'pointer' }}
            onClick={() => onToggle(row)}
          >
            {row.is_active ? t('نشط') : t('متوقف')}
          </button>
        ) : (
          <span className={`badge ${row.is_active ? 'b-green' : 'b-gray'}`}>
            {row.is_active ? t('نشط') : t('متوقف')}
          </span>
        )}
      </td>
      {canWrite && (
        <td>
          <div className="row gap-1">
            <button type="button" className="btn sm ghost" onClick={() => onEdit(row)} title={t('تعديل')}>
              <Pencil size={14} />
            </button>
            <button type="button" className="btn sm ghost danger" onClick={() => onDelete(row)} title={t('حذف')}>
              <Trash2 size={14} />
            </button>
          </div>
        </td>
      )}
    </tr>
  );
});

export default function AdminPriceList() {
  const { supervisor: me } = useAuth();
  const canWrite = canAdmin(me);

  const [search, setSearch]             = useState('');
  const [customerType, setCustomerType] = useState('all');
  const [activeOnly, setActiveOnly]     = useState(false);
  const [modalForm, setModalForm]       = useState<PriceFormState | null>(null);

  const debouncedSearch = useDebouncedValue(search, 250);
  const { data: rows = [], isLoading, error, refetch } = useAdminPriceList(
    debouncedSearch || undefined,
    customerType !== 'all' ? customerType : undefined,
    activeOnly
  );
  const productsQ = useAdminProducts('active');
  const toggleActive = useTogglePriceActive();
  const deleteEntry = useDeletePriceEntry();

  const pricedProductIds = useMemo(
    () => new Set(rows.filter((r) => r.is_active).map((r) => r.product_id)),
    [rows]
  );

  const unpricedProducts = useMemo(
    () => (productsQ.items ?? []).filter((p) => !pricedProductIds.has(p.id)),
    [productsQ.items, pricedProductIds]
  );

  const activeCount = useMemo(() => rows.filter((r) => r.is_active).length, [rows]);
  const tierCount = useMemo(() => new Set(rows.map((r) => r.customer_type)).size, [rows]);

  const openNew = useCallback(() => setModalForm(emptyPriceForm()), []);
  const openEdit = useCallback((r: PriceListRow) => {
    setModalForm({
      id: r.id,
      product_id: r.product_id,
      customer_type: r.customer_type,
      unit_price: String(r.unit_price),
      min_quantity: String(r.min_quantity ?? 1),
      valid_from: r.valid_from?.slice(0, 10) ?? '',
      valid_to: r.valid_to?.slice(0, 10) ?? '',
      is_active: r.is_active,
    });
  }, []);

  const handleToggle = useCallback((r: PriceListRow) => {
    toggleActive.mutate({ id: r.id, is_active: !r.is_active });
  }, [toggleActive]);

  const handleDelete = useCallback(async (r: PriceListRow) => {
    if (await confirm(t('هل أنت متأكد من حذف قاعدة التسعير هذه؟'))) {
      deleteEntry.mutate(r.id);
    }
  }, [deleteEntry]);

  function handleExport() {
    exportToCsv(
      `price-list-${new Date().toISOString().slice(0, 10)}`,
      [
        { header: 'المنتج', accessor: (r: PriceListRow) => r.products?.name ?? '' },
        { header: 'كود الصنف', accessor: (r: PriceListRow) => r.products?.sku_code ?? '' },
        { header: 'نوع العميل', accessor: (r: PriceListRow) => r.customer_type },
        { header: 'سعر الوحدة', accessor: (r: PriceListRow) => r.unit_price },
        { header: 'الحد الأدنى', accessor: (r: PriceListRow) => r.min_quantity ?? 1 },
        { header: 'تاريخ البداية', accessor: (r: PriceListRow) => r.valid_from ?? '' },
        { header: 'تاريخ النهاية', accessor: (r: PriceListRow) => r.valid_to ?? '' },
        { header: 'الحالة', accessor: (r: PriceListRow) => (r.is_active ? 'نشط' : 'متوقف') },
      ],
      rows
    );
  }

  return (
    <section className="adm-section">
      {/* ── Header ── */}
      <div className="adm-section-header">
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={21} color="#1A56DB" />
            <span>{t('قوائم الأسعار')}</span>
          </h2>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
            {t('إدارة مصفوفة تسعير الأصناف حسب قناة العميل، الحد الأدنى للكمية، وصلاحية العرض.')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn ghost"
            onClick={handleExport}
            disabled={rows.length === 0}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}
          >
            <Download size={16} /> {t('تصدير CSV')}
          </button>
          {canWrite && (
            <button
              type="button"
              className="btn primary"
              onClick={openNew}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            >
              <Plus size={16} /> {t('تسعير جديد')}
            </button>
          )}
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="adm-kpis">
        <div className="kpi">
          <div className="row" style={{ gap: 10 }}>
            <span className="kpi-ic" style={{ ['--kc' as string]: '#1A56DB' }}><ListOrdered size={17} /></span>
            <span className="kpi-title">{t('إجمالي قواعد التسعير')}</span>
          </div>
          <div className="big">{num(rows.length)}</div>
        </div>
        <div className="kpi">
          <div className="row" style={{ gap: 10 }}>
            <span className="kpi-ic" style={{ ['--kc' as string]: '#059669' }}><CheckCircle2 size={17} /></span>
            <span className="kpi-title">{t('القواعد النشطة')}</span>
          </div>
          <div className="big">{num(activeCount)}</div>
          <div className="muted" style={{ fontSize: 12 }}>{num(tierCount)} {t('شرائح عملاء')}</div>
        </div>
        <div className="kpi">
          <div className="row" style={{ gap: 10 }}>
            <span className="kpi-ic" style={{ ['--kc' as string]: unpricedProducts.length > 0 ? '#D97706' : '#059669' }}>
              <AlertTriangle size={17} />
            </span>
            <span className="kpi-title">{t('أصناف نشطة بدون تسعير')}</span>
          </div>
          <div className="big" style={{ color: unpricedProducts.length > 0 ? '#B45309' : '#059669' }}>
            {num(unpricedProducts.length)}
          </div>
        </div>
      </div>

      {unpricedProducts.length > 0 && customerType === 'all' && !debouncedSearch && !activeOnly && (
        <div
          role="status"
          style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            color: '#92400E',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <AlertTriangle size={16} />
          <span>
            {t('تنبيه: يوجد {n} صنفاً نشطاً في الكتالوج لم يُحدد له سعر نشط حتى الآن.', { n: num(unpricedProducts.length) })}
          </span>
        </div>
      )}

      {/* ── Filters ── */}
      <div className="adm-filter-bar">
        <input
          type="text"
          className="adm-field"
          style={{ maxWidth: 240 }}
          placeholder={t('ابحث باسم الصنف أو الكود...')}
          aria-label={t('ابحث باسم الصنف أو الكود...')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="adm-field"
          style={{ maxWidth: 180 }}
          aria-label={t('كل قنوات العملاء')}
          value={customerType}
          onChange={(e) => setCustomerType(e.target.value)}
        >
          <option value="all">{t('كل قنوات العملاء')}</option>
          {CUSTOMER_TYPES.map((ct) => (
            <option key={ct} value={ct}>{t(ct)}</option>
          ))}
        </select>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            style={{ width: 16, height: 16, accentColor: '#1A56DB', cursor: 'pointer' }}
          />
          <span>{t('النشطة فقط')}</span>
        </label>
      </div>

      {/* ── Table ── */}
      {isLoading ? (
        <div className="adm-empty">{t('جارٍ التحميل...')}</div>
      ) : error ? (
        <div className="card" style={{ padding: 20, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ color: '#EF4444', fontWeight: 600 }}>{t('تعذر تحميل البيانات')}</div>
          <button type="button" className="btn sm ghost" onClick={() => void refetch()}>{t('إعادة المحاولة')}</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="card adm-empty">{t('لا توجد قوائم أسعار مطابقة')}</div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>{t('الصنف')}</th>
                <th>{t('نوع العميل')}</th>
                <th style={{ textAlign: 'end' }}>{t('سعر الوحدة')}</th>
                <th style={{ textAlign: 'center' }}>{t('أقل كمية')}</th>
                <th>{t('فترة الصلاحية')}</th>
                <th>{t('الحالة')}</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <PriceRowView
                  key={r.id}
                  row={r}
                  canWrite={canWrite}
                  onEdit={openEdit}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalForm && (
        <PriceModal
          initial={modalForm}
          products={productsQ.items ?? []}
          onClose={() => setModalForm(null)}
        />
      )}
    </section>
  );
}
