import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { StatusCard } from '@/components/mission/StatusCard';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Activity,
  Bot,
  Cpu,
  DollarSign,
  Zap,
  RefreshCw,
  PlayCircle,
  StopCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Server
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function DashboardPage() {
  const [status, setStatus] = useState(null);
  const [agents, setAgents] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [statusRes, agentsRes, modelsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/agents`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/models`, { withCredentials: true })
      ]);
      
      setStatus(statusRes.data);
      setAgents(agentsRes.data.agents || []);
      setModels(modelsRes.data.models || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to fetch status');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleRestartGateway = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/config/restart-gateway`, {}, { withCredentials: true });
      toast.success('Gateway restarting...');
      setTimeout(fetchData, 3000);
    } catch (error) {
      toast.error('Failed to restart gateway');
    }
  };

  const handleEmergencyStop = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/actions/emergency-stop`, {}, { withCredentials: true });
      toast.success('Gateway stopped');
      setTimeout(fetchData, 1000);
    } catch (error) {
      toast.error('Failed to stop gateway');
    }
  };

  if (loading) {
    return (
      <MissionLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
            <p className="text-white/60">Loading Mission Control...</p>
          </div>
        </div>
      </MissionLayout>
    );
  }

  const currentModel = models.find(m => m.id === status?.current_model);

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Mission Control</h1>
            <p className="text-white/50 mt-1">Wednesday AI Command Center</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              data-testid="refresh-btn"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Status Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatusCard
            title="Gateway Status"
            value={status?.gateway?.running ? 'Online' : 'Offline'}
            subtitle={status?.gateway?.pid ? `PID: ${status.gateway.pid}` : 'Not running'}
            icon={Server}
            status={status?.gateway?.running ? 'success' : 'danger'}
            data-testid="gateway-status-card"
          />
          
          <StatusCard
            title="Active Model"
            value={currentModel?.name || 'Unknown'}
            subtitle={status?.current_model?.split('/')[0] || ''}
            icon={Cpu}
            status="default"
            data-testid="model-status-card"
          />
          
          <StatusCard
            title="Agents"
            value={agents.length}
            subtitle={`${status?.fallbacks?.length || 0} fallbacks configured`}
            icon={Bot}
            status="default"
            data-testid="agents-status-card"
          />
          
          <StatusCard
            title="Workspace"
            value="Active"
            subtitle={status?.workspace || '~/clawd'}
            icon={Activity}
            status="success"
            data-testid="workspace-status-card"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <GlassCard title="Quick Actions" icon={Zap} className="lg:col-span-1">
            <div className="space-y-3">
              <Button
                className="w-full justify-start bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
                onClick={handleRestartGateway}
                data-testid="restart-gateway-btn"
              >
                <PlayCircle className="w-4 h-4 mr-3" />
                Restart Gateway
              </Button>
              
              <Button
                className="w-full justify-start bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
                onClick={handleEmergencyStop}
                data-testid="emergency-stop-btn"
              >
                <StopCircle className="w-4 h-4 mr-3" />
                Emergency Stop
              </Button>
              
              <Button
                className="w-full justify-start bg-white/5 hover:bg-white/10 text-white border border-white/10"
                onClick={async () => {
                  await axios.post(`${API_URL}/api/mission/actions/clear-session`, {}, { withCredentials: true });
                  toast.success('Session cleared');
                }}
                data-testid="clear-session-btn"
              >
                <RefreshCw className="w-4 h-4 mr-3" />
                Clear Session History
              </Button>
            </div>
          </GlassCard>

          {/* Agents List */}
          <GlassCard title="Active Agents" icon={Bot} className="lg:col-span-2">
            <div className="space-y-3">
              {agents.map((agent, idx) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all"
                  data-testid={`agent-${agent.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${agent.is_default ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' : 'bg-white/20'}`} />
                    <div>
                      <p className="font-medium text-white">{agent.name}</p>
                      <p className="text-sm text-white/40 font-mono">{agent.model}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={agent.is_default ? 'default' : 'secondary'} className={agent.is_default ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-white/10 text-white/60'}>
                      {agent.is_default ? 'Primary' : 'Standby'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Models Overview */}
        <GlassCard title="Available Models" subtitle={`${models.length} models configured`} icon={Cpu}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.slice(0, 6).map((model) => (
              <div
                key={model.id}
                className={`p-4 rounded-xl border transition-all ${
                  model.id === status?.current_model
                    ? 'bg-blue-500/10 border-blue-500/30'
                    : 'bg-white/5 border-white/5 hover:border-white/10'
                }`}
                data-testid={`model-${model.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium text-white">{model.name}</p>
                    <p className="text-xs text-white/40 font-mono">{model.provider}</p>
                  </div>
                  {model.id === status?.current_model && (
                    <CheckCircle2 className="w-5 h-5 text-blue-400" />
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs text-white/50">
                  <span>In: ${model.cost_input?.toFixed(2) || '0'}/1M</span>
                  <span>Out: ${model.cost_output?.toFixed(2) || '0'}/1M</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
