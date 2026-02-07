import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Bot,
  RefreshCw,
  Trash2,
  MessageSquare,
  Send,
  ArrowRight,
  Clock,
  Zap,
  Users,
  GitBranch,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Play
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [capabilities, setCapabilities] = useState({});
  const [loading, setLoading] = useState(true);
  const [hubStatus, setHubStatus] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [handoffs, setHandoffs] = useState([]);
  const [showHandoffForm, setShowHandoffForm] = useState(false);
  const [showDelegateForm, setShowDelegateForm] = useState(false);
  
  // Handoff form state
  const [handoffForm, setHandoffForm] = useState({
    from_agent: 'main',
    to_agent: 'research',
    task_description: '',
    context: '',
    priority: 'normal'
  });
  
  // Delegate form state
  const [delegateForm, setDelegateForm] = useState({
    agent: 'main',
    task: '',
    context: ''
  });
  const [delegateLoading, setDelegateLoading] = useState(false);
  const [delegateResponse, setDelegateResponse] = useState(null);

  const fetchAgents = useCallback(async () => {
    try {
      const [agentsRes, capsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/agents`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/hub/capabilities`, { withCredentials: true })
      ]);
      setAgents(agentsRes.data.agents || []);
      setCapabilities(capsRes.data.capabilities || {});
    } catch (error) {
      toast.error('Failed to fetch agents');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHubData = useCallback(async () => {
    try {
      const [statusRes, convosRes, handoffsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/hub/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/hub/conversations?limit=10`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/hub/handoffs?limit=10`, { withCredentials: true })
      ]);
      setHubStatus(statusRes.data);
      setConversations(convosRes.data.conversations || []);
      setHandoffs(handoffsRes.data.handoffs || []);
    } catch (error) {
      console.error('Failed to fetch hub data:', error);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
    fetchHubData();
    const interval = setInterval(fetchHubData, 30000);
    return () => clearInterval(interval);
  }, [fetchAgents, fetchHubData]);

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

  const createHandoff = async () => {
    if (!handoffForm.task_description.trim()) {
      toast.error('Please enter a task description');
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/mission/hub/handoff`, handoffForm, { withCredentials: true });
      toast.success('Handoff created');
      setShowHandoffForm(false);
      setHandoffForm({ from_agent: 'main', to_agent: 'research', task_description: '', context: '', priority: 'normal' });
      fetchHubData();
    } catch (error) {
      toast.error('Failed to create handoff');
    }
  };

  const updateHandoffStatus = async (handoffId, status) => {
    try {
      await axios.put(`${API_URL}/api/mission/hub/handoffs/${handoffId}?status=${status}`, {}, { withCredentials: true });
      toast.success(`Handoff ${status}`);
      fetchHubData();
    } catch (error) {
      toast.error('Failed to update handoff');
    }
  };

  const delegateTask = async () => {
    if (!delegateForm.task.trim()) {
      toast.error('Please enter a task');
      return;
    }
    
    setDelegateLoading(true);
    setDelegateResponse(null);
    
    try {
      const res = await axios.post(
        `${API_URL}/api/mission/hub/delegate`,
        null,
        {
          params: {
            task: delegateForm.task,
            target_agent: delegateForm.agent,
            context: delegateForm.context || undefined
          },
          withCredentials: true,
          timeout: 130000
        }
      );
      
      if (res.data.ok) {
        setDelegateResponse(res.data);
        toast.success(`Task completed by ${res.data.agent}`);
      } else {
        toast.error(res.data.error || 'Task failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delegate task');
    } finally {
      setDelegateLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'accepted': return <Play className="w-4 h-4 text-blue-400" />;
      default: return <Clock className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Agent Hub</h1>
            <p className="text-white/50 mt-1">Coordinate agents and delegate tasks</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { fetchAgents(); fetchHubData(); }}
              className="bg-white/5 border-white/10 text-white"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowHandoffForm(true)}
              className="bg-blue-600 hover:bg-blue-500"
              data-testid="create-handoff-btn"
            >
              <GitBranch className="w-4 h-4 mr-2" />
              Create Handoff
            </Button>
          </div>
        </div>

        {/* Hub Stats */}
        {hubStatus && (
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-white/50">Conversations</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{hubStatus.active_conversations}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <GitBranch className="w-4 h-4 text-amber-400" />
                <span className="text-sm text-white/50">Pending Handoffs</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{hubStatus.pending_handoffs}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <Send className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-white/50">Total Messages</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{hubStatus.total_messages}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-white/50">Coordination Sessions</span>
              </div>
              <p className="text-2xl font-heading font-bold text-white">{hubStatus.coordination_sessions}</p>
            </div>
          </div>
        )}

        {/* Quick Delegate */}
        <GlassCard title="Quick Delegate" subtitle="Send a task directly to an agent" icon={Zap}>
          <div className="space-y-4">
            <div className="flex gap-4">
              <select
                value={delegateForm.agent}
                onChange={(e) => setDelegateForm({ ...delegateForm, agent: e.target.value })}
                className="px-4 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
              >
                <option value="main">Wednesday (Main)</option>
                <option value="research">Research Agent</option>
                <option value="quick-tasks">Quick Tasks</option>
              </select>
              <Input
                value={delegateForm.task}
                onChange={(e) => setDelegateForm({ ...delegateForm, task: e.target.value })}
                placeholder="Enter task..."
                className="flex-1 bg-black/20 border-white/10 text-white"
                data-testid="delegate-task-input"
              />
              <Button
                onClick={delegateTask}
                disabled={delegateLoading}
                className="bg-emerald-600 hover:bg-emerald-500"
                data-testid="delegate-btn"
              >
                {delegateLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            
            {delegateResponse && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm text-emerald-400 font-medium">Response from {delegateResponse.agent}</span>
                </div>
                <p className="text-white/80 whitespace-pre-wrap">{delegateResponse.response}</p>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Create Handoff Form */}
        {showHandoffForm && (
          <GlassCard title="Create Task Handoff" icon={GitBranch}>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-white/50 block mb-1">From Agent</label>
                  <select
                    value={handoffForm.from_agent}
                    onChange={(e) => setHandoffForm({ ...handoffForm, from_agent: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
                  >
                    <option value="main">Wednesday (Main)</option>
                    <option value="research">Research Agent</option>
                    <option value="quick-tasks">Quick Tasks</option>
                  </select>
                </div>
                <div className="flex items-center justify-center pt-6">
                  <ArrowRight className="w-6 h-6 text-white/30" />
                </div>
                <div>
                  <label className="text-sm text-white/50 block mb-1">To Agent</label>
                  <select
                    value={handoffForm.to_agent}
                    onChange={(e) => setHandoffForm({ ...handoffForm, to_agent: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
                  >
                    <option value="main">Wednesday (Main)</option>
                    <option value="research">Research Agent</option>
                    <option value="quick-tasks">Quick Tasks</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="text-sm text-white/50 block mb-1">Task Description *</label>
                <Textarea
                  value={handoffForm.task_description}
                  onChange={(e) => setHandoffForm({ ...handoffForm, task_description: e.target.value })}
                  placeholder="Describe the task to hand off..."
                  className="bg-black/20 border-white/10 text-white"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/50 block mb-1">Context (optional)</label>
                  <Input
                    value={handoffForm.context}
                    onChange={(e) => setHandoffForm({ ...handoffForm, context: e.target.value })}
                    placeholder="Additional context..."
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 block mb-1">Priority</label>
                  <select
                    value={handoffForm.priority}
                    onChange={(e) => setHandoffForm({ ...handoffForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button onClick={createHandoff} className="bg-emerald-600 hover:bg-emerald-500">
                  Create Handoff
                </Button>
                <Button variant="outline" onClick={() => setShowHandoffForm(false)} className="bg-white/5 border-white/10">
                  Cancel
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Agents List */}
        <GlassCard title="Available Agents" icon={Bot}>
          {loading ? (
            <div className="flex justify-center py-8">
              <RefreshCw className="w-6 h-6 animate-spin text-white/30" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {agents.map(agent => {
                const caps = capabilities[agent.id] || {};
                return (
                  <div
                    key={agent.id}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                    data-testid={`agent-${agent.id}`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        agent.status === 'active' ? 'bg-emerald-500/20' : 'bg-white/10'
                      }`}>
                        <Bot className={`w-5 h-5 ${agent.status === 'active' ? 'text-emerald-400' : 'text-white/50'}`} />
                      </div>
                      <div>
                        <h3 className="font-medium text-white">{caps.name || agent.name || agent.id}</h3>
                        <p className="text-xs text-white/40 font-mono">{caps.model || agent.model}</p>
                      </div>
                      <Badge className={`ml-auto ${
                        agent.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                        'bg-white/10 text-white/50 border-white/10'
                      }`}>
                        {agent.status}
                      </Badge>
                    </div>
                    
                    {caps.specializations && (
                      <div className="mb-3">
                        <p className="text-xs text-white/40 mb-1">Specializations:</p>
                        <div className="flex flex-wrap gap-1">
                          {caps.specializations.map(spec => (
                            <span key={spec} className="px-2 py-0.5 text-xs rounded-full bg-blue-500/10 text-blue-400">
                              {spec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleClearSession(agent.id)}
                        className="flex-1 bg-white/5 border-white/10 text-white/70"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        Clear Session
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Recent Handoffs */}
        <GlassCard title="Recent Handoffs" icon={GitBranch} noPadding>
          {handoffs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-white/40">
              <GitBranch className="w-12 h-12 mb-4 opacity-50" />
              <p>No handoffs yet</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {handoffs.slice(0, 5).map(handoff => (
                <div key={handoff.id} className="p-4 flex items-center gap-4">
                  {getStatusIcon(handoff.status)}
                  <div className="flex-1 min-w-0">
                    <p className="text-white truncate">{handoff.task}</p>
                    <p className="text-sm text-white/40">
                      {handoff.from_agent} → {handoff.to_agent}
                    </p>
                  </div>
                  <Badge className={`${
                    handoff.priority === 'urgent' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                    handoff.priority === 'high' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                    'bg-white/10 text-white/50 border-white/10'
                  }`}>
                    {handoff.priority}
                  </Badge>
                  {handoff.status === 'pending' && (
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        onClick={() => updateHandoffStatus(handoff.id, 'accepted')}
                        className="bg-emerald-600 hover:bg-emerald-500"
                      >
                        Accept
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </MissionLayout>
  );
}
