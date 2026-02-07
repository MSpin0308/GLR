import React from 'react';
import { cn } from '@/lib/utils';

export const StatusCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  status = 'default', // default, success, warning, danger
  className,
  children
}) => {
  const statusColors = {
    default: 'from-blue-500/20 to-transparent border-blue-500/20',
    success: 'from-emerald-500/20 to-transparent border-emerald-500/20',
    warning: 'from-amber-500/20 to-transparent border-amber-500/20',
    danger: 'from-red-500/20 to-transparent border-red-500/20'
  };

  const iconColors = {
    default: 'text-blue-400 bg-blue-500/20',
    success: 'text-emerald-400 bg-emerald-500/20',
    warning: 'text-amber-400 bg-amber-500/20',
    danger: 'text-red-400 bg-red-500/20'
  };

  const glowColors = {
    default: 'shadow-blue-500/20',
    success: 'shadow-emerald-500/20',
    warning: 'shadow-amber-500/20',
    danger: 'shadow-red-500/20'
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 p-6",
        "transition-all duration-300 hover:bg-white/[0.07] hover:border-white/20",
        `hover:shadow-lg ${glowColors[status]}`,
        "group",
        className
      )}
    >
      {/* Gradient glow background */}
      <div className={cn(
        "absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500",
        statusColors[status]
      )} />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-sm font-medium text-white/50 mb-1">{title}</p>
            <p className="text-3xl font-heading font-bold text-white tracking-tight">{value}</p>
            {subtitle && (
              <p className="text-sm text-white/40 mt-1">{subtitle}</p>
            )}
          </div>
          {Icon && (
            <div className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center",
              iconColors[status]
            )}>
              <Icon className="w-6 h-6" />
            </div>
          )}
        </div>

        {trend !== undefined && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-white/5">
            <span className={cn(
              "text-sm font-medium",
              trend >= 0 ? "text-emerald-400" : "text-red-400"
            )}>
              {trend >= 0 ? '+' : ''}{trend}%
            </span>
            {trendLabel && (
              <span className="text-sm text-white/40">{trendLabel}</span>
            )}
          </div>
        )}

        {children}
      </div>
    </div>
  );
};

export default StatusCard;
