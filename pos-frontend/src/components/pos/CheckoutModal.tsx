// src/components/pos/CheckoutModal.tsx  — REPLACE your existing file
// Key change: calls onSuccess with the completed Order object for receipt display

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard, Banknote, Smartphone, Receipt } from 'lucide-react';
import { usePosStore } from '@/store/pos.store';
import { formatCurrency, calcChange } from '@/utils/cart.utils';
import { Button } from '@/components/ui/Button';
import { Divider } from '@/components/ui';
import { PaymentMethod, Order } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/api/orders.api';
import { useNetworkStore } from '@/store/network.store';
import { OfflineTransaction } from '@/types';
import toast from 'react-hot-toast';
import { PRODUCTS_KEY } from '@/hooks/useProducts';

interface CheckoutModalProps {
  isOpen:     boolean;
  onClose:    () => void;
  onSuccess:  (order: Order) => void;   // now passes completed order
}

const PAYMENT_METHODS: { method: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { method: 'cash',  label: 'Cash',  icon: <Banknote   size={20} /> },
  { method: 'card',  label: 'Card',  icon: <CreditCard size={20} /> },
  { method: 'upi',   label: 'UPI',   icon: <Smartphone size={20} /> },
  { method: 'other', label: 'Other', icon: <Receipt    size={20} /> },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen, onClose, onSuccess,
}) => {
  const {
    items, totals, paymentMethod,
    setPaymentMethod, setCashGiven,
    buildOrderPayload, clearCart, addToOfflineQueue,
  } = usePosStore();

  const { isOnline }  = useNetworkStore();
  const queryClient   = useQueryClient();

  const [cashInput, setCashInput] = useState('');

  const change = paymentMethod === 'cash'
    ? calcChange(parseFloat(cashInput) || 0, totals.total)
    : 0;

  const cashInsufficient =
    paymentMethod === 'cash' &&
    cashInput !== '' &&
    (parseFloat(cashInput) || 0) < totals.total;

  useEffect(() => {
    setCashGiven(parseFloat(cashInput) || 0);
  }, [cashInput, setCashGiven]);

  useEffect(() => {
    if (isOpen) setCashInput('');
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: (res) => {
      toast.success(`Order ${res.data.orderNumber} completed!`);
      clearCart();
      queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      onSuccess(res.data);   // pass order to parent for receipt
    },
    onError: () => {
      toast.error('Order failed. Please try again.');
    },
  });

  const completeOrder = () => {
    const payload = buildOrderPayload();
    if (!payload.items.length) {
      toast.error('Cart is empty.');
      return;
    }

    if (isOnline) {
      mutation.mutate(payload);
    } else {
      const offlineTx: OfflineTransaction = {
        id:        `offline_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        payload,
        createdAt: new Date().toISOString(),
        retries:   0,
      };
      addToOfflineQueue(offlineTx);
      toast.success('Saved offline. Will sync when connected.', { duration: 5000 });
      clearCart();
      onClose();
    }
  };

  // Keyboard: F2 / Ctrl+Enter = confirm, Escape = close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'F2' || (e.key === 'Enter' && e.ctrlKey)) {
        e.preventDefault();
        if (!cashInsufficient && !mutation.isPending) completeOrder();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, cashInsufficient, mutation.isPending]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-surface-800 border border-surface-700 rounded-2xl
                            w-full max-w-md shadow-2xl overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-surface-700">
                <h2 className="text-white font-bold text-lg">Checkout</h2>
                <button onClick={onClose} className="text-surface-400 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 space-y-5">
                {/* Order summary */}
                <div className="bg-surface-900 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm text-surface-300">
                    <span>{totals.itemCount} item{totals.itemCount !== 1 ? 's' : ''}</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                  </div>
                  {totals.savings > 0 && (
                    <div className="flex justify-between text-sm text-emerald-400">
                      <span>Discounts</span>
                      <span>−{formatCurrency(totals.savings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-surface-300">
                    <span>GST (18%)</span>
                    <span>{formatCurrency(totals.taxAmount)}</span>
                  </div>
                  <Divider className="my-1" />
                  <div className="flex justify-between text-white font-bold text-xl">
                    <span>Total</span>
                    <span className="text-brand-400">{formatCurrency(totals.total)}</span>
                  </div>
                </div>

                {/* Payment method */}
                <div>
                  <p className="text-surface-400 text-xs uppercase tracking-wide mb-2 font-medium">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {PAYMENT_METHODS.map(({ method, label, icon }) => (
                      <button
                        key={method}
                        onClick={() => setPaymentMethod(method)}
                        className={`
                          flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs
                          font-medium transition-colors border
                          ${paymentMethod === method
                            ? 'bg-brand-600 border-brand-500 text-white'
                            : 'bg-surface-900 border-surface-700 text-surface-300 hover:border-surface-500'}
                        `}
                      >
                        {icon}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cash input */}
                {paymentMethod === 'cash' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-3"
                  >
                    <div>
                      <label className="text-surface-400 text-xs uppercase tracking-wide
                                        font-medium block mb-1.5">
                        Cash Received
                      </label>
                      <input
                        autoFocus
                        type="number"
                        value={cashInput}
                        onChange={(e) => setCashInput(e.target.value)}
                        placeholder={`Min ${formatCurrency(totals.total)}`}
                        className={`
                          w-full bg-surface-900 border text-white text-xl font-bold
                          rounded-xl px-4 py-3 text-center focus:outline-none
                          focus:ring-2 focus:ring-brand-500 transition-colors
                          placeholder-surface-600
                          ${cashInsufficient ? 'border-red-500' : 'border-surface-600'}
                        `}
                      />
                      {cashInsufficient && (
                        <p className="text-red-400 text-xs mt-1 text-center">
                          Insufficient amount
                        </p>
                      )}
                    </div>

                    {cashInput && !cashInsufficient && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-emerald-900/30 border border-emerald-700 rounded-xl p-4 text-center"
                      >
                        <p className="text-emerald-400 text-xs font-medium mb-1">Change to return</p>
                        <p className="text-emerald-300 text-3xl font-bold">
                          {formatCurrency(change)}
                        </p>
                      </motion.div>
                    )}
                  </motion.div>
                )}

                {/* Confirm */}
                <Button
                  fullWidth size="xl" variant="success"
                  loading={mutation.isPending}
                  disabled={cashInsufficient || mutation.isPending}
                  onClick={completeOrder}
                >
                  {mutation.isPending
                    ? 'Processing...'
                    : `Complete Sale · ${formatCurrency(totals.total)}`}
                </Button>
                <p className="text-surface-500 text-xs text-center">
                  Press F2 or Ctrl+Enter to confirm
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};