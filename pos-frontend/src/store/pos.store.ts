import { create } from 'zustand';
import { CartItem, Product, CartTotals, OfflineTransaction, CreateOrderPayload, PaymentMethod } from '@/types';
import { calcCartTotals, calcItemSubtotal, recalcItem, round2 } from '@/utils/cart.utils';
import { offlineDB } from '@/services/offline.db';

interface PosState {
  // Cart
  items: CartItem[];
  globalDiscount: number;
  totals: CartTotals;
  paymentMethod: PaymentMethod;
  cashGiven: number;

  // Offline queue
  offlineQueue: OfflineTransaction[];

  // Actions
  addItem:            (product: Product) => void;
  removeItem:         (productId: string) => void;
  updateQty:          (productId: string, qty: number) => void;
  updateItemDiscount: (productId: string, discount: number) => void;
  setGlobalDiscount:  (amount: number) => void;
  setPaymentMethod:   (method: PaymentMethod) => void;
  setCashGiven:       (amount: number) => void;
  clearCart:          () => void;
  buildOrderPayload:  () => CreateOrderPayload;
  addToOfflineQueue:  (tx: OfflineTransaction) => void;
  removeFromQueue:    (id: string) => void;
  loadDraft:          () => Promise<void>;
}

const recompute = (items: CartItem[], globalDiscount: number): CartTotals =>
  calcCartTotals(items, globalDiscount);

const persistCart = (items: CartItem[], globalDiscount: number) => {
  offlineDB.saveCartDraft(items, globalDiscount).catch(() => {});
};

export const usePosStore = create<PosState>((set, get) => ({
  items:          [],
  globalDiscount: 0,
  totals:         calcCartTotals([]),
  paymentMethod:  'cash',
  cashGiven:      0,
  offlineQueue:   [],

  addItem: (product) => {
    const { items, globalDiscount } = get();
    const existing = items.find((i) => i.product._id === product._id);

    let updated: CartItem[];

    if (existing) {
      // Check stock limit
      if (existing.quantity >= product.stock) {
        return; // silently cap — caller shows toast
      }
      updated = items.map((i) =>
        i.product._id === product._id
          ? recalcItem({ ...i, quantity: i.quantity + 1 })
          : i
      );
    } else {
      const newItem: CartItem = {
        product,
        quantity:  1,
        unitPrice: product.price,
        discount:  0,
        subtotal:  round2(product.price),
      };
      updated = [...items, newItem];
    }

    const totals = recompute(updated, globalDiscount);
    set({ items: updated, totals });
    persistCart(updated, globalDiscount);
  },

  removeItem: (productId) => {
    const { items, globalDiscount } = get();
    const updated = items.filter((i) => i.product._id !== productId);
    const totals  = recompute(updated, globalDiscount);
    set({ items: updated, totals });
    persistCart(updated, globalDiscount);
  },

  updateQty: (productId, qty) => {
    const { items, globalDiscount } = get();
    if (qty <= 0) {
      get().removeItem(productId);
      return;
    }
    const updated = items.map((i) =>
      i.product._id === productId ? recalcItem({ ...i, quantity: qty }) : i
    );
    const totals = recompute(updated, globalDiscount);
    set({ items: updated, totals });
    persistCart(updated, globalDiscount);
  },

  updateItemDiscount: (productId, discount) => {
    const { items, globalDiscount } = get();
    const updated = items.map((i) =>
      i.product._id === productId
        ? recalcItem({ ...i, discount: Math.min(100, Math.max(0, discount)) })
        : i
    );
    const totals = recompute(updated, globalDiscount);
    set({ items: updated, totals });
    persistCart(updated, globalDiscount);
  },

  setGlobalDiscount: (amount) => {
    const { items } = get();
    const totals = recompute(items, amount);
    set({ globalDiscount: amount, totals });
    persistCart(items, amount);
  },

  setPaymentMethod: (method) => set({ paymentMethod: method }),

  setCashGiven: (amount) => set({ cashGiven: amount }),

  clearCart: () => {
    set({ items: [], globalDiscount: 0, totals: calcCartTotals([]), cashGiven: 0 });
    offlineDB.clearCartDraft().catch(() => {});
  },

  buildOrderPayload: (): CreateOrderPayload => {
    const { items, totals, paymentMethod, globalDiscount } = get();
    return {
      items: items.map((i) => ({
        product:   i.product._id,
        quantity:  i.quantity,
        unitPrice: i.unitPrice,
        subtotal:  i.subtotal,
      })),
      totalAmount:   totals.subtotal,
      discount:      round2(globalDiscount + totals.savings),
      finalAmount:   totals.total,
      paymentMethod,
    };
  },

  addToOfflineQueue: (tx) => {
    set((s) => ({ offlineQueue: [...s.offlineQueue, tx] }));
    offlineDB.addTransaction(tx).catch(() => {});
  },

  removeFromQueue: (id) => {
    set((s) => ({ offlineQueue: s.offlineQueue.filter((t) => t.id !== id) }));
    offlineDB.deleteTransaction(id).catch(() => {});
  },

  loadDraft: async () => {
    const draft = await offlineDB.loadCartDraft();
    if (draft) {
      const totals = recompute(draft.items, draft.globalDiscount);
      set({ items: draft.items, globalDiscount: draft.globalDiscount, totals });
    }
    // Load offline queue
    const queue = await offlineDB.getAllTransactions();
    set({ offlineQueue: queue });
  },
}));