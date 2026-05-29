// src/pages/POSPage.tsx  — REPLACE your existing file
// Change: receipt modal added after successful checkout

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Order, Product } from '@/types';
import { usePosStore } from '@/store/pos.store';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { ProductGrid } from '@/components/pos/ProductGrid';
import { CartPanel } from '@/components/pos/CartPanel';
import { CheckoutModal } from '@/components/pos/CheckoutModal';
import { ReceiptModal } from '@/components/pos/ReceiptModal';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import toast from 'react-hot-toast';

export const POSPage: React.FC = () => {
  const { items, addItem, clearCart, loadDraft } = usePosStore();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastOrder,    setLastOrder]    = useState<Order | null>(null);
  const [receiptOpen,  setReceiptOpen]  = useState(false);

  // Load persisted cart draft on mount
  useEffect(() => { loadDraft(); }, [loadDraft]);

  // Global keyboard shortcuts
  useKeyboardShortcuts([
    {
      key: 'Backspace', ctrl: true,
      description: 'Clear cart',
      action: () => { clearCart(); toast.success('Cart cleared.'); },
    },
    {
      key: 'F2',
      description: 'Open checkout',
      action: () => { if (items.length > 0) setCheckoutOpen(true); },
    },
  ]);

  // Cart qty map for product grid badges
  const cartMap = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.product._id] = item.quantity;
    return acc;
  }, {});

  const handleAddProduct = (product: Product) => {
    const existing = items.find((i) => i.product._id === product._id);
    if (existing && existing.quantity >= product.stock) {
      toast.error(`Only ${product.stock} units in stock for "${product.name}".`);
      return;
    }
    addItem(product);
  };

  // Called when order is confirmed: show receipt
  const handleCheckoutSuccess = (order: Order) => {
    setCheckoutOpen(false);
    setLastOrder(order);
    setReceiptOpen(true);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: Product search + grid */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1,  x: 0  }}
        className="flex-1 min-w-0 p-4 overflow-hidden flex flex-col"
      >
        <ErrorBoundary>
          <ProductGrid onAddProduct={handleAddProduct} cartItems={cartMap} />
        </ErrorBoundary>
      </motion.div>

      {/* Right: Cart panel */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1,  x: 0 }}
        className="w-80 xl:w-96 flex-shrink-0 border-l border-surface-700
                   bg-surface-800 p-4 flex flex-col overflow-hidden"
      >
        <ErrorBoundary>
          <CartPanel onCheckout={() => setCheckoutOpen(true)} />
        </ErrorBoundary>
      </motion.div>

      {/* Checkout modal */}
      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={handleCheckoutSuccess}
      />

      {/* Receipt modal — shown after successful checkout */}
      <ReceiptModal
        isOpen={receiptOpen}
        order={lastOrder}
        onClose={() => setReceiptOpen(false)}
        onNewSale={() => { setReceiptOpen(false); setLastOrder(null); }}
      />
    </div>
  );
};