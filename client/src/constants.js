// Gate-able tabs (the משתמשים tab is admin-only, not listed here).
export const TABS = [
  { key: 'dashboard', to: '/', label: 'ראשי', end: true },
  { key: 'income', to: '/income', label: 'הכנסות' },
  { key: 'expenses', to: '/expenses', label: 'הוצאות' },
  { key: 'categories', to: '/categories', label: 'קטגוריות' },
  { key: 'weekly', to: '/reports/weekly', label: 'דוח שבועי' },
  { key: 'checklist', to: '/reports/checklist', label: "צ'קליסט שבועי" },
];

export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'מזומן' },
  { value: 'BANK', label: 'בנק' },
  { value: 'CREDIT', label: 'אשראי' },
];

export const PAYMENT_METHOD_LABELS = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label])
);
