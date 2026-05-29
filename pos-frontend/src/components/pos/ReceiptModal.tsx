// src/components/pos/ReceiptModal.tsx  — NEW file

import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useReactToPrint } from 'react-to-print';
import { X, Printer, CheckCircle } from 'lucide-react';
import { Order } from '@/types';
import { Receipt } from './Receipt';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/cart.utils';
import { useAuthStore } from '@/store/auth.store';

interface ReceiptModalProps {
  order:    Order | null;
  isOpen:   boolean;
  onClose:  () => void;
  onNewSale: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  isOpen,
  onClose,
  onNewSale,
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const { user }   = useAuthStore();

  const handlePrint = useReactToPrint({
    content: () => receiptRef.current,
    documentTitle: `Receipt-${order?.orderNumber ?? 'POS'}`,
    onAfterPrint:  () => console.log('Receipt printed.'),
  });

  if (!order) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-surface-800 border border-surface-700 rounded-2xl
                            w-full max-w-md shadow-2xl overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-surface-700">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-emerald-600/20 rounded-full flex items-center justify-center">
                    <CheckCircle size={20} className="text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-white font-bold">Sale Complete</p>
                    <p className="text-surface-400 text-xs">{order.orderNumber}</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="text-surface-400 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Summary */}
              <div className="p-5 space-y-4">
                <div className="bg-emerald-900/20 border border-emerald-700/50
                                rounded-xl p-4 text-center">
                  <p className="text-emerald-400 text-xs font-medium mb-1">Amount Collected</p>
                  <p className="text-emerald-300 text-3xl font-bold">
                    {formatCurrency(order.finalAmount)}
                  </p>
                  <p className="text-surface-400 text-xs mt-1 uppercase">
                    via {order.paymentMethod}
                  </p>
                </div>

                {/* Receipt preview */}
                <div className="bg-white rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                  <Receipt
                    ref={receiptRef}
                    order={order}
                    cashierName={user?.name}
                  />
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="ghost"
                    fullWidth
                    icon={<Printer size={16} />}
                    onClick={handlePrint}
                  >
                    Print Receipt
                  </Button>
                  <Button
                    variant="success"
                    fullWidth
                    onClick={() => {
                      onClose();
                      onNewSale();
                    }}
                  >
                    New Sale
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};