import React from 'react';
import { cn } from '@/lib/utils';

export const GlassCard = ({
  title,
  subtitle,
  icon: Icon,
  actions,
  className,
  children,
  noPadding = false
}) => {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10",
        "transition-all duration-300",
        className
      )}
    >
      {title && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <Icon className="w-4 h-4 text-white/70" />
              </div>
            )}
            <div>
              <h3 className="font-heading font-semibold text-white">{title}</h3>
              {subtitle && (
                <p className="text-sm text-white/40">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && (
            <div className="flex items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={cn(!noPadding && "p-6")}>
        {children}
      </div>
    </div>
  );
};

export default GlassCard;
