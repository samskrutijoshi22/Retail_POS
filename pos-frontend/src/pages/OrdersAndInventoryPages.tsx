import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { BarChart3, AlertTriangle } from 'lucide-react';
import { ordersApi } from '@/api/orders.api';
import { productsApi } from '@/api/products.api';
import { Badge, Card, Skeleton, EmptyState } from '@/components/ui';
import { formatCurrency } from '@/utils/cart.utils';
import { Order } from '@/types';

// ── Orders Page ────────────────────────────────────────────────────────────
export const OrdersPage: React.FC = () => {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['orders', page],
    queryFn:  () => ordersApi.getAll(page, 20),
    staleTime: 30_000,
  });

  const orders    = data?.data ?? [];
  const pagination = data?.pagination;

  const statusVariant = (s: Order['status']) =>
    s === 'completed' ? 'success' : s === 'refunded' ? 'warning' : 'danger';

  return (
    <div className="h-full flex flex-col p-6 gap-5 overflow-auto">
      <div>
        <h1 className="text-white text-xl font-bold">Orders</h1>
        <p className="text-surface-400 text-sm">{pagination?.total ?? 0} total orders</p>
      </div>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-700 bg-surface-900/50">
                {['Order #', 'Date', 'Items', 'Payment', 'Total', 'Status'].map((h) => (
                  <th key={h} className="text-left text-surface-400 font-medium px-4 py-3 text-xs uppercase">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {isLoading
                ? Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                : orders.map((order) => (
                    <motion.tr
                      key={order._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-700/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-brand-400 font-mono font-medium">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3 text-surface-400 text-xs">
                        {new Date(order.createdAt).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-white">
                        {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{order.paymentMethod.toUpperCase()}</Badge>
                      </td>
                      <td className="px-4 py-3 text-white font-semibold">
                        {formatCurrency(order.finalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </td>
                    </motion.tr>
                  ))}
            </tbody>
          </table>

          {!isLoading && orders.length === 0 && (
            <EmptyState
              icon={<BarChart3 size={40} />}
              title="No orders yet"
              subtitle="Completed orders will appear here"
            />
          )}
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-surface-700">
            <span className="text-surface-400 text-xs">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={!pagination.hasPrev}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 text-xs bg-surface-700 rounded disabled:opacity-40
                           hover:bg-surface-600 transition-colors"
              >
                Prev
              </button>
              <button
                disabled={!pagination.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 text-xs bg-surface-700 rounded disabled:opacity-40
                           hover:bg-surface-600 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

// ── Inventory Page ─────────────────────────────────────────────────────────
export const InventoryPage: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['inventory', 'low-stock'],
    queryFn:  productsApi.getLowStock,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });

  const items = data?.data ?? [];

  return (
    <div className="h-full flex flex-col p-6 gap-5 overflow-auto">
      <div className="flex items-center gap-3">
        <AlertTriangle size={20} className="text-amber-400" />
        <div>
          <h1 className="text-white text-xl font-bold">Low Stock Alerts</h1>
          <p className="text-surface-400 text-sm">{data?.count ?? 0} products need attention</p>
        </div>
      </div>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-700 bg-surface-900/50">
                {['Product', 'SKU', 'Category', 'In Stock', 'Threshold', 'Status'].map((h) => (
                  <th key={h} className="text-left text-surface-400 font-medium px-4 py-3 text-xs uppercase">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-700">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4" />
                        </td>
                      ))}
                    </tr>
                  ))
                : items.map((inv) => (
                    <motion.tr
                      key={inv._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-surface-700/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-white font-medium">{inv.product.name}</td>
                      <td className="px-4 py-3 text-surface-400 font-mono text-xs">
                        {inv.product.sku}
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{inv.product.category}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-bold text-lg ${inv.quantity === 0 ? 'text-red-400' : 'text-amber-400'}`}>
                          {inv.quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-surface-400">{inv.lowStockThreshold}</td>
                      <td className="px-4 py-3">
                        <Badge variant={inv.quantity === 0 ? 'danger' : 'warning'}>
                          {inv.quantity === 0 ? 'Out of stock' : 'Low stock'}
                        </Badge>
                      </td>
                    </motion.tr>
                  ))}
            </tbody>
          </table>

          {!isLoading && items.length === 0 && (
            <EmptyState
              icon={<AlertTriangle size={40} />}
              title="All stock levels are healthy"
              subtitle="Low stock items will appear here automatically"
            />
          )}
        </div>
      </Card>
    </div>
  );
};