import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { ActivityStream } from '@/components/mission/ActivityStream';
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
  CheckCircle2,
  Clock,
  Server,
  Wifi,
  Heart,
  GitCommit,
  MessageSquare,
  AlertTriangle,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function DashboardPage() {
  const [status, setStatus] = useState(null);
  const [agents, setAgents] = useState([]);
  const [models, setModels] = useState([]);
  const [activities, setActivities] = useState([]);
  const [heartbeat, setHeartbeat] = useState(60);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [statusRes, agentsRes, modelsRes, logsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/agents`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/models`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/logs?lines=20`, { withCredentials: true })
      ]);
      
      setStatus(statusRes.data);
      setAgents(agentsRes.data.agents || []);
      setModels(modelsRes.data.models || []);
      
      // Convert logs to activity items
      const logActivities = (logsRes.data.logs || []).slice(0, 10).map((log, idx) => ({
        id: idx,
        type: log.level === 'ERROR' ? 'error' : 'info',
        message: log.message?.substring(0, 100) || '',
        time: log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'now'
      }));
      setActivities(logActivities);
      
      setHeartbeat(60); // Reset heartbeat
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 10 seconds
    const dataInterval = setInterval(fetchData, 10000);
    return () => clearInterval(dataInterval);
  }, [fetchData]);

  // Heartbeat countdown
  useEffect(() => {
    const heartbeatInterval = setInterval(() => {
      setHeartbeat(prev => (prev > 0 ? prev - 1 : 60));
    }, 1000);
    return () => clearInterval(heartbeatInterval);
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
    if (!window.confirm('Are you sure you want to stop the gateway?')) return;
    try {
      await axios.post(`${API_URL}/api/mission/actions/emergency-stop`, {}, { withCredentials: true });
      toast.success('Gateway stopped');
      setTimeout(fetchData, 1000);
    } catch (error) {
      toast.error('Failed to stop gateway');
    }
  };

  const handleClearSession = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/actions/clear-session`, {}, { withCredentials: true });
      toast.success('Session cleared');
    } catch (error) {
      toast.error('Failed to clear session');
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
  const bandwidth = status?.gateway?.running ? Math.floor(Math.random() * 30 + 20) : 0; // Simulated for now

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
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <Heart className={`w-4 h-4 ${heartbeat > 30 ? 'text-emerald-400' : 'text-amber-400'} ${heartbeat <= 10 ? 'animate-pulse' : ''}`} />
              <span className="text-sm text-white/60 font-mono">{heartbeat}s</span>
            </div>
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

        {/* Main Status Cards */}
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
            title="Bandwidth"
            value={`${bandwidth}%`}
            subtitle="Current capacity"
            icon={Wifi}
            status={bandwidth < 50 ? 'success' : bandwidth < 80 ? 'warning' : 'danger'}
            data-testid="bandwidth-card"
          >
            <div className="mt-3 h-2 rounded-full bg-white/10 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  bandwidth < 50 ? 'bg-emerald-400' : bandwidth < 80 ? 'bg-amber-400' : 'bg-red-400'
                }`}
                style={{ width: `${bandwidth}%` }}
              />
            </div>
          </StatusCard>
          
          <StatusCard
            title="Active Model"
            value={currentModel?.name?.split(' ')[0] || 'Unknown'}
            subtitle={status?.current_model?.split('/')[0] || ''}
            icon={Cpu}
            status="default"
            data-testid="model-status-card"
          />
          
          <StatusCard
            title="Agents"
            value={agents.length}
            subtitle={`${status?.fallbacks?.length || 0} fallbacks`}
            icon={Bot}
            status="default"
            data-testid="agents-status-card"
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
                onClick={handleClearSession}
                data-testid="clear-session-btn"
              >
                <RefreshCw className="w-4 h-4 mr-3" />
                Clear Session History
              </Button>

              <Link to="/workshop" className="block">
                <Button
                  className="w-full justify-start bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20"
                  data-testid="open-workshop-btn"
                >
                  <Activity className="w-4 h-4 mr-3" />
                  Open Workshop
                </Button>
              </Link>
            </div>
          </GlassCard>

          {/* Activity Stream */}
          <GlassCard 
            title="Activity Stream" 
            icon={Activity} 
            className="lg:col-span-2"
            actions={
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                Live
              </Badge>
            }
          >
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-2">
              {activities.length === 0 ? (
                <div className="text-center py-8 text-white/40">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No recent activity</p>
                </div>
              ) : (
                activities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/5 hover:border-white/10 transition-all"
                  >
                    <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                      activity.type === 'error' ? 'bg-red-400' : 'bg-emerald-400'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white/80 truncate">{activity.message}</p>
                      <p className="text-xs text-white/40 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>

        {/* Agents & Models Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Agents List */}
          <GlassCard title="Active Agents" icon={Bot} actions={
            <Link to="/agents" className="text-sm text-blue-400 hover:text-blue-300">View all</Link>
          }>
            <div className="space-y-3">
              {agents.slice(0, 3).map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all"
                  data-testid={`agent-${agent.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-3 h-3 rounded-full ${agent.is_default ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' : 'bg-white/20'}`} />
                    <div>
                      <p className="font-medium text-white">{agent.name}</p>
                      <p className="text-sm text-white/40 font-mono">{agent.model?.split('/').pop()}</p>
                    </div>
                  </div>
                  <Badge variant={agent.is_default ? 'default' : 'secondary'} className={agent.is_default ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-white/10 text-white/60'}>
                    {agent.is_default ? 'Primary' : 'Standby'}
                  </Badge>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Models Overview */}
          <GlassCard title="Available Models" icon={Cpu} actions={
            <Link to="/models" className="text-sm text-blue-400 hover:text-blue-300">View all</Link>
          }>
            <div className="grid grid-cols-2 gap-3">
              {models.slice(0, 4).map((model) => (
                <div
                  key={model.id}
                  className={`p-3 rounded-xl border transition-all ${
                    model.id === status?.current_model
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-white/5 border-white/5 hover:border-white/10'
                  }`}
                  data-testid={`model-${model.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <p className="font-medium text-white text-sm truncate flex-1">{model.name?.split(' ')[0]}</p>
                    {model.id === status?.current_model && (
                      <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 ml-2" />
                    )}
                  </div>
                  <p className="text-xs text-white/40 font-mono">{model.provider}</p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Activity Stream */}
        <ActivityStream maxItems={10} collapsed={false} />
      </div>
    </MissionLayout>
  );
}
