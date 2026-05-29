// src/pages/DashboardPage.tsx  — NEW file

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ShoppingBag, TrendingUp, Users2,
  CreditCard, RefreshCw, AlertTriangle,
} from 'lucide-react';
import { dashboardApi } from '@/api/dashboard.api';
import { productsApi }  from '@/api/products.api';
import { StatCard }          from '@/components/dashboard/StatCard';
import { RevenueChart }      from '@/components/dashboard/RevenueChart';
import { PaymentChart }      from '@/components/dashboard/PaymentChart';
import { TopProductsTable }  from '@/components/dashboard/TopProductsTable';
import { Card, Skeleton }    from '@/components/ui';
import { formatCurrency }    from '@/utils/cart.utils';
import { Button }            from '@/components/ui/Button';

export const DashboardPage: React.FC = () => {
  const {
    data: statsData,
    isLoading: statsLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey:      ['dashboard-stats'],
    queryFn:       dashboardApi.getStats,
    staleTime:     60_000,
    refetchInterval: 5 * 60_000,   // auto-refresh every 5 min
  });

  const { data: lowStockData } = useQuery({
    queryKey:  ['inventory', 'low-stock'],
    queryFn:   productsApi.getLowStock,
    staleTime: 60_000,
  });

  const stats     = statsData?.data;
  const lowStockCount = lowStockData?.count ?? 0;

  if (isError) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 p-8 text-center">
        <AlertTriangle size={40} className="text-amber-400" />
        <p className="text-white font-semibold">Failed to load dashboard</p>
        <p className="text-surface-400 text-sm">
          Make sure the backend is running and the orders stats endpoint is available.
        </p>
        <Button variant="secondary" onClick={() => refetch()} icon={<RefreshCw size={16} />}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-white text-xl font-bold">Dashboard</h1>
          <p className="text-surface-400 text-sm">Today's performance at a glance</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={<RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />}
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-2/3 mb-3" />
              <Skeleton className="h-7 w-1/2 mb-2" />
              <Skeleton className="h-3 w-1/3" />
            </Card>
          ))
        ) : (
          <>
            <StatCard
              title="Today's Revenue"
              value={formatCurrency(stats?.today.revenue ?? 0)}
              subtitle="Completed sales only"
              icon={<TrendingUp size={20} />}
              color="blue"
              delay={0}
            />
            <StatCard
              title="Today's Orders"
              value={String(stats?.today.orders ?? 0)}
              subtitle="Transactions processed"
              icon={<ShoppingBag size={20} />}
              color="green"
              delay={0.07}
            />
            <StatCard
              title="Avg Order Value"
              value={formatCurrency(stats?.today.avgOrder ?? 0)}
              subtitle="Per transaction"
              icon={<CreditCard size={20} />}
              color="purple"
              delay={0.14}
            />
            <StatCard
              title="Low Stock Alerts"
              value={String(lowStockCount)}
              subtitle={lowStockCount > 0 ? 'Products need restock' : 'All levels healthy'}
              icon={<Users2 size={20} />}
              color="amber"
              delay={0.21}
            />
          </>
        )}
      </div>

      {/* Revenue chart */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-white font-semibold">Revenue — Last 7 Days</h2>
            <p className="text-surface-400 text-xs mt-0.5">Daily revenue and order volume</p>
          </div>
        </div>
        {statsLoading ? (
          <Skeleton className="h-64" />
        ) : (
          <RevenueChart data={stats?.dailyRevenue ?? []} />
        )}
      </Card>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Top products */}
        <Card>
          <h2 className="text-white font-semibold mb-4">Top Products by Revenue</h2>
          {statsLoading ? (
            <Skeleton className="h-48" lines={5} />
          ) : (
            <TopProductsTable data={stats?.topProducts ?? []} />
          )}
        </Card>

        {/* Payment breakdown */}
        <Card>
          <h2 className="text-white font-semibold mb-1">Payment Methods</h2>
          <p className="text-surface-400 text-xs mb-3">Last 7 days breakdown</p>
          {statsLoading ? (
            <Skeleton className="h-48" />
          ) : (
            <>
              <PaymentChart data={stats?.paymentBreakdown ?? []} />

              {/* Breakdown list */}
              <div className="mt-2 space-y-1">
                {(stats?.paymentBreakdown ?? []).map((p) => (
                  <div key={p._id} className="flex justify-between text-sm">
                    <span className="text-surface-400 capitalize">{p._id}</span>
                    <span className="text-white font-medium">
                      {p.count} orders · {formatCurrency(p.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};