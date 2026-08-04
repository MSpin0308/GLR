import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { PriorityCard } from '@/components/mission/PriorityCard';
import { HealthMonitor } from '@/components/mission/HealthMonitor';
import { MoneySnapshot } from '@/components/mission/MoneySnapshot';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ListTodo,
  Bell,
  HelpCircle,
  Mic,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlayCircle,
  RefreshCw,
  ChevronRight,
  Activity,
  Timeline,
  FileText,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CockpitPage() {
  const [priorities, setPriorities] = useState([]);
  const [healthStatus, setHealthStatus] = useState({
    costs: { level: 'green', message: 'Loading...', fix: null },
    security: { level: 'green', message: 'Loading...', fix: null },
    system: { level: 'green', message: 'Loading...', fix: null }
  });
  const [financials, setFinancials] = useState({
    revenue: { current: 0, previous: 0 },
    costs: { current: 0, previous: 0 },
    profit: { current: 0, previous: 0 }
  });
  const [missions, setMissions] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [taskStats, setTaskStats] = useState({
    waiting: 0,
    inProgress: 0,
    blocked: 0,
    blockReasons: []
  });
  const [showHelp, setShowHelp] = useState(true);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [
        prioritiesRes,
        healthRes,
        financialsRes,
        missionsRes,
        approvalsRes,
        notificationsRes,
        taskStatsRes
      ] = await Promise.all([
        axios.get(`${API_URL}/api/mission/priorities`),
        axios.get(`${API_URL}/api/mission/health-status`),
        axios.get(`${API_URL}/api/mission/financials`),
        axios.get(`${API_URL}/api/mission/active-missions`),
        axios.get(`${API_URL}/api/mission/approvals`),
        axios.get(`${API_URL}/api/mission/notifications`),
        axios.get(`${API_URL}/api/mission/task-stats`)
      ]);

      setPriorities(prioritiesRes.data.priorities);
      setHealthStatus(healthRes.data.status);
      setFinancials(financialsRes.data);
      setMissions(missionsRes.data.missions);
      setApprovals(approvalsRes.data.approvals);
      setNotifications(notificationsRes.data.notifications);
      setTaskStats(taskStatsRes.data);
    } catch (error) {
      console.error('Failed to fetch cockpit data:', error);
      toast.error('Some data failed to load. Retrying...');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleApprove = async (id) => {
    try {
      await axios.post(`${API_URL}/api/mission/approve-request/${id}`);
      toast.success('Approved successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to approve request');
    }
  };

  const handleDeny = async (id) => {
    try {
      await axios.post(`${API_URL}/api/mission/deny-request/${id}`);
      toast.success('Request denied');
      fetchData();
    } catch (error) {
      toast.error('Failed to deny request');
    }
  };

  const handleQuickFix = async (type) => {
    try {
      await axios.post(`${API_URL}/api/mission/apply-fix/${type}`);
      toast.success('Fix applied successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to apply fix');
    }
  };

  const handleStartStandup = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/standup/start`);
      toast.success('Starting daily standup...');
    } catch (error) {
      toast.error('Failed to start standup');
    }
  };

  const handleAskTeam = async () => {
    try {
      await axios.post(`${API_URL}/api/mission/team-question`);
      toast.success('Routing your question to the team...');
    } catch (error) {
      toast.error('Failed to route question');
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">
              Mission Control Cockpit
            </h1>
            <p className="text-white/50 mt-1">Your command center for today's operations</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Button
              className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20"
              onClick={handleStartStandup}
              title="Start your daily standup meeting with Wednesday - creates tasks and notes"
            >
              <Users className="w-4 h-4 mr-2" />
              Daily Standup
            </Button>
            
            <Button
              className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
              onClick={handleAskTeam}
              title="Ask a question - Wednesday will route it to the right team member"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Ask the Team
            </Button>
          </div>
        </div>

        {/* Top Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Priorities */}
          <GlassCard 
            title="Today's Priorities" 
            icon={ListTodo}
            className="lg:col-span-1"
          >
            <div className="space-y-4">
              {priorities.slice(0, 3).map((priority) => (
                <PriorityCard
                  key={priority.id}
                  priority={priority}
                  onApprove={handleApprove}
                  onDeny={handleDeny}
                />
              ))}
              {priorities.length === 0 && (
                <div className="text-center py-6 text-white/40">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>All caught up!</p>
                </div>
              )}
            </div>
          </GlassCard>

          {/* System Health */}
          <GlassCard 
            title="System Health" 
            icon={Activity}
            className="lg:col-span-1"
          >
            <HealthMonitor 
              status={healthStatus}
              onFix={handleQuickFix}
            />
          </GlassCard>

          {/* Money Snapshot */}
          <GlassCard 
            title="Money Snapshot" 
            icon={Activity}
            className="lg:col-span-1"
          >
            <MoneySnapshot data={financials} />
          </GlassCard>
        </div>

        {/* Middle Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Missions */}
          <GlassCard 
            title="Active Missions" 
            icon={Timeline}
            className="lg:col-span-1"
          >
            <div className="space-y-4">
              {missions.map((mission) => (
                <div 
                  key={mission.id}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all"
                >
                  <h3 className="font-medium text-white">{mission.title}</h3>
                  <div className="mt-2 space-y-2">
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-blue-400"
                        style={{ width: `${mission.progress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">Stage {mission.currentStage}</span>
                      <span className="text-white/60">{mission.progress}%</span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-white/60">
                    <Clock className="w-4 h-4" />
                    <span>Next: {mission.nextMilestone}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Approvals Queue */}
          <GlassCard 
            title="Approvals Queue" 
            icon={Clock}
            className="lg:col-span-1"
          >
            <div className="space-y-4">
              {approvals.map((approval) => (
                <div 
                  key={approval.id}
                  className="p-4 rounded-xl bg-white/5 border border-white/10"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-white">{approval.title}</h3>
                      <p className="mt-1 text-sm text-white/60">{approval.description}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <Badge className="bg-white/10 text-white/60">
                          {approval.type}
                        </Badge>
                        <span className="text-sm text-white/40">
                          Requested by {approval.requestedBy}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center gap-3">
                    <Button
                      size="sm"
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400"
                      onClick={() => handleApprove(approval.id)}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      className="bg-red-500/10 hover:bg-red-500/20 text-red-400"
                      onClick={() => handleDeny(approval.id)}
                    >
                      Deny
                    </Button>
                  </div>
                </div>
              ))}
              {approvals.length === 0 && (
                <div className="text-center py-6 text-white/40">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No pending approvals</p>
                </div>
              )}
            </div>
          </GlassCard>

          {/* Action Center */}
          <GlassCard 
            title="Action Center" 
            icon={Bell}
            className="lg:col-span-1"
            actions={
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                {notifications.length} new
              </Badge>
            }
          >
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 ${
                      notification.priority === 'high' 
                        ? 'bg-red-400' 
                        : notification.priority === 'medium'
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`} />
                    <div>
                      <p className="text-sm text-white/80">{notification.message}</p>
                      <div className="mt-2 flex items-center gap-2">
                        {notification.action && (
                          <Button size="sm" variant="outline" className="h-7 bg-white/5">
                            {notification.action}
                          </Button>
                        )}
                        <span className="text-xs text-white/40">{notification.time}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Task Board Summary */}
          <GlassCard 
            title="Task Board" 
            icon={ListTodo}
            className="lg:col-span-1"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-bold text-white">{taskStats.waiting}</div>
                  <div className="text-sm text-white/60">Waiting</div>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-bold text-white">{taskStats.inProgress}</div>
                  <div className="text-sm text-white/60">In Progress</div>
                </div>
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-bold text-white">{taskStats.blocked}</div>
                  <div className="text-sm text-white/60">Blocked</div>
                </div>
              </div>
              
              {taskStats.blockReasons.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <h4 className="font-medium text-white mb-2">Blocked Tasks</h4>
                  <ul className="space-y-2">
                    {taskStats.blockReasons.map((reason, index) => (
                      <li key={index} className="text-sm text-white/60 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </GlassCard>

          {/* Help Panel */}
          <GlassCard 
            title="How to Read This" 
            icon={HelpCircle}
            className="lg:col-span-1"
            actions={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowHelp(!showHelp)}
                className="text-white/60 hover:text-white"
              >
                {showHelp ? 'Hide' : 'Show'} Help
              </Button>
            }
          >
            {showHelp && (
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-white mb-2">Traffic Lights</h4>
                  <ul className="space-y-2 text-sm text-white/60">
                    <li className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-400" />
                      Green - Everything's good
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      Yellow - Needs attention
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      Red - Urgent action needed
                    </li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-white mb-2">Quick Actions</h4>
                  <ul className="space-y-2 text-sm text-white/60">
                    <li>• Click any "Quick Fix" button to resolve issues</li>
                    <li>• Use "Ask Team" for help with any task</li>
                    <li>• "Daily Standup" starts your morning meeting</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium text-white mb-2">Need Help?</h4>
                  <Button
                    size="sm"
                    className="w-full justify-start bg-white/5 hover:bg-white/10 text-white"
                    onClick={handleAskTeam}
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Ask Wednesday for Help
                  </Button>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Voice Controls */}
          <GlassCard 
            title="Voice Controls" 
            icon={Mic}
            className="lg:col-span-1"
          >
            <div className="space-y-4">
              <Button
                className="w-full justify-start bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20"
                onClick={handleStartStandup}
                title="Start your daily standup meeting with Wednesday"
              >
                <Users className="w-4 h-4 mr-2" />
                Start Daily Standup
              </Button>
              
              <Button
                className="w-full justify-start bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20"
                onClick={handleAskTeam}
                title="Ask a question - gets routed to the right team member"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Ask the Team
              </Button>
            </div>
          </GlassCard>
        </div>
      </div>
    </MissionLayout>
  );
}