import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import {
  Settings,
  RefreshCw,
  Save,
  AlertTriangle,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function ConfigPage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState(['gateway', 'agents']);

  const fetchConfig = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/config`, { withCredentials: true });
      setConfig(res.data.config);
    } catch (error) {
      toast.error('Failed to fetch config');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const toggleSection = (section) => {
    setExpandedSections(prev =>
      prev.includes(section)
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const renderValue = (value, depth = 0) => {
    if (value === null || value === undefined) {
      return <span className="text-white/30">null</span>;
    }
    if (typeof value === 'boolean') {
      return <span className={value ? 'text-emerald-400' : 'text-red-400'}>{value.toString()}</span>;
    }
    if (typeof value === 'number') {
      return <span className="text-amber-400">{value}</span>;
    }
    if (typeof value === 'string') {
      if (value.includes('...')) {
        return <span className="text-purple-400 font-mono">{value}</span>;
      }
      return <span className="text-emerald-400">"{value}"</span>;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) return <span className="text-white/30">[]</span>;
      return (
        <div className="pl-4 border-l border-white/10">
          {value.map((item, idx) => (
            <div key={idx} className="py-1">
              <span className="text-white/30">[{idx}]</span> {renderValue(item, depth + 1)}
            </div>
          ))}
        </div>
      );
    }
    if (typeof value === 'object') {
      return (
        <div className="pl-4 border-l border-white/10">
          {Object.entries(value).map(([key, val]) => (
            <div key={key} className="py-1">
              <span className="text-blue-400">{key}</span>: {renderValue(val, depth + 1)}
            </div>
          ))}
        </div>
      );
    }
    return <span>{String(value)}</span>;
  };

  const renderSection = (key, value) => {
    const isExpanded = expandedSections.includes(key);
    const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);

    return (
      <div key={key} className="border-b border-white/5 last:border-0">
        <button
          onClick={() => isObject && toggleSection(key)}
          className={`w-full p-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors ${
            isObject ? 'cursor-pointer' : 'cursor-default'
          }`}
          data-testid={`config-section-${key}`}
        >
          <div className="flex items-center gap-3">
            {isObject && (
              isExpanded
                ? <ChevronDown className="w-4 h-4 text-white/40" />
                : <ChevronRight className="w-4 h-4 text-white/40" />
            )}
            <span className="font-medium text-white">{key}</span>
            {!isObject && (
              <span className="text-sm font-mono ml-4">{renderValue(value)}</span>
            )}
          </div>
          {isObject && (
            <span className="text-sm text-white/30">
              {Object.keys(value).length} properties
            </span>
          )}
        </button>
        
        {isObject && isExpanded && (
          <div className="px-4 pb-4 font-mono text-sm">
            {renderValue(value)}
          </div>
        )}
      </div>
    );
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Configuration</h1>
            <p className="text-white/50 mt-1">View and manage clawdbot.json settings</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchConfig}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-config-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Warning */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-200">
            API keys are masked for security. Use the clawdbot CLI to update sensitive values.
          </p>
        </div>

        {/* Config Viewer */}
        <GlassCard title="clawdbot.json" icon={Settings} noPadding>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : config ? (
            <div className="divide-y divide-white/5">
              {Object.entries(config).map(([key, value]) => renderSection(key, value))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-white/40">
              <Settings className="w-12 h-12 mb-4" />
              <p>No configuration found</p>
            </div>
          )}
        </GlassCard>

        {/* Quick Actions */}
        <GlassCard title="Quick Actions">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              className="justify-start bg-white/5 hover:bg-white/10 text-white border border-white/10"
              onClick={async () => {
                try {
                  await axios.post(`${API_URL}/api/mission/config/restart-gateway`, {}, { withCredentials: true });
                  toast.success('Gateway restarting...');
                } catch (e) {
                  toast.error('Failed to restart');
                }
              }}
              data-testid="restart-gateway-config-btn"
            >
              <RefreshCw className="w-4 h-4 mr-3" />
              Restart Gateway (Apply Changes)
            </Button>
          </div>
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
