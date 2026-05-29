// src/components/dashboard/StatCard.tsx  — NEW file

import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title:      string;
  value:      string;
  subtitle?:  string;
  icon:       React.ReactNode;
  trend?:     number;     // positive = up, negative = down
  color?:     'blue' | 'green' | 'amber' | 'purple';
  delay?:     number;
}

const colorMap = {
  blue:   { bg: 'bg-blue-600/10',   icon: 'text-blue-400',   border: 'border-blue-600/20' },
  green:  { bg: 'bg-emerald-600/10',icon: 'text-emerald-400',border: 'border-emerald-600/20' },
  amber:  { bg: 'bg-amber-600/10',  icon: 'text-amber-400',  border: 'border-amber-600/20' },
  purple: { bg: 'bg-purple-600/10', icon: 'text-purple-400', border: 'border-purple-600/20' },
};

export const StatCard: React.FC<StatCardProps> = ({
  title, value, subtitle, icon, trend, color = 'blue', delay = 0,
}) => {
  const c = colorMap[color];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className={`bg-surface-800 border ${c.border} rounded-2xl p-5 flex flex-col gap-3`}
    >
      <div className="flex items-center justify-between">
        <p className="text-surface-400 text-sm font-medium">{title}</p>
        <div className={`w-10 h-10 ${c.bg} rounded-xl flex items-center justify-center ${c.icon}`}>
          {icon}
        </div>
      </div>

      <div>
        <p className="text-white text-2xl font-bold">{value}</p>
        {subtitle && (
          <p className="text-surface-500 text-xs mt-0.5">{subtitle}</p>
        )}
      </div>

      {trend !== undefined && (
        <div className={`flex items-center gap-1 text-xs font-medium
          ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
        >
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend).toFixed(1)}% vs yesterday
        </div>
      )}
    </motion.div>
  );
};