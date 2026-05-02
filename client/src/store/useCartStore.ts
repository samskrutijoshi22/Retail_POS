import { create } from 'zustand';
import { Product, CartItem } from '../types';

interface CartState {
  items: CartItem[];
  discount: number;
  totalAmount: number;
  finalAmount: number;
  
  // Actions
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  setDiscount: (amount: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discount: 0,
  totalAmount: 0,
  finalAmount: 0,

  addItem: (product, quantity = 1) => {
    const { items } = get();
    const existingItem = items.find((item) => item._id === product._id);

    let newItems;
    if (existingItem) {
      newItems = items.map((item) =>
        item._id === product._id
          ? {
              ...item,
              quantity: item.quantity + quantity,
              subtotal: (item.quantity + quantity) * item.price,
            }
          : item
      );
    } else {
      newItems = [
        ...items,
        {
          ...product,
          quantity,
          subtotal: product.price * quantity,
        },
      ];
    }

    const total = newItems.reduce((acc, item) => acc + item.subtotal, 0);
    set({
      items: newItems,
      totalAmount: total,
      finalAmount: Math.max(0, total - get().discount),
    });
  },

  removeItem: (productId) => {
    const newItems = get().items.filter((item) => item._id !== productId);
    const total = newItems.reduce((acc, item) => acc + item.subtotal, 0);
    set({
      items: newItems,
      totalAmount: total,
      finalAmount: Math.max(0, total - get().discount),
    });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) return get().removeItem(productId);
    
    const newItems = get().items.map((item) =>
      item._id === productId
        ? { ...item, quantity, subtotal: quantity * item.price }
        : item
    );
    const total = newItems.reduce((acc, item) => acc + item.subtotal, 0);
    set({
      items: newItems,
      totalAmount: total,
      finalAmount: Math.max(0, total - get().discount),
    });
  },

  setDiscount: (amount) => {
    set({
      discount: amount,
      finalAmount: Math.max(0, get().totalAmount - amount),
    });
  },

  clearCart: () => {
    set({
      items: [],
      discount: 0,
      totalAmount: 0,
      finalAmount: 0,
    });
  },
}));
