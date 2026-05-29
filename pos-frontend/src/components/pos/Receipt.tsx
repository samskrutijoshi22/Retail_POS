// src/components/pos/Receipt.tsx  — NEW file

import React, { forwardRef } from 'react';
import { Order } from '@/types';
import { formatCurrency } from '@/utils/cart.utils';

interface ReceiptProps {
  order: Order;
  storeName?:    string;
  storeAddress?: string;
  cashierName?:  string;
}

// forwardRef so react-to-print can attach its ref
export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  (
    {
      order,
      storeName    = 'RetailPOS Store',
      storeAddress = '123 Main Street, Bengaluru',
      cashierName,
    },
    ref
  ) => {
    const printedAt = new Date().toLocaleString('en-IN');
    const cashier =
      cashierName ||
      (typeof order.cashier === 'object' ? order.cashier.name : 'Cashier');

    return (
      <div
        ref={ref}
        className="bg-white text-black font-mono text-xs leading-relaxed p-4"
        style={{ width: '80mm', minHeight: '100px' }}  // standard thermal width
      >
        {/* Store header */}
        <div className="text-center mb-3">
          <p className="font-bold text-sm uppercase tracking-wide">{storeName}</p>
          <p className="text-gray-600">{storeAddress}</p>
          <p className="text-gray-500 text-[10px] mt-1">GST: 29ABCDE1234F1Z5</p>
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Order meta */}
        <div className="flex justify-between mb-1">
          <span className="text-gray-600">Order #</span>
          <span className="font-semibold">{order.orderNumber}</span>
        </div>
        <div className="flex justify-between mb-1">
          <span className="text-gray-600">Date</span>
          <span>{new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
        </div>
        <div className="flex justify-between mb-1">
          <span className="text-gray-600">Time</span>
          <span>{new Date(order.createdAt).toLocaleTimeString('en-IN')}</span>
        </div>
        <div className="flex justify-between mb-1">
          <span className="text-gray-600">Cashier</span>
          <span>{cashier}</span>
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Items */}
        <div className="mb-2">
          <div className="flex justify-between font-bold text-[10px] uppercase mb-1">
            <span className="flex-1">Item</span>
            <span className="w-8 text-center">Qty</span>
            <span className="w-16 text-right">Price</span>
            <span className="w-16 text-right">Total</span>
          </div>

          {order.items.map((item, idx) => {
            const productName =
              typeof item.product === 'object'
                ? item.product.name
                : `Product #${idx + 1}`;
            return (
              <div key={idx} className="mb-1">
                <div className="flex justify-between items-start">
                  <span className="flex-1 pr-1 leading-tight">{productName}</span>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <span className="w-16 text-right">{formatCurrency(item.unitPrice)}</span>
                  <span className="w-16 text-right font-medium">{formatCurrency(item.subtotal)}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-dashed border-gray-400 my-2" />

        {/* Totals */}
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span>{formatCurrency(order.totalAmount)}</span>
          </div>

          {order.discount > 0 && (
            <div className="flex justify-between text-gray-700">
              <span>Discount</span>
              <span>-{formatCurrency(order.discount)}</span>
            </div>
          )}

          {/* Tax back-calculated from finalAmount */}
          <div className="flex justify-between text-gray-600">
            <span>GST (18%)</span>
            <span>
              {formatCurrency(
                order.finalAmount - (order.totalAmount - order.discount)
              )}
            </span>
          </div>

          <div className="border-t border-gray-300 my-1" />

          <div className="flex justify-between font-bold text-sm">
            <span>TOTAL</span>
            <span>{formatCurrency(order.finalAmount)}</span>
          </div>

          <div className="flex justify-between text-gray-600 text-[10px]">
            <span>Payment</span>
            <span className="uppercase">{order.paymentMethod}</span>
          </div>
        </div>

        <div className="border-t border-dashed border-gray-400 my-3" />

        {/* Footer */}
        <div className="text-center text-[10px] text-gray-500 space-y-1">
          <p>Thank you for shopping with us!</p>
          <p>Printed: {printedAt}</p>
          <p className="mt-2">* * * * * * * * * * * * *</p>
        </div>
      </div>
    );
  }
);

Receipt.displayName = 'Receipt';