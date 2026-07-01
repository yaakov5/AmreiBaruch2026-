export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'מזומן' },
  { value: 'BANK', label: 'בנק' },
  { value: 'CREDIT', label: 'אשראי' },
];

export const PAYMENT_METHOD_LABELS = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label])
);
