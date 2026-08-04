import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Clock,
  Plus,
  Trash2,
  RefreshCw,
  Play,
  Pause,
  Calendar,
  Zap,
  CheckCircle2,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CronSchedulerPage() {
  const [tasks, setTasks] = useState([]);
  const [presets, setPresets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddTask, setShowAddTask] = useState(false);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  
  // Form state
  const [form, setForm] = useState({
    name: '',
    description: '',
    cron_expression: '0 9 * * *',
    agent: 'main',
    task_type: 'message',
    payload: '',
    enabled: true,
    tags: []
  });
  const [newTag, setNewTag] = useState('');

  const fetchTasks = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/cron`, { withCredentials: true });
      setTasks(res.data.tasks || []);
    } catch (error) {
      toast.error('Failed to fetch scheduled tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPresets = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/cron/presets/list`, { withCredentials: true });
      setPresets(res.data.presets || []);
    } catch (error) {
      console.error('Failed to fetch presets:', error);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchPresets();
  }, [fetchTasks]);

  const validateCron = async (expression) => {
    setValidating(true);
    try {
      const res = await axios.post(
        `${API_URL}/api/mission/cron/validate`,
        null,
        { params: { expression }, withCredentials: true }
      );
      setValidationResult(res.data);
    } catch (error) {
      setValidationResult({ valid: false, error: 'Validation failed' });
    } finally {
      setValidating(false);
    }
  };

  const createTask = async () => {
    if (!form.name.trim() || !form.payload.trim()) {
      toast.error('Please fill in name and task content');
      return;
    }
    
    try {
      await axios.post(`${API_URL}/api/mission/cron`, form, { withCredentials: true });
      toast.success('Scheduled task created');
      setShowAddTask(false);
      setForm({
        name: '', description: '', cron_expression: '0 9 * * *',
        agent: 'main', task_type: 'message', payload: '', enabled: true, tags: []
      });
      setValidationResult(null);
      fetchTasks();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create task');
    }
  };

  const toggleTask = async (taskId) => {
    try {
      const res = await axios.post(`${API_URL}/api/mission/cron/${taskId}/toggle`, {}, { withCredentials: true });
      toast.success(res.data.message);
      fetchTasks();
    } catch (error) {
      toast.error('Failed to toggle task');
    }
  };

  const deleteTask = async (taskId, taskName) => {
    if (!confirm(`Delete scheduled task "${taskName}"?`)) return;
    
    try {
      await axios.delete(`${API_URL}/api/mission/cron/${taskId}`, { withCredentials: true });
      toast.success('Task deleted');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const runTaskNow = async (taskId) => {
    try {
      const res = await axios.post(`${API_URL}/api/mission/cron/${taskId}/run`, {}, { withCredentials: true });
      toast.success(res.data.message);
      fetchTasks();
    } catch (error) {
      toast.error('Failed to run task');
    }
  };

  const addTag = () => {
    if (newTag.trim() && !form.tags.includes(newTag.trim())) {
      setForm({ ...form, tags: [...form.tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const formatNextRun = (isoDate) => {
    if (!isoDate) return 'N/A';
    try {
      const date = new Date(isoDate);
      const now = new Date();
      const diff = date - now;
      
      if (diff < 60000) return 'in < 1 min';
      if (diff < 3600000) return `in ${Math.round(diff / 60000)} min`;
      if (diff < 86400000) return `in ${Math.round(diff / 3600000)} hours`;
      
      return date.toLocaleString();
    } catch {
      return isoDate;
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Cron Scheduler</h1>
            <p className="text-white/50 mt-1">Schedule recurring tasks for Wednesday</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTasks}
              className="bg-white/5 border-white/10 text-white"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowAddTask(true)}
              className="bg-blue-600 hover:bg-blue-500"
              data-testid="add-cron-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Schedule
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-white/50">Total Schedules</span>
            </div>
            <p className="text-2xl font-heading font-bold text-white">{tasks.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-white/50">Enabled</span>
            </div>
            <p className="text-2xl font-heading font-bold text-white">
              {tasks.filter(t => t.enabled).length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="text-sm text-white/50">Total Runs</span>
            </div>
            <p className="text-2xl font-heading font-bold text-white">
              {tasks.reduce((sum, t) => sum + (t.run_count || 0), 0)}
            </p>
          </div>
        </div>

        {/* Add Task Form */}
        {showAddTask && (
          <GlassCard title="Create Scheduled Task" icon={Plus}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-white/50 block mb-1">Task Name *</label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Daily Summary"
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-sm text-white/50 block mb-1">Agent</label>
                  <select
                    value={form.agent}
                    onChange={(e) => setForm({ ...form, agent: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
                  >
                    <option value="main">Wednesday (Main)</option>
                    <option value="research">Research Agent</option>
                    <option value="quick-tasks">Quick Tasks</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="text-sm text-white/50 block mb-1">Schedule (Cron Expression) *</label>
                <div className="flex gap-2">
                  <Input
                    value={form.cron_expression}
                    onChange={(e) => {
                      setForm({ ...form, cron_expression: e.target.value });
                      setValidationResult(null);
                    }}
                    placeholder="0 9 * * *"
                    className="flex-1 bg-black/20 border-white/10 text-white font-mono"
                  />
                  <Button
                    variant="outline"
                    onClick={() => validateCron(form.cron_expression)}
                    disabled={validating}
                    className="bg-white/5 border-white/10"
                  >
                    {validating ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Validate'}
                  </Button>
                </div>
                
                {/* Quick presets */}
                <div className="flex flex-wrap gap-2 mt-2">
                  {presets.slice(0, 6).map(preset => (
                    <button
                      key={preset.expression}
                      onClick={() => {
                        setForm({ ...form, cron_expression: preset.expression });
                        setValidationResult(null);
                      }}
                      className="px-2 py-1 text-xs rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
                
                {/* Validation result */}
                {validationResult && (
                  <div className={`mt-2 p-3 rounded-lg ${
                    validationResult.valid ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'
                  }`}>
                    {validationResult.valid ? (
                      <div>
                        <p className="text-emerald-400 text-sm flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          {validationResult.readable}
                        </p>
                        {validationResult.next_runs && (
                          <div className="mt-2 text-xs text-emerald-200/70">
                            <p>Next runs:</p>
                            <ul className="mt-1 space-y-0.5">
                              {validationResult.next_runs.slice(0, 3).map((run, i) => (
                                <li key={i}>{new Date(run).toLocaleString()}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-red-400 text-sm flex items-center gap-2">
                        <AlertCircle className="w-4 h-4" />
                        {validationResult.error}
                      </p>
                    )}
                  </div>
                )}
              </div>
              
              <div>
                <label className="text-sm text-white/50 block mb-1">Task Content *</label>
                <Textarea
                  value={form.payload}
                  onChange={(e) => setForm({ ...form, payload: e.target.value })}
                  placeholder="Enter the message or command to run..."
                  className="bg-black/20 border-white/10 text-white"
                  rows={3}
                />
              </div>
              
              <div>
                <label className="text-sm text-white/50 block mb-1">Description</label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional description..."
                  className="bg-black/20 border-white/10 text-white"
                />
              </div>
              
              <div className="flex gap-3">
                <Button onClick={createTask} className="bg-emerald-600 hover:bg-emerald-500">
                  Create Schedule
                </Button>
                <Button variant="outline" onClick={() => setShowAddTask(false)} className="bg-white/5 border-white/10">
                  Cancel
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Tasks List */}
        <GlassCard title="Scheduled Tasks" icon={Calendar} noPadding>
          {loading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin text-white/30" />
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-white/40">
              <Clock className="w-12 h-12 mb-4 opacity-50" />
              <p>No scheduled tasks yet</p>
              <p className="text-sm mt-1">Create a schedule to automate recurring tasks</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {tasks.map(task => (
                <div
                  key={task.id}
                  className={`p-4 flex items-center gap-4 ${!task.enabled ? 'opacity-50' : ''}`}
                  data-testid={`cron-task-${task.id}`}
                >
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      task.enabled ? 'bg-emerald-500/20' : 'bg-white/10'
                    }`}
                  >
                    {task.enabled ? (
                      <Play className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Pause className="w-5 h-5 text-white/40" />
                    )}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-white">{task.name}</h4>
                    <p className="text-sm text-white/50 truncate">{task.payload}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-white/40">
                      <span className="font-mono">{task.cron_expression}</span>
                      <span>•</span>
                      <span>{task.schedule_readable}</span>
                      {task.run_count > 0 && (
                        <>
                          <span>•</span>
                          <span>{task.run_count} runs</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                      {task.agent}
                    </Badge>
                    <div className="text-right">
                      <p className="text-xs text-white/40">Next run</p>
                      <p className="text-sm text-white/70">{formatNextRun(task.next_run)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => runTaskNow(task.id)}
                      className="text-white/50 hover:text-emerald-400"
                      title="Run now"
                    >
                      <Zap className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteTask(task.id, task.name)}
                      className="text-white/50 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Cron Help */}
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <h4 className="font-medium text-blue-400 mb-2">Cron Expression Format</h4>
          <p className="text-sm text-blue-200/70 font-mono mb-2">
            minute hour day month weekday
          </p>
          <div className="grid grid-cols-5 gap-2 text-xs text-blue-200/60">
            <div>0-59</div>
            <div>0-23</div>
            <div>1-31</div>
            <div>1-12</div>
            <div>0-6 (Sun=0)</div>
          </div>
          <p className="text-sm text-blue-200/70 mt-2">
            Use * for "any", */n for "every n", and comma for multiple values.
          </p>
        </div>
      </div>
    </MissionLayout>
  );
}
