import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  BarChart3,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  FileText,
  Bot,
  Calendar,
  Heart,
  AlertTriangle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function BusinessIntelligencePage() {
  const [overview, setOverview] = useState(null);
  const [productivity, setProductivity] = useState(null);
  const [agentAnalytics, setAgentAnalytics] = useState(null);
  const [knowledgeBase, setKnowledgeBase] = useState(null);
  const [costs, setCosts] = useState(null);
  const [health, setHealth] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAllData = useCallback(async () => {
    try {
      const [overviewRes, productivityRes, agentRes, kbRes, costsRes, healthRes, trendsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/bi/overview`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/productivity?days=30`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/agents`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/knowledge-base`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/costs?days=30`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/health`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/bi/trends`, { withCredentials: true })
      ]);
      
      setOverview(overviewRes.data);
      setProductivity(productivityRes.data);
      setAgentAnalytics(agentRes.data);
      setKnowledgeBase(kbRes.data);
      setCosts(costsRes.data);
      setHealth(healthRes.data);
      setTrends(trendsRes.data);
    } catch (error) {
      toast.error('Failed to load analytics');
      console.error('BI data error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-4 h-4 text-emerald-400" />;
      case 'down': return <TrendingDown className="w-4 h-4 text-red-400" />;
      default: return <Minus className="w-4 h-4 text-white/40" />;
    }
  };

  const SimpleBarChart = ({ data, height = 100 }) => {
    if (!data || data.length === 0) return null;
    const max = Math.max(...data.map(d => Math.max(d.created || 0, d.completed || 0)), 1);
    
    return (
      <div className="flex items-end gap-1" style={{ height }}>
        {data.slice(-14).map((d, i) => (
          <div key={i} className="flex-1 flex flex-col gap-0.5">
            <div
              className="bg-emerald-500/30 rounded-t"
              style={{ height: `${(d.completed / max) * 100}%`, minHeight: d.completed > 0 ? 4 : 0 }}
              title={`Completed: ${d.completed}`}
            />
            <div
              className="bg-blue-500/30 rounded-t"
              style={{ height: `${(d.created / max) * 100}%`, minHeight: d.created > 0 ? 4 : 0 }}
              title={`Created: ${d.created}`}
            />
          </div>
        ))}
      </div>
    );
  };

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
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Business Intelligence</h1>
            <p className="text-white/50 mt-1">Analytics and insights across all systems</p>
          </div>
          <Button
            variant="outline"
            onClick={fetchAllData}
            className="bg-white/5 border-white/10 text-white"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* System Health */}
        {health && (
          <div className={`p-4 rounded-xl border flex items-center gap-4 ${
            health.overall === 'healthy' ? 'bg-emerald-500/10 border-emerald-500/20' :
            'bg-amber-500/10 border-amber-500/20'
          }`}>
            {health.overall === 'healthy' ? (
              <Heart className="w-6 h-6 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            )}
            <div className="flex-1">
              <p className={`font-medium ${health.overall === 'healthy' ? 'text-emerald-400' : 'text-amber-400'}`}>
                System Status: {health.overall.toUpperCase()}
              </p>
              {health.issues && health.issues.length > 0 && (
                <p className="text-sm text-amber-200/70 mt-1">
                  {health.issues.join(', ')}
                </p>
              )}
            </div>
            <Badge className={`${
              health.gateway?.status === 'running' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
            }`}>
              Gateway: {health.gateway?.status}
            </Badge>
          </div>
        )}

        {/* Overview Cards */}
        {overview && (
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-white/50">Tasks</span>
                {trends && getTrendIcon(trends.tasks?.trend)}
              </div>
              <p className="text-3xl font-heading font-bold text-white">{overview.summary?.total_tasks || 0}</p>
              <div className="flex gap-2 mt-2 text-xs">
                <span className="text-emerald-400">{overview.summary?.tasks_completed || 0} done</span>
                <span className="text-blue-400">{overview.summary?.tasks_in_progress || 0} active</span>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-white/50">Documents</span>
                <FileText className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-3xl font-heading font-bold text-white">{overview.summary?.total_documents || 0}</p>
              <p className="text-xs text-white/40 mt-2">
                {overview.summary?.total_words?.toLocaleString() || 0} words indexed
              </p>
            </div>
            
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-white/50">Agent Convos</span>
                <Bot className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-3xl font-heading font-bold text-white">{overview.summary?.agent_conversations || 0}</p>
              <p className="text-xs text-white/40 mt-2">
                Inter-agent communications
              </p>
            </div>
            
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-white/50">Schedules</span>
                <Calendar className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-3xl font-heading font-bold text-white">{overview.summary?.scheduled_tasks || 0}</p>
              <p className="text-xs text-white/40 mt-2">
                {overview.summary?.enabled_schedules || 0} enabled
              </p>
            </div>
          </div>
        )}

        {/* Productivity Chart */}
        {productivity && (
          <GlassCard title="Productivity (Last 30 Days)" icon={BarChart3}>
            <div className="space-y-4">
              <div className="flex gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-blue-500/50" />
                  <span className="text-white/60">Created ({productivity.totals?.created || 0})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-emerald-500/50" />
                  <span className="text-white/60">Completed ({productivity.totals?.completed || 0})</span>
                </div>
              </div>
              <SimpleBarChart data={productivity.timeline} height={120} />
              <div className="flex justify-between text-xs text-white/30">
                <span>{productivity.timeline?.[0]?.date}</span>
                <span>{productivity.timeline?.[productivity.timeline.length - 1]?.date}</span>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Analysis */}
          {costs && (
            <GlassCard title="Cost Analysis (30 Days)" icon={DollarSign}>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-sm text-emerald-400/70 mb-1">Completed Tasks</p>
                    <p className="text-2xl font-bold text-emerald-400 font-mono">
                      ${costs.estimated_costs?.completed_tasks || '0.0000'}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <p className="text-sm text-amber-400/70 mb-1">Projected Remaining</p>
                    <p className="text-2xl font-bold text-amber-400 font-mono">
                      ${costs.estimated_costs?.projected_remaining || '0.0000'}
                    </p>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-white/10">
                  <h4 className="text-sm text-white/50 mb-3">Projections</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/60">Monthly Estimate:</span>
                    <span className="text-white font-mono">${costs.projections?.monthly || '0.00'}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-white/60">Quarterly Estimate:</span>
                    <span className="text-white font-mono">${costs.projections?.quarterly || '0.00'}</span>
                  </div>
                </div>
              </div>
            </GlassCard>
          )}

          {/* Knowledge Base Stats */}
          {knowledgeBase && (
            <GlassCard title="Knowledge Base" icon={FileText}>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-3 rounded-xl bg-white/5">
                    <p className="text-2xl font-bold text-white">{knowledgeBase.total_documents}</p>
                    <p className="text-xs text-white/40">Documents</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-white/5">
                    <p className="text-2xl font-bold text-white">{knowledgeBase.total_size_mb} MB</p>
                    <p className="text-xs text-white/40">Storage</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-white/5">
                    <p className="text-2xl font-bold text-white">{knowledgeBase.total_words?.toLocaleString()}</p>
                    <p className="text-xs text-white/40">Words</p>
                  </div>
                </div>
                
                {knowledgeBase.by_category && Object.keys(knowledgeBase.by_category).length > 0 && (
                  <div className="pt-4 border-t border-white/10">
                    <h4 className="text-sm text-white/50 mb-3">By Category</h4>
                    <div className="space-y-2">
                      {Object.entries(knowledgeBase.by_category).slice(0, 4).map(([cat, data]) => (
                        <div key={cat} className="flex items-center justify-between">
                          <span className="text-white/70">{cat}</span>
                          <Badge className="bg-white/10 text-white/60 border-white/10">
                            {data.count} docs
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Agent Analytics */}
        {agentAnalytics && (
          <GlassCard title="Agent Activity" icon={Bot}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="text-sm text-white/50 mb-3">Conversations</h4>
                <p className="text-3xl font-heading font-bold text-white">{agentAnalytics.total_conversations}</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="text-sm text-white/50 mb-3">Task Handoffs</h4>
                <p className="text-3xl font-heading font-bold text-white">{agentAnalytics.total_handoffs}</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h4 className="text-sm text-white/50 mb-3">Messages Sent</h4>
                <div className="space-y-1">
                  {Object.entries(agentAnalytics.messages || {}).map(([agent, count]) => (
                    <div key={agent} className="flex items-center justify-between text-sm">
                      <span className="text-white/60">{agent}</span>
                      <span className="text-white font-mono">{count}</span>
                    </div>
                  ))}
                  {Object.keys(agentAnalytics.messages || {}).length === 0 && (
                    <p className="text-white/40 text-sm">No messages yet</p>
                  )}
                </div>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Week-over-Week Trends */}
        {trends && (
          <GlassCard title="Week-over-Week Comparison" icon={TrendingUp}>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-white/50">Tasks Created</span>
                  {getTrendIcon(trends.tasks?.trend)}
                </div>
                <p className="text-2xl font-heading font-bold text-white">{trends.tasks?.this_week}</p>
                <p className="text-sm text-white/40 mt-1">
                  vs {trends.tasks?.last_week} last week
                  {trends.tasks?.change_percent !== 0 && (
                    <span className={trends.tasks?.change_percent > 0 ? 'text-emerald-400' : 'text-red-400'}>
                      {' '}({trends.tasks?.change_percent > 0 ? '+' : ''}{trends.tasks?.change_percent}%)
                    </span>
                  )}
                </p>
              </div>
              
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-white/50">Documents</span>
                  <FileText className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-2xl font-heading font-bold text-white">{trends.documents?.total}</p>
                <p className="text-sm text-white/40 mt-1">
                  {trends.documents?.recent} added this week
                </p>
              </div>
              
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-white/50">Agent Activity</span>
                  <Bot className="w-4 h-4 text-purple-400" />
                </div>
                <p className="text-2xl font-heading font-bold text-white">{trends.agent_activity?.conversations}</p>
                <p className="text-sm text-white/40 mt-1">
                  {trends.agent_activity?.handoffs} handoffs
                </p>
              </div>
            </div>
          </GlassCard>
        )}
      </div>
    </MissionLayout>
  );
}
