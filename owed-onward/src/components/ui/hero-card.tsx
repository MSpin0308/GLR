import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface HeroCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive?: boolean;
  };
  actions?: React.ReactNode;
}

const HeroCard = React.forwardRef<HTMLDivElement, HeroCardProps>(
  ({ className, title, value, subtitle, trend, actions, children, ...props }, ref) => {
    return (
      <Card
        ref={ref}
        className={cn(
          "shadow-card-xl hover:shadow-card-2xl bg-gradient-to-br from-primary via-primary to-primary-dark text-primary-foreground overflow-hidden relative transition-all duration-300",
          className
        )}
        {...props}
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none" />
        <CardContent className="p-8 relative z-10">
          <div className="space-y-6">
            <div>
              <p className="text-sm font-semibold opacity-90 uppercase tracking-wider">{title}</p>
              <div className="flex items-baseline gap-4 mt-3">
                <h2 className="text-6xl font-bold tracking-tighter">{value}</h2>
                {trend && (
                  <span
                    className={cn(
                      "text-base font-bold px-3 py-1.5 rounded-full backdrop-blur-sm",
                      trend.isPositive
                        ? "bg-accent/30 text-accent-foreground border border-accent/30"
                        : "bg-destructive/30 text-destructive-foreground border border-destructive/30"
                    )}
                  >
                    {trend.isPositive ? "+" : ""}
                    {trend.value}%
                  </span>
                )}
              </div>
              {subtitle && <p className="text-sm opacity-90 mt-3 font-medium">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-3 pt-2">{actions}</div>}
            {children}
          </div>
        </CardContent>
      </Card>
    );
  }
);
HeroCard.displayName = "HeroCard";

export { HeroCard };
