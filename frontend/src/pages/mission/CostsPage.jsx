import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Cpu,
  Zap,
  AlertTriangle,
  Bell,
  Settings,
  BarChart3,
  PieChart,
  Calendar,
  Target,
  Wallet
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CostsPage() {
  const [budgetStatus, setBudgetStatus] = useState(null);
  const [modelPricing, setModelPricing] = useState({});
  const [loading, setLoading] = useState(true);
  const [showBudgetConfig, setShowBudgetConfig] = useState(false);
  const [budgetConfig, setBudgetConfig] = useState({
    daily_limit: 10,
    weekly_limit: 50,
    monthly_limit: 200,
    alert_threshold: 0.8,
    auto_pause: false,
    notifications: true
  });
  const [estimateInputs, setEstimateInputs] = useState({
    input_tokens: 1000,
    output_tokens: 500,
    model: 'emergent-claude/claude-sonnet-4-5'
  });
  const [estimate, setEstimate] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [budgetRes, costsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/budget/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/costs`, { withCredentials: true })
      ]);
      setBudgetStatus(budgetRes.data);
      setModelPricing(costsRes.data.model_pricing || {});
      if (budgetRes.data.config) {
        setBudgetConfig(budgetRes.data.config);
      }
    } catch (error) {
      console.error('Failed to fetch costs:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [fetchData]);

  const saveBudgetConfig = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/budget/config`, budgetConfig, { withCredentials: true });
      toast.success('Budget config saved');
      setShowBudgetConfig(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to save config');
    }
  };

  const calculateEstimate = async () => {
    try {
      const res = await axios.get(
        `${API_URL}/api/mission/budget/estimate?input_tokens=${estimateInputs.input_tokens}&output_tokens=${estimateInputs.output_tokens}&model=${encodeURIComponent(estimateInputs.model)}`,
        { withCredentials: true }
      );
      setEstimate(res.data);
    } catch (error) {
      toast.error('Failed to calculate estimate');
    }
  };

  const usage = budgetStatus?.usage || {};
  const alerts = budgetStatus?.alerts || [];

  // Sort models by cost
  const sortedModels = Object.entries(modelPricing).sort((a, b) => {
    const costA = (a[1].input_per_1m || 0) + (a[1].output_per_1m || 0);
    const costB = (b[1].input_per_1m || 0) + (b[1].output_per_1m || 0);
    return costA - costB;
  });

  if (loading) {
    return (
      <MissionLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
        </div>
      </MissionLayout>
    );
  }

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Cost Control Center</h1>
            <p className="text-white/50 mt-1">Monitor spending, set budgets, optimize costs</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBudgetConfig(!showBudgetConfig)}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <Settings className="w-4 h-4 mr-2" />
              Budget Settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-2">
            {alerts.map((alert, idx) => (
              <div
                key={idx}
                className={`flex items-center gap-3 p-4 rounded-xl border ${
                  alert.type === 'critical'
                    ? 'bg-red-500/10 border-red-500/30'
                    : 'bg-amber-500/10 border-amber-500/30'
                }`}
              >
                <AlertTriangle className={`w-5 h-5 ${
                  alert.type === 'critical' ? 'text-red-400' : 'text-amber-400'
                }`} />
                <div className="flex-1">
                  <p className={`font-medium ${
                    alert.type === 'critical' ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    {alert.message}
                  </p>
                </div>
                <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      alert.percentage >= 100 ? 'bg-red-400' : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.min(alert.percentage, 100)}%` }}
                  />
                </div>
                <span className="text-sm font-mono text-white/60">{alert.percentage}%</span>
              </div>
            ))}
          </div>
        )}

        {/* Budget Config Panel */}
        {showBudgetConfig && (
          <GlassCard title="Budget Configuration" icon={Target}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="text-sm text-white/60 block mb-2">Daily Limit ($)</label>
                <Input
                  type="number"
                  value={budgetConfig.daily_limit}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, daily_limit: parseFloat(e.target.value) })}
                  className="bg-black/20 border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-2">Weekly Limit ($)</label>
                <Input
                  type="number"
                  value={budgetConfig.weekly_limit}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, weekly_limit: parseFloat(e.target.value) })}
                  className="bg-black/20 border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-2">Monthly Limit ($)</label>
                <Input
                  type="number"
                  value={budgetConfig.monthly_limit}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, monthly_limit: parseFloat(e.target.value) })}
                  className="bg-black/20 border-white/10 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-white/60 block mb-2">Alert Threshold (%)</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={budgetConfig.alert_threshold * 100}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, alert_threshold: parseFloat(e.target.value) / 100 })}
                  className="bg-black/20 border-white/10 text-white"
                />
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={budgetConfig.auto_pause}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, auto_pause: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <label className="text-sm text-white/60">Auto-pause at limit</label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={budgetConfig.notifications}
                  onChange={(e) => setBudgetConfig({ ...budgetConfig, notifications: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <label className="text-sm text-white/60">Enable notifications</label>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={saveBudgetConfig} className="bg-emerald-600 hover:bg-emerald-500">
                Save Configuration
              </Button>
            </div>
          </GlassCard>
        )}

        {/* Spending Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatusCard
            title="Today's Spend"
            value={`$${(usage.daily?.total_cost || 0).toFixed(2)}`}
            subtitle={`Limit: $${budgetConfig.daily_limit}`}
            icon={Calendar}
            status={usage.daily?.total_cost > budgetConfig.daily_limit * 0.8 ? 'warning' : 'success'}
          >
            <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usage.daily?.total_cost > budgetConfig.daily_limit ? 'bg-red-400' :
                  usage.daily?.total_cost > budgetConfig.daily_limit * 0.8 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min((usage.daily?.total_cost || 0) / budgetConfig.daily_limit * 100, 100)}%` }}
              />
            </div>
          </StatusCard>

          <StatusCard
            title="This Week"
            value={`$${(usage.weekly?.total_cost || 0).toFixed(2)}`}
            subtitle={`Limit: $${budgetConfig.weekly_limit}`}
            icon={BarChart3}
            status={usage.weekly?.total_cost > budgetConfig.weekly_limit * 0.8 ? 'warning' : 'success'}
          >
            <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usage.weekly?.total_cost > budgetConfig.weekly_limit ? 'bg-red-400' :
                  usage.weekly?.total_cost > budgetConfig.weekly_limit * 0.8 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min((usage.weekly?.total_cost || 0) / budgetConfig.weekly_limit * 100, 100)}%` }}
              />
            </div>
          </StatusCard>

          <StatusCard
            title="This Month"
            value={`$${(usage.monthly?.total_cost || 0).toFixed(2)}`}
            subtitle={`Limit: $${budgetConfig.monthly_limit}`}
            icon={Wallet}
            status={usage.monthly?.total_cost > budgetConfig.monthly_limit * 0.8 ? 'warning' : 'success'}
          >
            <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usage.monthly?.total_cost > budgetConfig.monthly_limit ? 'bg-red-400' :
                  usage.monthly?.total_cost > budgetConfig.monthly_limit * 0.8 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min((usage.monthly?.total_cost || 0) / budgetConfig.monthly_limit * 100, 100)}%` }}
              />
            </div>
          </StatusCard>
        </div>

        {/* Cost Estimator */}
        <GlassCard title="Cost Estimator" subtitle="Estimate task costs before running" icon={Zap}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm text-white/60 block mb-2">Input Tokens</label>
              <Input
                type="number"
                value={estimateInputs.input_tokens}
                onChange={(e) => setEstimateInputs({ ...estimateInputs, input_tokens: parseInt(e.target.value) })}
                className="bg-black/20 border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-white/60 block mb-2">Output Tokens</label>
              <Input
                type="number"
                value={estimateInputs.output_tokens}
                onChange={(e) => setEstimateInputs({ ...estimateInputs, output_tokens: parseInt(e.target.value) })}
                className="bg-black/20 border-white/10 text-white"
              />
            </div>
            <div>
              <label className="text-sm text-white/60 block mb-2">Model</label>
              <select
                value={estimateInputs.model}
                onChange={(e) => setEstimateInputs({ ...estimateInputs, model: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
              >
                {sortedModels.map(([id]) => (
                  <option key={id} value={id}>{id.split('/').pop()}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={calculateEstimate} className="w-full bg-blue-600 hover:bg-blue-500">
                Calculate
              </Button>
            </div>
          </div>
          {estimate && (
            <div className="mt-4 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-white/50">Input Cost</p>
                  <p className="text-xl font-mono text-emerald-400">${estimate.input_cost?.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-sm text-white/50">Output Cost</p>
                  <p className="text-xl font-mono text-amber-400">${estimate.output_cost?.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-sm text-white/50">Total Cost</p>
                  <p className="text-2xl font-mono text-white font-bold">${estimate.total_cost?.toFixed(6)}</p>
                </div>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Model Pricing Table */}
        <GlassCard title="Model Pricing" subtitle="Cost per 1 million tokens" icon={DollarSign}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-sm font-medium text-white/50">Model</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Input</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Output</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Total</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-white/50">Cost Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sortedModels.map(([modelId, pricing]) => {
                  const inputCost = pricing.input_per_1m || 0;
                  const outputCost = pricing.output_per_1m || 0;
                  const totalCost = inputCost + outputCost;
                  const maxCost = sortedModels[sortedModels.length - 1]?.[1];
                  const maxTotal = (maxCost?.input_per_1m || 0) + (maxCost?.output_per_1m || 0);
                  const relativePercent = maxTotal > 0 ? (totalCost / maxTotal) * 100 : 0;

                  return (
                    <tr key={modelId} className="hover:bg-white/5 transition-colors">
                      <td className="py-4 px-4">
                        <p className="font-medium text-white">{modelId.split('/').pop()}</p>
                        <p className="text-xs text-white/40 font-mono">{modelId.split('/')[0]}</p>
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
                          <div className="w-20 h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                relativePercent < 20 ? 'bg-emerald-400' :
                                relativePercent < 50 ? 'bg-amber-400' : 'bg-red-400'
                              }`}
                              style={{ width: `${Math.max(relativePercent, 5)}%` }}
                            />
                          </div>
                          <Badge className={`text-xs ${
                            relativePercent < 20 ? 'bg-emerald-500/20 text-emerald-400' :
                            relativePercent < 50 ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                          }`}>
                            {relativePercent < 20 ? 'Cheap' : relativePercent < 50 ? 'Mid' : 'Premium'}
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>

        {/* Cost Tips */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-start gap-3">
              <TrendingDown className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-emerald-400">Use Cheap Models for Research</h4>
                <p className="text-sm text-emerald-200/70 mt-1">
                  Spawn the research agent with DeepSeek ($0.14/1M) for background tasks instead of Claude ($3/1M).
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-400">Gemini Flash is Free</h4>
                <p className="text-sm text-blue-200/70 mt-1">
                  Use quick-tasks agent with Gemini Flash for simple operations at zero cost.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MissionLayout>
  );
}
