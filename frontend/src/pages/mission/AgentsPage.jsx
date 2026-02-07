import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { Button } from '@/components/ui/button';
import {
  Bot,
  RefreshCw,
  Play,
  Pause,
  Trash2,
  Settings
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAgents = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/agents`, { withCredentials: true });
      setAgents(res.data.agents || []);
    } catch (error) {
      toast.error('Failed to fetch agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleClearSession = async (agentId) => {
    try {
      await axios.post(
        `${API_URL}/api/mission/actions/clear-session?agent_id=${agentId}`,
        {},
        { withCredentials: true }
      );
      toast.success(`Session cleared for ${agentId}`);
    } catch (error) {
      toast.error('Failed to clear session');
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Agents</h1>
            <p className="text-white/50 mt-1">Manage your AI agent roster</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAgents}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-agents-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatusCard
            title="Total Agents"
            value={agents.length}
            icon={Bot}
            status="default"
          />
          <StatusCard
            title="Active"
            value={agents.filter(a => a.is_default).length}
            icon={Play}
            status="success"
          />
          <StatusCard
            title="Standby"
            value={agents.filter(a => !a.is_default).length}
            icon={Pause}
            status="warning"
          />
        </div>

        {/* Agents List */}
        <GlassCard title="Agent Roster" icon={Bot}>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className={`p-5 rounded-xl border transition-all ${
                    agent.is_default
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                  data-testid={`agent-card-${agent.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        agent.is_default ? 'bg-emerald-500/20' : 'bg-white/10'
                      }`}>
                        <Bot className={`w-6 h-6 ${
                          agent.is_default ? 'text-emerald-400' : 'text-white/60'
                        }`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white text-lg">{agent.name}</h3>
                        <p className="text-sm text-white/40 font-mono mt-1">{agent.model}</p>
                        <p className="text-xs text-white/30 mt-2">{agent.workspace}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        className={agent.is_default
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/10 text-white/60 border-white/10'
                        }
                      >
                        {agent.is_default ? 'Primary' : 'Standby'}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleClearSession(agent.id)}
                        className="bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white"
                        data-testid={`clear-session-${agent.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Help Text */}
        <div className="text-sm text-white/40 p-4 rounded-xl bg-white/5 border border-white/10">
          <p className="font-medium text-white/60 mb-2">Managing Agents</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>Use <code className="text-blue-400 bg-blue-500/10 px-1 rounded">/spawn agent-id</code> in chat to delegate tasks to other agents</li>
            <li>Primary agent handles main conversations, standby agents handle delegated tasks</li>
            <li>Clear session to reset conversation history and start fresh</li>
          </ul>
        </div>
      </div>
    </MissionLayout>
  );
}
