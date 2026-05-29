import { CartItem, CartTotals } from '@/types';

const TAX_RATE = parseFloat(import.meta.env.VITE_TAX_RATE || '0.18');

// ── Round to 2 decimal places (banker's rounding avoidance) ───────────────
export const round2 = (num: number): number => {
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

// ── Clamp a value between min and max ─────────────────────────────────────
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

// ── Calculate single item subtotal ────────────────────────────────────────
export const calcItemSubtotal = (
  unitPrice: number,
  quantity: number,
  discountPct: number   // 0 to 100
): number => {
  const discount = clamp(discountPct, 0, 100);
  const raw = unitPrice * quantity * (1 - discount / 100);
  return round2(raw);
};

// ── Recalculate a CartItem's subtotal ─────────────────────────────────────
export const recalcItem = (item: CartItem): CartItem => ({
  ...item,
  subtotal: calcItemSubtotal(item.unitPrice, item.quantity, item.discount),
});

// ── Calculate full cart totals ────────────────────────────────────────────
export const calcCartTotals = (
  items: CartItem[],
  globalDiscountAmount = 0,
  taxRate = TAX_RATE
): CartTotals => {
  if (!items.length) {
    return {
      subtotal: 0,
      globalDiscount: 0,
      taxableAmount: 0,
      taxAmount: 0,
      total: 0,
      itemCount: 0,
      savings: 0,
    };
  }

  // Sum of raw prices (before any discount)
  const rawTotal = items.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0
  );

  // Sum of discounted subtotals
  const subtotal = items.reduce((acc, item) => acc + item.subtotal, 0);

  // Per-item savings
  const itemSavings = round2(rawTotal - subtotal);

  // Global discount (flat amount, cannot exceed subtotal)
  const globalDiscount = round2(clamp(globalDiscountAmount, 0, subtotal));

  // Taxable base
  const taxableAmount = round2(subtotal - globalDiscount);

  // Tax
  const taxAmount = round2(taxableAmount * taxRate);

  // Grand total
  const total = round2(taxableAmount + taxAmount);

  // Item count
  const itemCount = items.reduce((acc, item) => acc + item.quantity, 0);

  // Total savings (per-item + global discount)
  const savings = round2(itemSavings + globalDiscount);

  return {
    subtotal,
    globalDiscount,
    taxableAmount,
    taxAmount,
    total,
    itemCount,
    savings,
  };
};

// ── Cash change calculator ─────────────────────────────────────────────────
export const calcChange = (cashGiven: number, total: number): number =>
  round2(Math.max(0, cashGiven - total));

// ── Format currency ────────────────────────────────────────────────────────
const CURRENCY_SYMBOL = import.meta.env.VITE_CURRENCY_SYMBOL || '₹';

export const formatCurrency = (amount: number): string =>
  `${CURRENCY_SYMBOL}${amount.toFixed(2)}`;

// ── Format percentage ──────────────────────────────────────────────────────
export const formatPercent = (value: number): string => `${value.toFixed(1)}%`;