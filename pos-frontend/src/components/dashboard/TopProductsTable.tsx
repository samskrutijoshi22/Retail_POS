// src/components/dashboard/TopProductsTable.tsx  — NEW file

import React from 'react';
import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { TopProduct } from '@/types';
import { formatCurrency } from '@/utils/cart.utils';

interface TopProductsTableProps {
  data: TopProduct[];
}

const MEDAL_COLORS = ['text-yellow-400', 'text-gray-300', 'text-amber-600'];

export const TopProductsTable: React.FC<TopProductsTableProps> = ({ data }) => {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-32 text-surface-500 text-sm">
        No sales data yet.
      </div>
    );
  }

  // Find max revenue for bar scaling
  const maxRevenue = Math.max(...data.map((p) => p.revenue));

  return (
    <div className="space-y-3">
      {data.map((product, idx) => (
        <motion.div
          key={product.productId}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.07 }}
          className="flex items-center gap-3"
        >
          {/* Rank */}
          <div className="w-6 flex-shrink-0 text-center">
            {idx < 3 ? (
              <Trophy size={14} className={MEDAL_COLORS[idx]} />
            ) : (
              <span className="text-surface-500 text-xs font-mono">{idx + 1}</span>
            )}
          </div>

          {/* Product info + bar */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <p className="text-white text-sm font-medium truncate pr-2">
                {product.name}
              </p>
              <div className="text-right flex-shrink-0">
                <p className="text-brand-400 text-sm font-semibold">
                  {formatCurrency(product.revenue)}
                </p>
                <p className="text-surface-500 text-xs">{product.unitsSold} units</p>
              </div>
            </div>

            {/* Revenue bar */}
            <div className="h-1.5 bg-surface-700 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(product.revenue / maxRevenue) * 100}%` }}
                transition={{ delay: idx * 0.07 + 0.2, duration: 0.5 }}
                className="h-full bg-brand-500 rounded-full"
              />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};