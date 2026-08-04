import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Settings,
  RefreshCw,
  Save,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  Edit2,
  X,
  Check,
  RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

// Editable config paths (non-sensitive)
const EDITABLE_PATHS = [
  'gateway.port',
  'gateway.bind',
  'gateway.controlUi.enabled',
  'agents.defaults.workspace',
  'agents.defaults.model.primary'
];

export default function ConfigPage() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState(['gateway', 'agents']);
  const [editingPath, setEditingPath] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});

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

  const startEditing = (path, currentValue) => {
    setEditingPath(path);
    setEditValue(typeof currentValue === 'object' ? JSON.stringify(currentValue) : String(currentValue));
  };

  const cancelEditing = () => {
    setEditingPath(null);
    setEditValue('');
  };

  const saveEdit = async (path) => {
    setSaving(true);
    try {
      // Parse value if it looks like JSON
      let parsedValue = editValue;
      if (editValue.startsWith('{') || editValue.startsWith('[')) {
        try {
          parsedValue = JSON.parse(editValue);
        } catch {
          // Keep as string
        }
      } else if (editValue === 'true') {
        parsedValue = true;
      } else if (editValue === 'false') {
        parsedValue = false;
      } else if (!isNaN(Number(editValue)) && editValue.trim() !== '') {
        parsedValue = Number(editValue);
      }

      await axios.post(
        `${API_URL}/api/mission/config/update`,
        { path, value: parsedValue },
        { withCredentials: true }
      );
      
      toast.success(`Updated ${path}`);
      setPendingChanges(prev => ({ ...prev, [path]: parsedValue }));
      setEditingPath(null);
      setEditValue('');
      fetchConfig(); // Refresh
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const applyChanges = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/config/restart-gateway`, {}, { withCredentials: true });
      toast.success('Gateway restarting to apply changes...');
      setPendingChanges({});
    } catch (e) {
      toast.error('Failed to restart gateway');
    }
  };

  const isEditable = (path) => {
    return EDITABLE_PATHS.some(p => path.startsWith(p) || p.startsWith(path));
  };

  const isSensitive = (key) => {
    const sensitiveKeys = ['apikey', 'api_key', 'token', 'secret', 'password'];
    return sensitiveKeys.includes(key.toLowerCase());
  };

  const renderValue = (value, path = '', depth = 0) => {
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
              <span className="text-white/30">[{idx}]</span> {renderValue(item, `${path}[${idx}]`, depth + 1)}
            </div>
          ))}
        </div>
      );
    }
    if (typeof value === 'object') {
      return (
        <div className="pl-4 border-l border-white/10">
          {Object.entries(value).map(([key, val]) => {
            const fullPath = path ? `${path}.${key}` : key;
            const canEdit = isEditable(fullPath) && !isSensitive(key) && typeof val !== 'object';
            const isEditingThis = editingPath === fullPath;

            return (
              <div key={key} className="py-1 group flex items-start gap-2">
                <div className="flex-1">
                  <span className="text-blue-400">{key}</span>:{' '}
                  {isEditingThis ? (
                    <span className="inline-flex items-center gap-2">
                      <Input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="h-7 w-48 bg-black/30 border-blue-500/50 text-white text-sm font-mono"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(fullPath);
                          if (e.key === 'Escape') cancelEditing();
                        }}
                      />
                      <Button
                        size="sm"
                        onClick={() => saveEdit(fullPath)}
                        disabled={saving}
                        className="h-7 px-2 bg-emerald-600 hover:bg-emerald-500"
                      >
                        {saving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={cancelEditing}
                        className="h-7 px-2 bg-white/5 border-white/10"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      {renderValue(val, fullPath, depth + 1)}
                      {canEdit && (
                        <button
                          onClick={() => startEditing(fullPath, val)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-white/30 hover:text-white transition-all"
                          title="Edit"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  )}
                  {pendingChanges[fullPath] !== undefined && (
                    <Badge className="ml-2 text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">
                      Changed
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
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
              <span className="text-sm font-mono ml-4">{renderValue(value, key)}</span>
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
            {renderValue(value, key)}
          </div>
        )}
      </div>
    );
  };

  const hasPendingChanges = Object.keys(pendingChanges).length > 0;

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Configuration</h1>
            <p className="text-white/50 mt-1">View and edit clawdbot.json settings</p>
          </div>
          <div className="flex items-center gap-3">
            {hasPendingChanges && (
              <Button
                onClick={applyChanges}
                className="bg-emerald-600 hover:bg-emerald-500"
                data-testid="apply-changes-btn"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Restart to Apply ({Object.keys(pendingChanges).length})
              </Button>
            )}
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
        </div>

        {/* Warning */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="text-sm text-amber-200">
            <p>API keys are masked for security. Hover over editable values to see the edit button.</p>
            <p className="text-amber-200/60 mt-1">Changes require a gateway restart to take effect.</p>
          </div>
        </div>

        {/* Editable Fields Quick Access */}
        <GlassCard title="Quick Settings" icon={Edit2}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <label className="text-sm text-white/60 block mb-2">Primary Model</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., emergent-claude/claude-sonnet-4-5"
                  className="flex-1 bg-black/20 border-white/10 text-white font-mono text-sm"
                  defaultValue={config?.agents?.defaults?.model?.primary || ''}
                  onBlur={async (e) => {
                    if (e.target.value && e.target.value !== config?.agents?.defaults?.model?.primary) {
                      try {
                        await axios.post(
                          `${API_URL}/api/mission/config/update`,
                          { path: 'agents.defaults.model.primary', value: e.target.value },
                          { withCredentials: true }
                        );
                        toast.success('Model updated - restart gateway to apply');
                        setPendingChanges(prev => ({ ...prev, 'agents.defaults.model.primary': e.target.value }));
                        fetchConfig();
                      } catch (err) {
                        toast.error('Failed to update');
                      }
                    }
                  }}
                />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <label className="text-sm text-white/60 block mb-2">Workspace Path</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., ~/clawd"
                  className="flex-1 bg-black/20 border-white/10 text-white font-mono text-sm"
                  defaultValue={config?.agents?.defaults?.workspace || ''}
                  onBlur={async (e) => {
                    if (e.target.value && e.target.value !== config?.agents?.defaults?.workspace) {
                      try {
                        await axios.post(
                          `${API_URL}/api/mission/config/update`,
                          { path: 'agents.defaults.workspace', value: e.target.value },
                          { withCredentials: true }
                        );
                        toast.success('Workspace updated - restart gateway to apply');
                        setPendingChanges(prev => ({ ...prev, 'agents.defaults.workspace': e.target.value }));
                        fetchConfig();
                      } catch (err) {
                        toast.error('Failed to update');
                      }
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Config Viewer */}
        <GlassCard title="clawdbot.json" subtitle="Click values to edit (where allowed)" icon={Settings} noPadding>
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
                  setPendingChanges({});
                } catch (e) {
                  toast.error('Failed to restart');
                }
              }}
              data-testid="restart-gateway-config-btn"
            >
              <RefreshCw className="w-4 h-4 mr-3" />
              Restart Gateway (Apply Changes)
            </Button>
            <Button
              className="justify-start bg-white/5 hover:bg-white/10 text-white border border-white/10"
              onClick={() => window.open('https://docs.clawd.bot/config', '_blank')}
            >
              <Settings className="w-4 h-4 mr-3" />
              View Config Documentation
            </Button>
          </div>
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
