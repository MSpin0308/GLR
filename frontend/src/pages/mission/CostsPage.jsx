import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Cpu,
  Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CostsPage() {
  const [costs, setCosts] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCosts = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/costs`, { withCredentials: true });
      setCosts(res.data);
    } catch (error) {
      toast.error('Failed to fetch costs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCosts();
  }, []);

  const modelPricing = costs?.model_pricing || {};

  // Sort models by cost (cheapest first)
  const sortedModels = Object.entries(modelPricing).sort((a, b) => {
    const costA = (a[1].input_per_1m || 0) + (a[1].output_per_1m || 0);
    const costB = (b[1].input_per_1m || 0) + (b[1].output_per_1m || 0);
    return costA - costB;
  });

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Costs</h1>
            <p className="text-white/50 mt-1">API cost tracking and model pricing</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchCosts}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-costs-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatusCard
            title="Active Sessions"
            value={costs?.summary?.sessions || 0}
            icon={Zap}
            status="default"
          />
          <StatusCard
            title="Models Configured"
            value={Object.keys(modelPricing).length}
            icon={Cpu}
            status="success"
          />
          <StatusCard
            title="Cheapest Model"
            value={sortedModels[0]?.[0]?.split('/').pop() || 'N/A'}
            subtitle="Lowest cost option"
            icon={TrendingDown}
            status="success"
          />
        </div>

        {/* Model Pricing Table */}
        <GlassCard title="Model Pricing" subtitle="Cost per 1 million tokens" icon={DollarSign}>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-4 text-sm font-medium text-white/50">Model</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Input Cost</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Output Cost</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Total (1M each)</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Relative Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sortedModels.map(([modelId, pricing], idx) => {
                    const inputCost = pricing.input_per_1m || 0;
                    const outputCost = pricing.output_per_1m || 0;
                    const totalCost = inputCost + outputCost;
                    const maxCost = sortedModels[sortedModels.length - 1]?.[1];
                    const maxTotal = (maxCost?.input_per_1m || 0) + (maxCost?.output_per_1m || 0);
                    const relativePercent = maxTotal > 0 ? (totalCost / maxTotal) * 100 : 0;

                    return (
                      <tr
                        key={modelId}
                        className="hover:bg-white/5 transition-colors"
                        data-testid={`cost-row-${modelId}`}
                      >
                        <td className="py-4 px-4">
                          <div>
                            <p className="font-medium text-white">{modelId.split('/').pop()}</p>
                            <p className="text-xs text-white/40 font-mono">{modelId.split('/')[0]}</p>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-emerald-400">
                          ${inputCost.toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-amber-400">
                          ${outputCost.toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-white">
                          ${totalCost.toFixed(2)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 justify-end">
                            <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  relativePercent < 20 ? 'bg-emerald-400' :
                                  relativePercent < 50 ? 'bg-amber-400' : 'bg-red-400'
                                }`}
                                style={{ width: `${Math.max(relativePercent, 5)}%` }}
                              />
                            </div>
                            <span className="text-xs text-white/40 w-12 text-right">
                              {relativePercent.toFixed(0)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        {/* Cost Tips */}
        <GlassCard title="Cost Optimization Tips" icon={TrendingDown}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <h4 className="font-medium text-emerald-400 mb-2">Use Cheaper Models for Research</h4>
              <p className="text-sm text-white/60">
                Spawn the <code className="text-emerald-400 bg-emerald-500/10 px-1 rounded">research</code> agent 
                for background tasks - it uses DeepSeek at a fraction of the cost.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <h4 className="font-medium text-blue-400 mb-2">Fallback Chain Saves Money</h4>
              <p className="text-sm text-white/60">
                When rate-limited, the system auto-switches to cheaper fallback models instead of failing.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <h4 className="font-medium text-amber-400 mb-2">Clear Sessions Regularly</h4>
              <p className="text-sm text-white/60">
                Large session histories increase token usage. Use <code className="text-amber-400 bg-amber-500/10 px-1 rounded">/compact</code> or clear sessions.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <h4 className="font-medium text-purple-400 mb-2">Gemini Flash is Free</h4>
              <p className="text-sm text-white/60">
                For simple tasks, use the <code className="text-purple-400 bg-purple-500/10 px-1 rounded">quick-tasks</code> agent 
                which uses Gemini Flash at no cost.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
