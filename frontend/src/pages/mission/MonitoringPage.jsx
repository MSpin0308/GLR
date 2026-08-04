import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Activity,
  Server,
  Cpu,
  HardDrive,
  Clock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Zap,
  Database,
  Globe,
  Bot
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function MonitoringPage() {
  const [health, setHealth] = useState(null);
  const [errorLogs, setErrorLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [healthRes, logsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/monitoring/health`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/logs?source=errors&lines=20`, { withCredentials: true })
      ]);
      setHealth(healthRes.data);
      setErrorLogs(logsRes.data.logs || []);
    } catch (error) {
      console.error('Failed to fetch monitoring data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleRestartService = async (serviceId) => {
    if (serviceId === 'clawdbot-gateway') {
      try {
        await axios.post(`${API_URL}/api/mission/config/restart-gateway`, {}, { withCredentials: true });
        toast.success('Gateway restarting...');
        setTimeout(fetchData, 3000);
      } catch (error) {
        toast.error('Failed to restart gateway');
      }
    } else {
      toast.info(`Restart ${serviceId} via supervisor`);
    }
  };

  const services = health?.services?.list || [];
  const metrics = health?.metrics || {};
  const runningCount = health?.services?.running || 0;
  const totalCount = health?.services?.total || 0;
  const errorCount = errorLogs.filter(l => l.level === 'ERROR').length;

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
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="monitoring-title">System Monitoring</h1>
            <p className="text-white/50 mt-1 text-sm">Real-time health, performance & services</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-monitoring-btn"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Health Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatusCard
            title="System Health"
            value={health?.status === 'healthy' ? 'Healthy' : health?.status === 'degraded' ? 'Degraded' : 'Critical'}
            subtitle={`${runningCount}/${totalCount} services`}
            icon={Activity}
            status={health?.status === 'healthy' ? 'success' : health?.status === 'degraded' ? 'warning' : 'danger'}
          />
          <StatusCard
            title="CPU Load"
            value={`${metrics.cpu_percent || 0}%`}
            subtitle={`Load: ${(metrics.load_avg || [0])[0]?.toFixed(2)}`}
            icon={Cpu}
            status={metrics.cpu_percent < 60 ? 'success' : metrics.cpu_percent < 85 ? 'warning' : 'danger'}
          />
          <StatusCard
            title="Memory"
            value={`${metrics.memory_percent || 0}%`}
            subtitle={`${Math.round(metrics.memory_used_mb || 0)} / ${Math.round(metrics.memory_total_mb || 0)} MB`}
            icon={HardDrive}
            status={metrics.memory_percent < 70 ? 'success' : metrics.memory_percent < 90 ? 'warning' : 'danger'}
          />
          <StatusCard
            title="Disk"
            value={`${metrics.disk_percent || 0}%`}
            subtitle={`${metrics.disk_used_gb || 0} / ${metrics.disk_total_gb || 0} GB`}
            icon={Database}
            status={metrics.disk_percent < 70 ? 'success' : metrics.disk_percent < 90 ? 'warning' : 'danger'}
          />
        </div>

        {/* Services Grid */}
        <GlassCard title="Services" subtitle={`${runningCount} of ${totalCount} running`} icon={Server}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {services.map((service) => (
              <div
                key={service.id}
                className={`p-4 rounded-xl border transition-all ${
                  service.status === 'running'
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-red-500/5 border-red-500/20'
                }`}
                data-testid={`service-${service.id}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      service.status === 'running'
                        ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50'
                        : 'bg-red-400'
                    }`} />
                    <div>
                      <h4 className="font-medium text-white text-sm">{service.name}</h4>
                      <p className="text-[10px] text-white/40 font-mono">
                        {service.pid ? `PID ${service.pid}` : ''}{service.uptime ? ` · ${service.uptime}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge className={`text-[10px] ${service.status === 'running'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                  }`}>
                    {service.status}
                  </Badge>
                </div>
                {(service.id === 'clawdbot-gateway') && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestartService(service.id)}
                    className="w-full mt-2 bg-white/5 border-white/10 text-white/60 hover:bg-white/10 text-xs h-7"
                    data-testid={`restart-${service.id}`}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" /> Restart
                  </Button>
                )}
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Agents Health */}
        {health?.agents && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-4">
            <Bot className="w-5 h-5 text-blue-400" />
            <div>
              <span className="text-sm text-white font-medium">Agent Fleet</span>
              <span className="text-xs text-white/40 ml-2">{health.agents.total_agents} agents configured</span>
            </div>
          </div>
        )}

        {/* Error Log */}
        <GlassCard
          title="Recent Errors"
          subtitle="Latest error log entries"
          icon={AlertTriangle}
          actions={
            <Badge className={errorCount === 0
              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
              : 'bg-red-500/20 text-red-400 border-red-500/30'
            }>
              {errorCount} errors
            </Badge>
          }
        >
          {errorLogs.length === 0 ? (
            <div className="text-center py-8 text-white/30">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-emerald-400/40" />
              <p className="text-sm">No recent errors</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {errorLogs.map((log, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-500/5 border border-red-500/15"
                  data-testid={`error-log-${idx}`}
                >
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white/70 font-mono break-all">{log.message}</p>
                    {log.timestamp && (
                      <p className="text-[10px] text-white/30 mt-1">{log.timestamp}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
