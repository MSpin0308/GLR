import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { OrgChart } from '@/components/mission/OrgChart';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Bot,
  RefreshCw,
  Trash2,
  Send,
  ArrowRight,
  Zap,
  Users,
  GitBranch,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  Radio,
  Search,
  ChevronDown,
  ChevronUp,
  Building2,
  Shield,
  Briefcase,
  Heart,
  Crown,
  Network,
  LayoutGrid,
  GitFork
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DEPT_CONFIG = {
  executive: { label: 'Executive Core', icon: Crown, color: 'amber', bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400', dot: 'bg-amber-400' },
  core: { label: 'Core Agents', icon: Bot, color: 'blue', bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400', dot: 'bg-blue-400' },
  control: { label: 'Control Tower', icon: Shield, color: 'emerald', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  operations: { label: 'Operations', icon: Briefcase, color: 'sky', bg: 'bg-sky-500/10', border: 'border-sky-500/20', text: 'text-sky-400', dot: 'bg-sky-400' },
  customer_people: { label: 'Customer & People', icon: Heart, color: 'rose', bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-400', dot: 'bg-rose-400' }
};

function AgentCard({ agent, caps, onClearSession, onDelegate }) {
  const dept = DEPT_CONFIG[caps?.department] || DEPT_CONFIG.core;
  const modelShort = (agent.model || '').split('/').pop();

  return (
    <div
      className={`p-4 rounded-xl bg-white/[0.03] border ${dept.border} hover:bg-white/[0.06] transition-all duration-200 group`}
      data-testid={`agent-card-${agent.id}`}
    >
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-9 h-9 rounded-lg ${dept.bg} flex items-center justify-center shrink-0`}>
          <Bot className={`w-4 h-4 ${dept.text}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-white text-sm truncate">{caps?.name || agent.name}</h4>
            {agent.is_default && (
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px] px-1.5 py-0">CEO</Badge>
            )}
          </div>
          {caps?.role && <p className="text-xs text-white/40 truncate mt-0.5">{caps.role}</p>}
        </div>
        <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${agent.status === 'active' ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50' : 'bg-white/20'}`} />
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/50 font-mono">{modelShort}</span>
        {caps?.reportsTo && (
          <span className="text-[10px] text-white/30 truncate">
            &rarr; {caps.reportsTo}
          </span>
        )}
      </div>

      <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelegate(agent.id)}
          className="flex-1 h-7 text-xs text-white/50 hover:text-white hover:bg-white/10"
          data-testid={`delegate-to-${agent.id}`}
        >
          <Send className="w-3 h-3 mr-1" />
          Delegate
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onClearSession(agent.id)}
          className="h-7 text-xs text-white/30 hover:text-red-400 hover:bg-red-500/10"
          data-testid={`clear-session-${agent.id}`}
        >
          <Trash2 className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

function DepartmentSection({ department, agents, capabilities, onClearSession, onDelegate }) {
  const [collapsed, setCollapsed] = useState(false);
  const config = DEPT_CONFIG[department] || DEPT_CONFIG.core;
  const Icon = config.icon;

  return (
    <div data-testid={`department-${department}`}>
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center gap-2 mb-3 w-full text-left group/dept"
        data-testid={`toggle-department-${department}`}
      >
        <div className={`w-6 h-6 rounded-md ${config.bg} flex items-center justify-center`}>
          <Icon className={`w-3.5 h-3.5 ${config.text}`} />
        </div>
        <span className={`text-sm font-medium ${config.text}`}>{config.label}</span>
        <Badge className="bg-white/5 text-white/40 border-white/10 text-[10px]">{agents.length}</Badge>
        <div className="flex-1" />
        {collapsed ? <ChevronDown className="w-4 h-4 text-white/30" /> : <ChevronUp className="w-4 h-4 text-white/30" />}
      </button>
      {!collapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {agents.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              caps={capabilities[agent.id]}
              onClearSession={onClearSession}
              onDelegate={onDelegate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [capabilities, setCapabilities] = useState({});
  const [loading, setLoading] = useState(true);
  const [hubStatus, setHubStatus] = useState(null);
  const [handoffs, setHandoffs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('org'); // 'grid' or 'org'

  // Delegate form
  const [delegateAgent, setDelegateAgent] = useState('');
  const [delegateTask, setDelegateTask] = useState('');
  const [delegateLoading, setDelegateLoading] = useState(false);
  const [delegateResponse, setDelegateResponse] = useState(null);

  // Broadcast form
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastDept, setBroadcastDept] = useState('');
  const [broadcastLoading, setBroadcastLoading] = useState(false);

  // Handoff form
  const [showHandoff, setShowHandoff] = useState(false);
  const [handoffForm, setHandoffForm] = useState({ from_agent: 'main', to_agent: '', task_description: '', context: '', priority: 'normal', goal: '', deliverable: '', expected_output: '', next_action: '', risks: '' });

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
      const [statusRes, handoffsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/hub/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/hub/handoffs?limit=10`, { withCredentials: true })
      ]);
      setHubStatus(statusRes.data);
      setHandoffs(handoffsRes.data.handoffs || []);
    } catch (error) {
      console.error('Hub data fetch error:', error);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
    fetchHubData();
    const interval = setInterval(fetchHubData, 30000);
    return () => clearInterval(interval);
  }, [fetchAgents, fetchHubData]);

  // Group agents by department
  const groupedAgents = useMemo(() => {
    const groups = { executive: [], core: [], control: [], operations: [], customer_people: [] };
    const filtered = searchQuery
      ? agents.filter(a => {
          const q = searchQuery.toLowerCase();
          const caps = capabilities[a.id] || {};
          return a.id.includes(q) || (a.name || '').toLowerCase().includes(q) || (caps.role || '').toLowerCase().includes(q);
        })
      : agents;

    filtered.forEach(agent => {
      const dept = capabilities[agent.id]?.department || 'core';
      if (agent.id === 'main') {
        // Wednesday goes first in executive
        groups.executive.unshift(agent);
      } else if (groups[dept]) {
        groups[dept].push(agent);
      } else {
        groups.core.push(agent);
      }
    });
    return groups;
  }, [agents, capabilities, searchQuery]);

  const handleClearSession = async (agentId) => {
    try {
      await axios.post(`${API_URL}/api/mission/actions/clear-session?agent_id=${agentId}`, {}, { withCredentials: true });
      toast.success(`Session cleared for ${agentId}`);
    } catch (error) {
      toast.error('Failed to clear session');
    }
  };

  const handleDelegate = (agentId) => {
    setDelegateAgent(agentId);
    setDelegateTask('');
    setDelegateResponse(null);
  };

  const submitDelegate = async () => {
    if (!delegateTask.trim()) return;
    setDelegateLoading(true);
    setDelegateResponse(null);
    try {
      const res = await axios.post(`${API_URL}/api/mission/hub/delegate`, null, {
        params: { task: delegateTask, target_agent: delegateAgent },
        withCredentials: true,
        timeout: 130000
      });
      if (res.data.ok) {
        setDelegateResponse(res.data);
        toast.success(`Response from ${res.data.agent}`);
      } else {
        toast.error(res.data.error || 'Task failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delegate task');
    } finally {
      setDelegateLoading(false);
    }
  };

  const submitBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    setBroadcastLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/mission/hub/broadcast`, null, {
        params: { message: broadcastMsg, target_department: broadcastDept || undefined },
        withCredentials: true
      });
      if (res.data.ok) {
        toast.success(`Broadcast sent to ${res.data.agents_count} agents`);
        setBroadcastMsg('');
        setShowBroadcast(false);
      }
    } catch (error) {
      toast.error('Broadcast failed');
    } finally {
      setBroadcastLoading(false);
    }
  };

  const createHandoff = async () => {
    if (!handoffForm.task_description.trim() || !handoffForm.to_agent) {
      toast.error('Fill in required fields');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/mission/hub/handoff`, handoffForm, { withCredentials: true });
      toast.success('Handoff created');
      setShowHandoff(false);
      setHandoffForm({ from_agent: 'main', to_agent: '', task_description: '', context: '', priority: 'normal', goal: '', deliverable: '', expected_output: '', next_action: '', risks: '' });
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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'accepted': return <Play className="w-4 h-4 text-blue-400" />;
      default: return <Clock className="w-4 h-4 text-amber-400" />;
    }
  };

  const agentSelectOptions = agents.map(a => ({
    value: a.id,
    label: `${capabilities[a.id]?.name || a.name} (${a.id})`
  }));

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="agent-hub-title">Agent Hub</h1>
            <p className="text-white/50 mt-1 text-sm">Weekly AI Corporate Structure &middot; {agents.length} agents</p>
          </div>
          <div className="flex items-center gap-2">
            {/* View Toggle */}
            <div className="flex items-center rounded-lg border border-white/10 overflow-hidden" data-testid="view-toggle">
              <button
                onClick={() => setViewMode('org')}
                className={`px-3 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${viewMode === 'org' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
                data-testid="view-org-btn"
              >
                <GitFork className="w-3.5 h-3.5" /> Org Chart
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 text-xs flex items-center gap-1.5 transition-colors ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
                data-testid="view-grid-btn"
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid
              </button>
            </div>
            <Button variant="outline" size="sm" onClick={() => { fetchAgents(); fetchHubData(); }} className="bg-white/5 border-white/10 text-white" data-testid="refresh-agents-btn">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={() => setShowBroadcast(!showBroadcast)} className="bg-amber-600 hover:bg-amber-500" data-testid="broadcast-btn">
              <Radio className="w-4 h-4 mr-2" />
              Broadcast
            </Button>
            <Button size="sm" onClick={() => setShowHandoff(!showHandoff)} className="bg-blue-600 hover:bg-blue-500" data-testid="create-handoff-btn">
              <GitBranch className="w-4 h-4 mr-2" />
              Handoff
            </Button>
          </div>
        </div>

        {/* Hub Stats */}
        {hubStatus && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs text-white/50">Agents</span>
              </div>
              <p className="text-xl font-heading font-bold text-white" data-testid="agents-count">{agents.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <GitBranch className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs text-white/50">Pending Handoffs</span>
              </div>
              <p className="text-xl font-heading font-bold text-white" data-testid="pending-handoffs-count">{hubStatus.pending_handoffs}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-xs text-white/50">Messages</span>
              </div>
              <p className="text-xl font-heading font-bold text-white">{hubStatus.total_messages}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <Network className="w-3.5 h-3.5 text-purple-400" />
                <span className="text-xs text-white/50">Coordinations</span>
              </div>
              <p className="text-xl font-heading font-bold text-white">{hubStatus.coordination_sessions}</p>
            </div>
          </div>
        )}

        {/* Broadcast Panel */}
        {showBroadcast && (
          <GlassCard title="Broadcast Message" subtitle="Send to all agents or a department" icon={Radio}>
            <div className="space-y-3">
              <div className="flex gap-3">
                <select
                  value={broadcastDept}
                  onChange={(e) => setBroadcastDept(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                  data-testid="broadcast-dept-select"
                >
                  <option value="">All Agents</option>
                  <option value="executive">Executive Core</option>
                  <option value="control">Control Tower</option>
                  <option value="operations">Operations</option>
                  <option value="customer_people">Customer & People</option>
                </select>
                <Input
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  placeholder="Broadcast message..."
                  className="flex-1 bg-black/20 border-white/10 text-white"
                  data-testid="broadcast-message-input"
                />
                <Button onClick={submitBroadcast} disabled={broadcastLoading} className="bg-amber-600 hover:bg-amber-500" data-testid="send-broadcast-btn">
                  {broadcastLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Quick Delegate */}
        {delegateAgent && (
          <GlassCard title={`Delegate to ${capabilities[delegateAgent]?.name || delegateAgent}`} subtitle="Send a task directly" icon={Zap}>
            <div className="space-y-3">
              <div className="flex gap-3">
                <select
                  value={delegateAgent}
                  onChange={(e) => setDelegateAgent(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                  data-testid="delegate-agent-select"
                >
                  {agentSelectOptions.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <Input
                  value={delegateTask}
                  onChange={(e) => setDelegateTask(e.target.value)}
                  placeholder="Enter task..."
                  className="flex-1 bg-black/20 border-white/10 text-white"
                  onKeyDown={(e) => e.key === 'Enter' && submitDelegate()}
                  data-testid="delegate-task-input"
                />
                <Button onClick={submitDelegate} disabled={delegateLoading} className="bg-emerald-600 hover:bg-emerald-500" data-testid="delegate-btn">
                  {delegateLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDelegateAgent('')} className="text-white/30 hover:text-white">
                  &times;
                </Button>
              </div>
              {delegateResponse && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm text-emerald-400 font-medium">Response from {delegateResponse.agent}</span>
                  </div>
                  <p className="text-white/80 whitespace-pre-wrap text-sm">{delegateResponse.response}</p>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Handoff Form */}
        {showHandoff && (
          <GlassCard title="Create Task Handoff" icon={GitBranch}>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-white/50 block mb-1">From Agent</label>
                  <select
                    value={handoffForm.from_agent}
                    onChange={(e) => setHandoffForm({ ...handoffForm, from_agent: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                    data-testid="handoff-from-select"
                  >
                    {agentSelectOptions.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div className="hidden md:flex items-center justify-center pt-5">
                  <ArrowRight className="w-5 h-5 text-white/20" />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">To Agent</label>
                  <select
                    value={handoffForm.to_agent}
                    onChange={(e) => setHandoffForm({ ...handoffForm, to_agent: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                    data-testid="handoff-to-select"
                  >
                    <option value="">Select agent...</option>
                    {agentSelectOptions.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-white/50 block mb-1">Task Description *</label>
                <Textarea
                  value={handoffForm.task_description}
                  onChange={(e) => setHandoffForm({ ...handoffForm, task_description: e.target.value })}
                  placeholder="Describe the task..."
                  className="bg-black/20 border-white/10 text-white"
                  rows={3}
                  data-testid="handoff-task-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-white/50 block mb-1">Context</label>
                  <Input
                    value={handoffForm.context}
                    onChange={(e) => setHandoffForm({ ...handoffForm, context: e.target.value })}
                    placeholder="Additional context..."
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Priority</label>
                  <select
                    value={handoffForm.priority}
                    onChange={(e) => setHandoffForm({ ...handoffForm, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                    data-testid="handoff-priority-select"
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>
              {/* Standard Handoff Format fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/5">
                <div>
                  <label className="text-xs text-white/50 block mb-1">Goal</label>
                  <Input value={handoffForm.goal} onChange={(e) => setHandoffForm({ ...handoffForm, goal: e.target.value })} placeholder="What is the goal?" className="bg-black/20 border-white/10 text-white" data-testid="handoff-goal-input" />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Deliverable</label>
                  <Input value={handoffForm.deliverable} onChange={(e) => setHandoffForm({ ...handoffForm, deliverable: e.target.value })} placeholder="Expected deliverable" className="bg-black/20 border-white/10 text-white" data-testid="handoff-deliverable-input" />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Expected Output</label>
                  <Input value={handoffForm.expected_output} onChange={(e) => setHandoffForm({ ...handoffForm, expected_output: e.target.value })} placeholder="Expected output format" className="bg-black/20 border-white/10 text-white" />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Next Action</label>
                  <Input value={handoffForm.next_action} onChange={(e) => setHandoffForm({ ...handoffForm, next_action: e.target.value })} placeholder="Concrete next step" className="bg-black/20 border-white/10 text-white" />
                </div>
              </div>
              <div>
                <label className="text-xs text-white/50 block mb-1">Risks</label>
                <Input value={handoffForm.risks} onChange={(e) => setHandoffForm({ ...handoffForm, risks: e.target.value })} placeholder="Known risks (if any)" className="bg-black/20 border-white/10 text-white" data-testid="handoff-risks-input" />
              </div>
              <div className="flex gap-2">
                <Button onClick={createHandoff} className="bg-emerald-600 hover:bg-emerald-500" data-testid="submit-handoff-btn">Create Handoff</Button>
                <Button variant="outline" onClick={() => setShowHandoff(false)} className="bg-white/5 border-white/10 text-white/70">Cancel</Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Search (grid view only) */}
        {viewMode === 'grid' && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search agents by name, role, or ID..."
              className="pl-10 bg-white/[0.03] border-white/10 text-white"
              data-testid="agent-search-input"
            />
          </div>
        )}

        {/* Agent Views */}
        {loading ? (
          <div className="flex justify-center py-12">
            <RefreshCw className="w-6 h-6 animate-spin text-white/30" />
          </div>
        ) : viewMode === 'org' ? (
          <GlassCard title="Organization Hierarchy" subtitle="Click any node to interact" icon={GitFork}>
            <OrgChart
              agents={agents}
              capabilities={capabilities}
              onDelegate={handleDelegate}
              onClearSession={handleClearSession}
            />
          </GlassCard>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedAgents).map(([dept, deptAgents]) => (
              deptAgents.length > 0 && (
                <DepartmentSection
                  key={dept}
                  department={dept}
                  agents={deptAgents}
                  capabilities={capabilities}
                  onClearSession={handleClearSession}
                  onDelegate={handleDelegate}
                />
              )
            ))}
          </div>
        )}

        {/* Recent Handoffs */}
        <GlassCard title="Recent Handoffs" icon={GitBranch} noPadding>
          {handoffs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-white/30">
              <GitBranch className="w-10 h-10 mb-3 opacity-50" />
              <p className="text-sm">No handoffs yet</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {handoffs.slice(0, 5).map(handoff => (
                <div key={handoff.id} className="p-4 flex items-center gap-3" data-testid={`handoff-${handoff.id}`}>
                  {getStatusIcon(handoff.status)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{handoff.task}</p>
                    <p className="text-xs text-white/40">{handoff.from_agent} &rarr; {handoff.to_agent}</p>
                  </div>
                  <Badge className={`text-[10px] ${
                    handoff.priority === 'urgent' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                    handoff.priority === 'high' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                    'bg-white/10 text-white/50 border-white/10'
                  }`}>
                    {handoff.priority}
                  </Badge>
                  {handoff.status === 'pending' && (
                    <Button size="sm" onClick={() => updateHandoffStatus(handoff.id, 'accepted')} className="bg-emerald-600 hover:bg-emerald-500 h-7 text-xs" data-testid={`accept-handoff-${handoff.id}`}>
                      Accept
                    </Button>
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
