import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Plus, Minus, Tag, ShoppingCart } from 'lucide-react';
import { usePosStore } from '@/store/pos.store';
import { formatCurrency } from '@/utils/cart.utils';
import { Button } from '@/components/ui/Button';
import { Divider, EmptyState } from '@/components/ui';
import toast from 'react-hot-toast';

interface CartPanelProps {
  onCheckout: () => void;
}

export const CartPanel: React.FC<CartPanelProps> = ({ onCheckout }) => {
  const {
    items,
    totals,
    globalDiscount,
    updateQty,
    removeItem,
    updateItemDiscount,
    setGlobalDiscount,
    clearCart,
  } = usePosStore();

  const [editingDiscount, setEditingDiscount] = useState<string | null>(null);
  const [globalDiscountInput, setGlobalDiscountInput] = useState('');
  const [showGlobalDiscount, setShowGlobalDiscount] = useState(false);

  const handleQtyChange = (productId: string, qty: number, stock: number) => {
    if (qty > stock) {
      toast.error(`Only ${stock} in stock.`);
      return;
    }
    updateQty(productId, qty);
  };

  const handleItemDiscountBlur = (productId: string, value: string) => {
    const pct = parseFloat(value);
    if (!isNaN(pct)) updateItemDiscount(productId, pct);
    setEditingDiscount(null);
  };

  const handleGlobalDiscountApply = () => {
    const amt = parseFloat(globalDiscountInput);
    if (!isNaN(amt) && amt >= 0) {
      setGlobalDiscount(amt);
      toast.success(`Discount of ${formatCurrency(amt)} applied.`);
    }
    setShowGlobalDiscount(false);
  };

  const handleClearCart = () => {
    if (!items.length) return;
    clearCart();
    toast.success('Cart cleared.');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShoppingCart size={18} className="text-brand-400" />
          <span className="font-semibold text-white">Cart</span>
          {totals.itemCount > 0 && (
            <span className="bg-brand-600 text-white text-xs px-2 py-0.5 rounded-full">
              {totals.itemCount}
            </span>
          )}
        </div>
        {items.length > 0 && (
          <button
            onClick={handleClearCart}
            className="text-red-400 hover:text-red-300 text-xs flex items-center gap-1
                       transition-colors"
            title="Clear cart (Ctrl+Backspace)"
          >
            <Trash2 size={12} /> Clear
          </button>
        )}
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
        <AnimatePresence initial={false}>
          {items.length === 0 ? (
            <EmptyState
              icon={<ShoppingCart size={32} />}
              title="Cart is empty"
              subtitle="Add products from the grid"
            />
          ) : (
            items.map((item) => (
              <motion.div
                key={item.product._id}
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{ duration: 0.15 }}
                className="bg-surface-900 rounded-lg p-3 border border-surface-700 space-y-2"
              >
                {/* Product name + remove */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">
                      {item.product.name}
                    </p>
                    <p className="text-surface-500 text-xs font-mono">{item.product.sku}</p>
                  </div>
                  <button
                    onClick={() => removeItem(item.product._id)}
                    className="text-surface-500 hover:text-red-400 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Qty controls + price */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleQtyChange(item.product._id, item.quantity - 1, item.product.stock)}
                      className="w-7 h-7 rounded-md bg-surface-700 hover:bg-surface-600
                                 flex items-center justify-center transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      type="number"
                      value={item.quantity}
                      min={1}
                      max={item.product.stock}
                      onChange={(e) =>
                        handleQtyChange(item.product._id, parseInt(e.target.value) || 1, item.product.stock)
                      }
                      className="w-10 text-center bg-surface-700 border border-surface-600
                                 text-white text-sm rounded-md py-1 focus:outline-none
                                 focus:ring-1 focus:ring-brand-500"
                    />
                    <button
                      onClick={() => handleQtyChange(item.product._id, item.quantity + 1, item.product.stock)}
                      className="w-7 h-7 rounded-md bg-surface-700 hover:bg-surface-600
                                 flex items-center justify-center transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-white text-sm font-semibold">
                      {formatCurrency(item.subtotal)}
                    </p>
                    <p className="text-surface-500 text-xs">
                      @ {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                </div>

                {/* Per-item discount */}
                <div className="flex items-center gap-2">
                  <Tag size={12} className="text-surface-500" />
                  {editingDiscount === item.product._id ? (
                    <input
                      type="number"
                      autoFocus
                      defaultValue={item.discount}
                      min={0}
                      max={100}
                      onBlur={(e) => handleItemDiscountBlur(item.product._id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter')
                          handleItemDiscountBlur(item.product._id, e.currentTarget.value);
                      }}
                      placeholder="Discount %"
                      className="w-20 text-xs bg-surface-700 border border-brand-500 text-white
                                 rounded px-2 py-0.5 focus:outline-none"
                    />
                  ) : (
                    <button
                      onClick={() => setEditingDiscount(item.product._id)}
                      className="text-xs text-surface-400 hover:text-brand-400 transition-colors"
                    >
                      {item.discount > 0
                        ? `${item.discount}% off`
                        : 'Add discount'}
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Totals */}
      {items.length > 0 && (
        <div className="mt-3 space-y-2">
          <Divider />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-surface-300">
              <span>Subtotal</span>
              <span>{formatCurrency(totals.subtotal)}</span>
            </div>

            {totals.savings > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Savings</span>
                <span>−{formatCurrency(totals.savings)}</span>
              </div>
            )}

            {/* Global discount toggle */}
            {showGlobalDiscount ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  autoFocus
                  value={globalDiscountInput}
                  onChange={(e) => setGlobalDiscountInput(e.target.value)}
                  placeholder="₹ amount"
                  className="flex-1 text-xs bg-surface-700 border border-surface-600
                             text-white rounded px-2 py-1.5 focus:outline-none
                             focus:ring-1 focus:ring-brand-500"
                />
                <Button size="sm" variant="success" onClick={handleGlobalDiscountApply}>
                  Apply
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowGlobalDiscount(false)}>
                  ✕
                </Button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setShowGlobalDiscount(true);
                  setGlobalDiscountInput(globalDiscount > 0 ? String(globalDiscount) : '');
                }}
                className="flex items-center gap-1 text-xs text-surface-400
                           hover:text-brand-400 transition-colors"
              >
                <Tag size={12} />
                {globalDiscount > 0
                  ? `Global discount: −${formatCurrency(globalDiscount)}`
                  : 'Add global discount'}
              </button>
            )}

            <div className="flex justify-between text-surface-300">
              <span>Tax (18% GST)</span>
              <span>{formatCurrency(totals.taxAmount)}</span>
            </div>
          </div>

          <Divider />

          <div className="flex justify-between text-white font-bold text-lg">
            <span>Total</span>
            <span className="text-brand-400">{formatCurrency(totals.total)}</span>
          </div>

          <Button
            fullWidth
            size="xl"
            variant="success"
            onClick={onCheckout}
            disabled={items.length === 0}
          >
            Checkout (F2)
          </Button>
        </div>
      )}
    </div>
  );
};