import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  AlertTriangle,
  Info
} from 'lucide-react';

export function MoneySnapshot({ data }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getPercentageChange = (current, previous) => {
    if (!previous) return 0;
    return ((current - previous) / previous) * 100;
  };

  const getTrendIcon = (change) => {
    if (change > 0) return TrendingUp;
    if (change < 0) return TrendingDown;
    return Info;
  };

  const getTrendColor = (change, isRevenue = false) => {
    if (change === 0) return 'text-white/60';
    if (isRevenue) {
      return change > 0 ? 'text-emerald-400' : 'text-red-400';
    }
    return change > 0 ? 'text-red-400' : 'text-emerald-400';
  };

  return (
    <div className="space-y-6">
      {/* Revenue */}
      <div className="p-4 rounded-xl bg-white/5 border border-emerald-500/20">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-white/60">Revenue</h4>
          <Badge 
            className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
            title="Revenue compared to last period"
          >
            {getPercentageChange(data.revenue.current, data.revenue.previous).toFixed(1)}%
          </Badge>
        </div>
        
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-emerald-400">
            {formatCurrency(data.revenue.current)}
          </span>
          {data.revenue.previous && (
            <span className="text-sm text-white/40">
              vs {formatCurrency(data.revenue.previous)}
            </span>
          )}
        </div>
      </div>

      {/* Costs */}
      <div className="p-4 rounded-xl bg-white/5 border border-red-500/20">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-white/60">Costs</h4>
          <Badge 
            className="bg-red-500/20 text-red-400 border-red-500/30"
            title="Costs compared to last period"
          >
            {getPercentageChange(data.costs.current, data.costs.previous).toFixed(1)}%
          </Badge>
        </div>
        
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-red-400">
            {formatCurrency(data.costs.current)}
          </span>
          {data.costs.previous && (
            <span className="text-sm text-white/40">
              vs {formatCurrency(data.costs.previous)}
            </span>
          )}
        </div>
      </div>

      {/* Profit */}
      <div className="p-4 rounded-xl bg-white/5 border border-blue-500/20">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-white/60">Net Profit</h4>
          <Badge 
            className={`${
              data.profit.current >= 0 
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                : 'bg-red-500/20 text-red-400 border-red-500/30'
            }`}
            title="Profit compared to last period"
          >
            {getPercentageChange(data.profit.current, data.profit.previous).toFixed(1)}%
          </Badge>
        </div>
        
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`text-2xl font-bold ${
            data.profit.current >= 0 ? 'text-emerald-400' : 'text-red-400'
          }`}>
            {formatCurrency(data.profit.current)}
          </span>
          {data.profit.previous && (
            <span className="text-sm text-white/40">
              vs {formatCurrency(data.profit.previous)}
            </span>
          )}
        </div>
      </div>

      {/* Alert for negative profit */}
      {data.profit.current < 0 && (
        <Button
          className="w-full justify-start bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
          size="sm"
          title="View detailed cost breakdown and optimization suggestions"
        >
          <AlertTriangle className="w-4 h-4 mr-2" />
          View Cost Reduction Plan
        </Button>
      )}
    </div>
  );
}