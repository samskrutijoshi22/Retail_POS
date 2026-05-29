// src/tests/cart.utils.test.ts
// Run: npm test

import { describe, it, expect } from 'vitest';
import {
  round2,
  clamp,
  calcItemSubtotal,
  calcCartTotals,
  calcChange,
  formatCurrency,
} from '@/utils/cart.utils';
import { CartItem } from '@/types';

// ── Helper: build a minimal CartItem ─────────────────────────────────────
const makeItem = (
  price: number,
  qty: number,
  discount = 0
): CartItem => ({
  product: {
    _id: 'p1', name: 'Test Product', sku: 'TEST-001',
    description: '', price, category: 'Test',
    isActive: true, stock: 100, createdAt: '', updatedAt: '',
  },
  quantity:  qty,
  unitPrice: price,
  discount,
  subtotal:  calcItemSubtotal(price, qty, discount),
});

// ── round2 ─────────────────────────────────────────────────────────────────
describe('round2', () => {
  it('rounds to 2 decimal places', () => {
    expect(round2(1.005)).toBe(1.01);
    expect(round2(1.004)).toBe(1.00);
    expect(round2(10.555)).toBe(10.56);
  });

  it('handles whole numbers', () => {
    expect(round2(100)).toBe(100);
    expect(round2(0)).toBe(0);
  });

  it('handles negative numbers', () => {
    expect(round2(-1.005)).toBe(-1.00);
  });
});

// ── clamp ──────────────────────────────────────────────────────────────────
describe('clamp', () => {
  it('returns value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });
  it('clamps to min', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });
  it('clamps to max', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });
  it('handles edge values', () => {
    expect(clamp(0,  0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

// ── calcItemSubtotal ───────────────────────────────────────────────────────
describe('calcItemSubtotal', () => {
  it('calculates with no discount', () => {
    expect(calcItemSubtotal(100, 3, 0)).toBe(300);
  });

  it('applies percentage discount correctly', () => {
    expect(calcItemSubtotal(100, 2, 10)).toBe(180);  // 200 - 10% = 180
    expect(calcItemSubtotal(200, 1, 50)).toBe(100);  // 50% off
  });

  it('clamps discount between 0 and 100', () => {
    expect(calcItemSubtotal(100, 1, 150)).toBe(0);    // >100% → 0
    expect(calcItemSubtotal(100, 1, -10)).toBe(100);  // negative → no discount
  });

  it('handles fractional prices', () => {
    expect(calcItemSubtotal(9.99, 3, 0)).toBe(29.97);
    expect(calcItemSubtotal(10,   1, 33.33)).toBeGreaterThan(0);
  });

  it('returns 0 for zero price', () => {
    expect(calcItemSubtotal(0, 5, 0)).toBe(0);
  });
});

// ── calcCartTotals ─────────────────────────────────────────────────────────
describe('calcCartTotals', () => {
  it('returns zero totals for empty cart', () => {
    const totals = calcCartTotals([]);
    expect(totals.subtotal).toBe(0);
    expect(totals.total).toBe(0);
    expect(totals.itemCount).toBe(0);
    expect(totals.savings).toBe(0);
  });

  it('calculates subtotal correctly', () => {
    const items = [
      makeItem(100, 2, 0),   // 200
      makeItem(50,  3, 0),   // 150
    ];
    const totals = calcCartTotals(items);
    expect(totals.subtotal).toBe(350);
  });

  it('applies global discount', () => {
    const items = [makeItem(100, 2, 0)];   // subtotal = 200
    const totals = calcCartTotals(items, 50);
    expect(totals.taxableAmount).toBe(150);   // 200 - 50
  });

  it('calculates tax correctly at 18%', () => {
    const items = [makeItem(100, 1, 0)];   // subtotal 100, no global discount
    const totals = calcCartTotals(items, 0, 0.18);
    expect(totals.taxAmount).toBe(18);
    expect(totals.total).toBe(118);
  });

  it('accumulates itemCount across multiple items', () => {
    const items = [makeItem(100, 2), makeItem(50, 3)];
    const totals = calcCartTotals(items);
    expect(totals.itemCount).toBe(5);
  });

  it('tracks per-item savings', () => {
    const items = [makeItem(100, 1, 10)];   // 10% off 100 → save 10
    const totals = calcCartTotals(items, 0);
    expect(totals.savings).toBe(10);
  });

  it('total savings includes global discount', () => {
    const items  = [makeItem(200, 1, 0)];
    const totals = calcCartTotals(items, 30);
    // savings = 0 (no item discount) + 30 (global)
    expect(totals.savings).toBe(30);
  });

  it('global discount cannot exceed subtotal', () => {
    const items  = [makeItem(100, 1, 0)];
    const totals = calcCartTotals(items, 500);  // discount > subtotal
    expect(totals.globalDiscount).toBe(100);    // capped at subtotal
    expect(totals.taxableAmount).toBe(0);
  });

  it('calculates combined item + global discount', () => {
    const items = [makeItem(100, 2, 10)];  // 10% off → subtotal = 180
    const totals = calcCartTotals(items, 20, 0.18);
    expect(totals.subtotal).toBe(180);
    expect(totals.globalDiscount).toBe(20);
    expect(totals.taxableAmount).toBe(160);
    expect(totals.taxAmount).toBe(round2(160 * 0.18));
    expect(totals.total).toBe(round2(160 + 160 * 0.18));
  });
});

// ── calcChange ─────────────────────────────────────────────────────────────
describe('calcChange', () => {
  it('calculates correct change', () => {
    expect(calcChange(500, 380)).toBe(120);
  });

  it('returns 0 when cash equals total', () => {
    expect(calcChange(100, 100)).toBe(0);
  });

  it('returns 0 when cash is less than total', () => {
    expect(calcChange(50, 100)).toBe(0);
  });

  it('handles fractional amounts', () => {
    expect(calcChange(200, 118.50)).toBe(81.50);
  });
});

// ── formatCurrency ─────────────────────────────────────────────────────────
describe('formatCurrency', () => {
  it('formats zero', () => {
    expect(formatCurrency(0)).toMatch(/0/);
  });

  it('includes currency symbol', () => {
    const result = formatCurrency(100);
    expect(result).toMatch(/[₹$£€]/);
  });

  it('formats large numbers', () => {
    const result = formatCurrency(100000);
    expect(result).toContain('100');
  });
});