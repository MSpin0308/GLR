import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bot, GitFork, RefreshCw, Play, Trash2, ChevronDown, ChevronUp, Cpu, Zap
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

function DeptSection({ agentId, agentName, templates, spawned, onSpawn, onTerminate }) {
  const [open, setOpen] = useState(false);
  const activeCount = spawned.filter(s => s.parent === agentId).length;

  return (
    <div className="rounded-xl bg-white/[0.02] border border-white/10 overflow-hidden" data-testid={`subagent-dept-${agentId}`}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 p-4 text-left hover:bg-white/[0.03] transition-colors">
        <Bot className="w-4 h-4 text-blue-400 shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-white">{agentName}</span>
          <span className="text-xs text-white/30 ml-2">{templates.length} templates</span>
        </div>
        {activeCount > 0 && <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/25 text-[10px]">{activeCount} active</Badge>}
        {open ? <ChevronUp className="w-4 h-4 text-white/30" /> : <ChevronDown className="w-4 h-4 text-white/30" />}
      </button>
      {open && (
        <div className="border-t border-white/5 p-4 space-y-2">
          {templates.map(t => {
            const isSpawned = spawned.some(s => s.parent === agentId && s.template_id === t.template_id);
            const activeBot = spawned.find(s => s.parent === agentId && s.template_id === t.template_id);
            const modelShort = (t.recommended_model || '').split('/').pop();
            return (
              <div key={t.template_id} className={`flex items-center gap-3 p-3 rounded-lg ${isSpawned ? 'bg-emerald-500/5 border border-emerald-500/15' : 'bg-white/[0.02] border border-white/5'}`} data-testid={`template-${agentId}-${t.template_id}`}>
                <div className={`w-2 h-2 rounded-full ${isSpawned ? 'bg-emerald-400' : 'bg-white/15'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white">{t.name}</p>
                  <p className="text-[10px] text-white/35">{t.purpose}</p>
                </div>
                <span className="text-[9px] font-mono text-white/25 shrink-0">{modelShort}</span>
                {isSpawned ? (
                  <Button variant="ghost" size="sm" onClick={() => onTerminate(activeBot.id)} className="h-6 px-2 text-[10px] text-red-400/60 hover:text-red-400" data-testid={`terminate-${t.template_id}`}>
                    <Trash2 className="w-3 h-3 mr-1" />Stop
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => onSpawn(agentId, t.template_id)} className="h-6 px-2 text-[10px] text-emerald-400/60 hover:text-emerald-400" data-testid={`spawn-${agentId}-${t.template_id}`}>
                    <Play className="w-3 h-3 mr-1" />Spawn
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SubagentsPage() {
  const [allTemplates, setAllTemplates] = useState({});
  const [spawned, setSpawned] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [caps, setCaps] = useState({});

  const fetchData = useCallback(async () => {
    try {
      const [tplRes, spawnRes, statsRes, capsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/subagents/templates`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/subagents/spawned`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/subagents/stats`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/hub/capabilities`, { withCredentials: true })
      ]);
      setAllTemplates(tplRes.data.templates || {});
      setSpawned(spawnRes.data.spawned || []);
      setStats(statsRes.data);
      setCaps(capsRes.data.capabilities || {});
    } catch (e) {
      console.error('Failed to fetch subagent data:', e);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSpawn = async (parentAgent, templateId) => {
    try {
      await axios.post(`${API_URL}/api/mission/subagents/spawn`, { parent_agent: parentAgent, template_id: templateId }, { withCredentials: true });
      toast.success('Sub-agent spawned');
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to spawn');
    }
  };

  const handleTerminate = async (subagentId) => {
    try {
      await axios.delete(`${API_URL}/api/mission/subagents/spawned/${subagentId}`, { withCredentials: true });
      toast.success('Sub-agent terminated');
      fetchData();
    } catch (e) {
      toast.error('Failed to terminate');
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="subagents-title">Sub-Agents</h1>
            <p className="text-white/50 mt-1 text-sm">Tactical bots per department &middot; Spawn on demand</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} className="bg-white/5 border-white/10 text-white" data-testid="refresh-subagents-btn"><RefreshCw className="w-4 h-4" /></Button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs text-white/40">Templates</span>
              <p className="text-lg font-heading font-bold text-white" data-testid="total-templates">{stats.total_templates}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs text-white/40">Departments</span>
              <p className="text-lg font-heading font-bold text-white">{stats.departments_with_templates}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
              <span className="text-xs text-emerald-400/60">Active Bots</span>
              <p className="text-lg font-heading font-bold text-emerald-400" data-testid="active-bots">{stats.total_spawned}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <span className="text-xs text-white/40">Model Distribution</span>
              <p className="text-xs text-white/50 mt-1">{Object.entries(stats.by_model || {}).map(([m, c]) => `${m}: ${c}`).join(', ') || 'None active'}</p>
            </div>
          </div>
        )}

        {/* Department Sub-Agent List */}
        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 animate-spin text-white/30" /></div>
        ) : (
          <div className="space-y-3">
            {Object.entries(allTemplates).map(([agentId, templates]) => (
              <DeptSection
                key={agentId}
                agentId={agentId}
                agentName={caps[agentId]?.name || agentId}
                templates={templates}
                spawned={spawned}
                onSpawn={handleSpawn}
                onTerminate={handleTerminate}
              />
            ))}
          </div>
        )}
      </div>
    </MissionLayout>
  );
}
