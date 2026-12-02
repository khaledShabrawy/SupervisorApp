import {
  Award, BarChart3, BookOpen, ClipboardList, Compass, Landmark, Package,
  Route, Settings2, ShieldCheck, ShoppingCart, Store,
} from '@/components/Icons';
import { t } from '@/i18n';

export const TREE_CATS = [
  { key: 'setup'    as const, label: t('إعدادات') },
  { key: 'journals' as const, label: t('معاملات') },
  { key: 'inquiries'as const, label: t('استفسارات') },
  { key: 'periodics'as const, label: t('دوريات') },
];
export type CatKey = typeof TREE_CATS[number]['key'];

export interface ModuleCfg {
  key: string;
  label: string;
  icon: typeof Store;
  paths: readonly string[];
  tree: Partial<Record<CatKey, readonly string[]>>;
}

export const MODULES: ModuleCfg[] = [
  {
    key: 'administration',
    label: t('إدارة البرنامج'),
    icon: Settings2,
    paths: [
      '/admin/branches', '/admin/users', '/admin/settings', '/admin/notifications',
      '/admin/companies', '/admin/audit', '/admin/reports', '/admin/bulk-import',
    ],
    tree: {
      setup:     ['/admin/companies', '/admin/branches', '/admin/users', '/admin/settings', '/admin/notifications'],
      journals:  ['/admin/audit'],
      inquiries: ['/admin/reports'],
      periodics: ['/admin/bulk-import'],
    },
  },
  {
    key: 'ar',
    label: t('حسابات العملاء (AR)'),
    icon: Landmark,
    paths: [
      '/admin/customers', '/admin/prospects', '/admin/price-list',
      '/admin/ar-invoices', '/admin/collections', '/admin/ar-ageing',
    ],
    tree: {
      setup:     ['/admin/customers', '/admin/prospects', '/admin/price-list'],
      journals:  ['/admin/ar-invoices', '/admin/collections'],
      inquiries: ['/admin/ar-ageing'],
    },
  },
  {
    key: 'merchandising',
    label: t('التسويق وحصة الرف'),
    icon: BarChart3,
    paths: ['/admin/shelf-share', '/admin/surveys'],
    tree: {
      setup:     ['/admin/surveys'],
      inquiries: ['/admin/shelf-share'],
    },
  },
  {
    key: 'inventory',
    label: t('إدارة المخزون'),
    icon: Package,
    paths: ['/admin/products', '/admin/inventory'],
    tree: {
      setup:    ['/admin/products'],
      journals: ['/admin/inventory'],
    },
  },
  {
    key: 'gl',
    label: t('الأستاذ العام (GL)'),
    icon: BookOpen,
    paths: ['/admin/gl'],
    tree: {
      journals: ['/admin/gl'],
    },
  },
  {
    key: 'ap',
    label: t('حسابات الموردين (AP)'),
    icon: ClipboardList,
    paths: ['/admin/ap'],
    tree: {
      journals: ['/admin/ap'],
    },
  },
  {
    key: 'pos',
    label: t('نقطة البيع المباشر'),
    icon: ShoppingCart,
    paths: ['/admin/pos'],
    tree: {
      journals: ['/admin/pos'],
    },
  },
  {
    key: 'commissions',
    label: t('الأهداف والحوافز'),
    icon: Award,
    paths: ['/admin/targets', '/admin/commissions'],
    tree: {
      inquiries: ['/admin/targets'],
      periodics: ['/admin/commissions'],
    },
  },
  {
    key: 'fixed-assets',
    label: t('الأصول الثابتة'),
    icon: ShieldCheck,
    paths: ['/admin/assets'],
    tree: {
      setup: ['/admin/assets'],
    },
  },
  {
    key: 'fleet',
    label: t('المسارات والأسطول'),
    icon: Route,
    paths: ['/admin/live-map', '/admin/routes', '/admin/beat-plans'],
    tree: {
      setup:     ['/admin/routes'],
      journals:  ['/admin/beat-plans'],
      inquiries: ['/admin/live-map'],
    },
  },
  {
    key: 'field-service',
    label: t('خدمات المجال والقيادة'),
    icon: Compass,
    paths: ['/admin', '/admin/field-surveys', '/admin/training'],
    tree: {
      setup:     ['/admin/training'],
      journals:  ['/admin/field-surveys'],
      inquiries: ['/admin'],
    },
  },
];
