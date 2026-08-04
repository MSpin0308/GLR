import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricBadgeProps {
  value: number;
  isPositive?: boolean;
  className?: string;
}

export function MetricBadge({ value, isPositive = true, className }: MetricBadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium",
        isPositive ? "bg-accent/10 text-accent" : "bg-destructive/10 text-destructive",
        className
      )}
    >
      {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      <span>
        {isPositive ? "+" : ""}
        {value}%
      </span>
    </div>
  );
}
