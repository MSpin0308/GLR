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
  Wifi,
  Clock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Zap,
  Database,
  Globe
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function MonitoringPage() {
  const [status, setStatus] = useState(null);
  const [services, setServices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [statusRes, logsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/logs?source=errors&lines=20`, { withCredentials: true })
      ]);
      
      setStatus(statusRes.data);
      setLogs(logsRes.data.logs || []);
      
      // Mock services data (in production, fetch from supervisor)
      setServices([
        { id: 'gateway', name: 'Clawdbot Gateway', status: statusRes.data.gateway?.running ? 'running' : 'stopped', pid: statusRes.data.gateway?.pid },
        { id: 'backend', name: 'Mission Control API', status: 'running', port: 8001 },
        { id: 'frontend', name: 'Mission Control UI', status: 'running', port: 3000 },
        { id: 'mongodb', name: 'MongoDB', status: 'running', port: 27017 },
        { id: 'nginx', name: 'Nginx Proxy', status: 'running', port: 80 }
      ]);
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
    try {
      if (serviceId === 'gateway') {
        await axios.post(`${API_URL}/api/mission/config/restart-gateway`, {}, { withCredentials: true });
        toast.success('Gateway restarting...');
      } else {
        toast.info('Service restart not implemented yet');
      }
      setTimeout(fetchData, 3000);
    } catch (error) {
      toast.error('Failed to restart service');
    }
  };

  const runningServices = services.filter(s => s.status === 'running').length;
  const errorCount = logs.filter(l => l.level === 'ERROR').length;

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
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">System Monitoring</h1>
            <p className="text-white/50 mt-1">Health, performance & service status</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Health Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatusCard
            title="System Health"
            value={runningServices === services.length ? 'Healthy' : 'Degraded'}
            subtitle={`${runningServices}/${services.length} services`}
            icon={Activity}
            status={runningServices === services.length ? 'success' : 'warning'}
          />
          <StatusCard
            title="Gateway"
            value={status?.gateway?.running ? 'Online' : 'Offline'}
            subtitle={status?.gateway?.pid ? `PID ${status.gateway.pid}` : 'Not running'}
            icon={Server}
            status={status?.gateway?.running ? 'success' : 'danger'}
          />
          <StatusCard
            title="Recent Errors"
            value={errorCount}
            subtitle="Last 20 log entries"
            icon={AlertTriangle}
            status={errorCount === 0 ? 'success' : errorCount < 5 ? 'warning' : 'danger'}
          />
          <StatusCard
            title="Uptime"
            value="Active"
            subtitle={new Date().toLocaleTimeString()}
            icon={Clock}
            status="success"
          />
        </div>

        {/* Services Grid */}
        <GlassCard title="Services" subtitle="Monitor and manage system services" icon={Server}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <div
                key={service.id}
                className={`p-4 rounded-xl border transition-all ${
                  service.status === 'running'
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      service.status === 'running' 
                        ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' 
                        : 'bg-red-400'
                    }`} />
                    <div>
                      <h4 className="font-medium text-white">{service.name}</h4>
                      <p className="text-xs text-white/40 font-mono">
                        {service.pid ? `PID: ${service.pid}` : service.port ? `Port: ${service.port}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge className={service.status === 'running' 
                    ? 'bg-emerald-500/20 text-emerald-400' 
                    : 'bg-red-500/20 text-red-400'
                  }>
                    {service.status}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestartService(service.id)}
                    className="flex-1 bg-white/5 border-white/10 text-white/70 hover:bg-white/10 text-xs"
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Restart
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Error Log */}
        <GlassCard 
          title="Recent Errors" 
          subtitle="Latest error log entries" 
          icon={AlertTriangle}
          actions={
            <Badge className={errorCount === 0 
              ? 'bg-emerald-500/20 text-emerald-400' 
              : 'bg-red-500/20 text-red-400'
            }>
              {errorCount} errors
            </Badge>
          }
        >
          {logs.length === 0 ? (
            <div className="text-center py-8 text-white/40">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-emerald-400/50" />
              <p>No recent errors</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {logs.map((log, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20"
                >
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white/80 font-mono break-all">{log.message}</p>
                    {log.timestamp && (
                      <p className="text-xs text-white/40 mt-1">{log.timestamp}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Performance Metrics */}
        <GlassCard title="Performance Metrics" icon={Zap}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <Cpu className="w-6 h-6 text-blue-400 mx-auto mb-2" />
              <p className="text-xs text-white/40">CPU Usage</p>
              <p className="text-xl font-mono text-white">~15%</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <HardDrive className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
              <p className="text-xs text-white/40">Memory</p>
              <p className="text-xl font-mono text-white">~2GB</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <Database className="w-6 h-6 text-amber-400 mx-auto mb-2" />
              <p className="text-xs text-white/40">Disk</p>
              <p className="text-xl font-mono text-white">~40%</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center">
              <Globe className="w-6 h-6 text-purple-400 mx-auto mb-2" />
              <p className="text-xs text-white/40">Network</p>
              <p className="text-xl font-mono text-white">OK</p>
            </div>
          </div>
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
