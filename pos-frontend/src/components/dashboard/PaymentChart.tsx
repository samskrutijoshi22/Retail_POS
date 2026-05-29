// src/components/dashboard/PaymentChart.tsx  — NEW file

import React from 'react';
import {
  PieChart, Pie, Cell, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { PaymentBreakdown } from '@/types';
import { formatCurrency } from '@/utils/cart.utils';

interface PaymentChartProps {
  data: PaymentBreakdown[];
}

const COLORS: Record<string, string> = {
  cash:  '#3b82f6',
  card:  '#10b981',
  upi:   '#f59e0b',
  other: '#8b5cf6',
};

const CustomTooltip = ({
  active, payload,
}: {
  active?: boolean;
  payload?: { name: string; value: number; payload: PaymentBreakdown }[];
}) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-surface-700 border border-surface-600 rounded-xl p-3 shadow-xl text-sm">
      <p className="text-white font-semibold capitalize mb-1">{item._id}</p>
      <p className="text-surface-300">{item.count} order{item.count !== 1 ? 's' : ''}</p>
      <p className="text-surface-300">{formatCurrency(item.revenue)}</p>
    </div>
  );
};

export const PaymentChart: React.FC<PaymentChartProps> = ({ data }) => {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-48 text-surface-500 text-sm">
        No payment data yet.
      </div>
    );
  }

  const chartData = data.map((d) => ({
    ...d,
    name:  d._id.charAt(0).toUpperCase() + d._id.slice(1),
    value: d.count,
  }));

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry) => (
              <Cell
                key={entry._id}
                fill={COLORS[entry._id] ?? '#64748b'}
                stroke="transparent"
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }}
            formatter={(value) => (
              <span className="text-surface-300">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};