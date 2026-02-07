import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  RefreshCw,
  Download,
  Filter,
  AlertTriangle,
  Info,
  Terminal
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [source, setSource] = useState('gateway');
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const logsEndRef = useRef(null);

  const fetchLogs = async () => {
    try {
      const res = await axios.get(
        `${API_URL}/api/mission/logs?source=${source}&lines=200`,
        { withCredentials: true }
      );
      setLogs(res.data.logs || []);
    } catch (error) {
      toast.error('Failed to fetch logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [source]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchLogs, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh, source]);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const sources = [
    { id: 'gateway', label: 'Gateway', icon: Terminal },
    { id: 'supervisor', label: 'Supervisor', icon: FileText },
    { id: 'errors', label: 'Errors', icon: AlertTriangle }
  ];

  const getLevelColor = (level) => {
    switch (level?.toUpperCase()) {
      case 'ERROR': return 'text-red-400';
      case 'WARN': return 'text-amber-400';
      case 'DEBUG': return 'text-white/40';
      default: return 'text-emerald-400';
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Logs</h1>
            <p className="text-white/50 mt-1">Real-time gateway and system logs</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`border-white/10 ${
                autoRefresh 
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                  : 'bg-white/5 text-white hover:bg-white/10'
              }`}
              data-testid="auto-refresh-btn"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
              {autoRefresh ? 'Live' : 'Auto Refresh'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLogs}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
              data-testid="refresh-logs-btn"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Source Tabs */}
        <div className="flex items-center gap-2">
          {sources.map((s) => (
            <Button
              key={s.id}
              variant="outline"
              size="sm"
              onClick={() => setSource(s.id)}
              className={`${
                source === s.id
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                  : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
              data-testid={`source-${s.id}`}
            >
              <s.icon className="w-4 h-4 mr-2" />
              {s.label}
            </Button>
          ))}
        </div>

        {/* Logs Container */}
        <GlassCard noPadding>
          <div className="h-[600px] overflow-y-auto p-4 font-mono text-sm bg-black/40 rounded-2xl">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/40">
                <FileText className="w-12 h-12 mb-4" />
                <p>No logs available</p>
              </div>
            ) : (
              <div className="space-y-1">
                {logs.map((log, idx) => (
                  <div
                    key={idx}
                    className="flex gap-4 py-1 px-2 rounded hover:bg-white/5 transition-colors"
                  >
                    {log.timestamp && (
                      <span className="text-white/30 shrink-0 w-24">
                        {log.timestamp.split('T')[1]?.substring(0, 8) || ''}
                      </span>
                    )}
                    <span className={`shrink-0 w-14 ${getLevelColor(log.level)}`}>
                      {log.level || 'INFO'}
                    </span>
                    <span className="text-white/80 break-all">
                      {typeof log.message === 'object' 
                        ? JSON.stringify(log.message) 
                        : log.message}
                    </span>
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>
            )}
          </div>
        </GlassCard>

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-white/40">
          <span>{logs.length} log entries</span>
          <span>•</span>
          <span>Source: {source}</span>
          {autoRefresh && (
            <>
              <span>•</span>
              <span className="text-emerald-400">Live updating</span>
            </>
          )}
        </div>
      </div>
    </MissionLayout>
  );
}
