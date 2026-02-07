import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bot,
  RefreshCw,
  Play,
  Pause,
  Trash2,
  MessageSquare,
  GitBranch,
  Clock,
  Zap,
  Users,
  Send
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [message, setMessage] = useState('');

  const fetchAgents = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/agents`, { withCredentials: true });
      setAgents(res.data.agents || []);
    } catch (error) {
      toast.error('Failed to fetch agents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
    const interval = setInterval(fetchAgents, 15000);
    return () => clearInterval(interval);
  }, [fetchAgents]);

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

  const agentsByRole = {
    primary: agents.filter(a => a.is_default),
    standby: agents.filter(a => !a.is_default)
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Agent Hub</h1>
            <p className="text-white/50 mt-1">Multi-agent command & coordination center</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAgents}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatusCard
            title="Total Agents"
            value={agents.length}
            icon={Bot}
            status="default"
          />
          <StatusCard
            title="Active"
            value={agentsByRole.primary.length}
            icon={Play}
            status="success"
          />
          <StatusCard
            title="Standby"
            value={agentsByRole.standby.length}
            icon={Pause}
            status="warning"
          />
          <StatusCard
            title="Agent Threads"
            value="-"
            subtitle="Coming soon"
            icon={MessageSquare}
            status="default"
          />
        </div>

        {/* Agent Roster */}
        <GlassCard title="Agent Roster" subtitle="Click an agent to view details" icon={Users}>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => setSelectedAgent(selectedAgent?.id === agent.id ? null : agent)}
                  className={`p-5 rounded-xl border cursor-pointer transition-all ${
                    agent.is_default
                      ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/50'
                      : selectedAgent?.id === agent.id
                        ? 'bg-blue-500/10 border-blue-500/30'
                        : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                        agent.is_default ? 'bg-emerald-500/20' : 'bg-white/10'
                      }`}>
                        <Bot className={`w-7 h-7 ${
                          agent.is_default ? 'text-emerald-400' : 'text-white/60'
                        }`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white text-lg">{agent.name}</h3>
                          <Badge
                            className={agent.is_default
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-white/10 text-white/60 border-white/10'
                            }
                          >
                            {agent.is_default ? 'Commander' : 'Specialist'}
                          </Badge>
                        </div>
                        <p className="text-sm text-white/40 font-mono mt-1">
                          {agent.model?.split('/').pop()}
                        </p>
                        <div className="flex items-center gap-4 mt-3 text-xs text-white/40">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Active
                          </span>
                          <span className="flex items-center gap-1">
                            <GitBranch className="w-3 h-3" />
                            {agent.workspace?.split('/').pop()}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${
                        agent.is_default 
                          ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-pulse' 
                          : 'bg-white/30'
                      }`} />
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {selectedAgent?.id === agent.id && (
                    <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-white/40">Model</p>
                          <p className="text-white font-mono">{agent.model}</p>
                        </div>
                        <div>
                          <p className="text-white/40">Workspace</p>
                          <p className="text-white font-mono">{agent.workspace}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); handleClearSession(agent.id); }}
                          className="bg-white/5 hover:bg-white/10 text-white/70 border border-white/10"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Clear Session
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Agent Capabilities */}
        <GlassCard title="Agent Capabilities" icon={Zap}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <h4 className="font-medium text-emerald-400 mb-2">Wednesday (Main)</h4>
              <ul className="text-sm text-white/60 space-y-1">
                <li>• Primary conversation handler</li>
                <li>• Task delegation to specialists</li>
                <li>• Full tool access</li>
                <li>• High-quality Claude model</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <h4 className="font-medium text-blue-400 mb-2">Research Agent</h4>
              <ul className="text-sm text-white/60 space-y-1">
                <li>• Background research tasks</li>
                <li>• Web browsing & data gathering</li>
                <li>• Cost-effective DeepSeek model</li>
                <li>• Async task processing</li>
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <h4 className="font-medium text-purple-400 mb-2">Quick Tasks Agent</h4>
              <ul className="text-sm text-white/60 space-y-1">
                <li>• Simple, fast operations</li>
                <li>• Free Gemini Flash model</li>
                <li>• Batch processing</li>
                <li>• Low-priority work</li>
              </ul>
            </div>
          </div>
        </GlassCard>

        {/* Spawn Instructions */}
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <p className="text-sm text-white/60">
            <span className="text-white font-medium">How to use agents:</span> In Telegram or chat, use 
            <code className="mx-1 px-2 py-0.5 rounded bg-blue-500/20 text-blue-400">/spawn research</code> 
            to delegate tasks to the research agent, or 
            <code className="mx-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-400">/spawn quick-tasks</code> 
            for simple operations. The spawned agent will handle the task and report back.
          </p>
        </div>
      </div>
    </MissionLayout>
  );
}
