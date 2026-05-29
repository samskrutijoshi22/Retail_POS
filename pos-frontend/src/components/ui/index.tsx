import React from 'react';

// ── Input ──────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?:   string;
  error?:   string;
  icon?:    React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label, error, icon, iconRight, className = '', ...props
}) => (
  <div className="flex flex-col gap-1">
    {label && (
      <label className="text-xs font-medium text-surface-300 uppercase tracking-wide">
        {label}
      </label>
    )}
    <div className="relative">
      {icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400">
          {icon}
        </div>
      )}
      <input
        className={`
          w-full bg-surface-800 border text-white placeholder-surface-500
          rounded-lg px-3 py-2.5 text-sm transition-colors duration-150
          focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent
          disabled:opacity-50 disabled:cursor-not-allowed
          ${error ? 'border-red-500' : 'border-surface-600 hover:border-surface-500'}
          ${icon    ? 'pl-9'  : ''}
          ${iconRight ? 'pr-9' : ''}
          ${className}
        `}
        {...props}
      />
      {iconRight && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400">
          {iconRight}
        </div>
      )}
    </div>
    {error && <p className="text-xs text-red-400">{error}</p>}
  </div>
);

// ── Badge ──────────────────────────────────────────────────────────────────
type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

const badgeClasses: Record<BadgeVariant, string> = {
  default: 'bg-surface-700 text-surface-300',
  success: 'bg-emerald-900/50 text-emerald-400 border border-emerald-700',
  warning: 'bg-amber-900/50  text-amber-400  border border-amber-700',
  danger:  'bg-red-900/50    text-red-400    border border-red-700',
  info:    'bg-blue-900/50   text-blue-400   border border-blue-700',
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default', children, className = ''
}) => (
  <span className={`
    inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
    ${badgeClasses[variant]} ${className}
  `}>
    {children}
  </span>
);

// ── Skeleton ───────────────────────────────────────────────────────────────
interface SkeletonProps {
  className?: string;
  lines?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', lines = 1 }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className={`animate-pulse bg-surface-700 rounded-md ${className}`}
      />
    ))}
  </div>
);

export const ProductCardSkeleton: React.FC = () => (
  <div className="bg-surface-800 rounded-xl p-4 space-y-3 border border-surface-700">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-3 w-1/2" />
    <div className="flex justify-between">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-5 w-1/4" />
    </div>
  </div>
);

// ── Card ───────────────────────────────────────────────────────────────────
interface CardProps {
  children:   React.ReactNode;
  className?: string;
  padding?:   boolean;
}

export const Card: React.FC<CardProps> = ({
  children, className = '', padding = true
}) => (
  <div className={`
    bg-surface-800 border border-surface-700 rounded-xl
    ${padding ? 'p-4' : ''}
    ${className}
  `}>
    {children}
  </div>
);

// ── Divider ────────────────────────────────────────────────────────────────
export const Divider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`border-t border-surface-700 ${className}`} />
);

// ── Empty State ────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon?:     React.ReactNode;
  title:     string;
  subtitle?: string;
  action?:   React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon, title, subtitle, action
}) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
    {icon && <div className="text-surface-500 mb-2">{icon}</div>}
    <p className="text-surface-200 font-medium">{title}</p>
    {subtitle && <p className="text-surface-500 text-sm max-w-xs">{subtitle}</p>}
    {action}
  </div>
);