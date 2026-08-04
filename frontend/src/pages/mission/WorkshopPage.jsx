import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  ListTodo,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  Circle,
  PlayCircle,
  RefreshCw,
  GripVertical,
  ChevronRight,
  Zap,
  DollarSign,
  Tag,
  X,
  Edit2,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const TASK_COLUMNS = [
  { id: 'queued', label: 'Queued', color: 'white', icon: Circle },
  { id: 'in_progress', label: 'In Progress', color: 'blue', icon: PlayCircle },
  { id: 'review', label: 'Review', color: 'amber', icon: Clock },
  { id: 'done', label: 'Done', color: 'emerald', icon: CheckCircle2 }
];

// Model pricing per 1M tokens (estimates)
const MODEL_PRICING = {
  'claude-sonnet': { input: 3.0, output: 15.0 },
  'claude-haiku': { input: 0.25, output: 1.25 },
  'deepseek': { input: 0.14, output: 0.28 },
  'gemini-flash': { input: 0.075, output: 0.30 },
  'default': { input: 1.0, output: 3.0 }
};

// Estimate tokens based on task complexity
const estimateTokens = (task) => {
  const baseTokens = 500;
  const titleTokens = (task.title?.length || 0) * 2;
  const descTokens = (task.description?.length || 0) * 1.5;
  const timeMultiplier = (task.estimatedMinutes || 30) / 30;
  const priorityMultiplier = task.priority === 'high' ? 1.5 : task.priority === 'low' ? 0.7 : 1;
  
  return Math.round((baseTokens + titleTokens + descTokens) * timeMultiplier * priorityMultiplier);
};

// Calculate estimated cost
const estimateCost = (task, model = 'default') => {
  const tokens = estimateTokens(task);
  const pricing = MODEL_PRICING[model] || MODEL_PRICING.default;
  const inputCost = (tokens / 1000000) * pricing.input;
  const outputCost = (tokens * 2 / 1000000) * pricing.output; // Assume 2x output
  return (inputCost + outputCost).toFixed(4);
};

export default function WorkshopPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddTask, setShowAddTask] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [draggedTask, setDraggedTask] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  
  // New task form
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    estimatedMinutes: 30,
    tags: [],
    dri: '',
    done_criteria: '',
    next_action: '',
    risks: ''
  });
  const [newTag, setNewTag] = useState('');

  const fetchTasks = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/tasks`, { withCredentials: true });
      setTasks(res.data.tasks || []);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      // Fallback to localStorage
      const savedTasks = localStorage.getItem('missionControlTasks');
      if (savedTasks) {
        setTasks(JSON.parse(savedTasks));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Save to localStorage as backup
  useEffect(() => {
    if (!loading && tasks.length > 0) {
      localStorage.setItem('missionControlTasks', JSON.stringify(tasks));
    }
  }, [tasks, loading]);

  const addTask = async () => {
    if (!newTask.title.trim()) {
      toast.error('Please enter a task title');
      return;
    }
    
    try {
      const res = await axios.post(`${API_URL}/api/mission/tasks`, newTask, { withCredentials: true });
      setTasks([...tasks, res.data.task]);
      setNewTask({ title: '', description: '', priority: 'medium', estimatedMinutes: 30, tags: [], dri: '', done_criteria: '', next_action: '', risks: '' });
      setShowAddTask(false);
      toast.success('Task created');
    } catch (error) {
      // Fallback to local
      const localTask = {
        id: Date.now().toString(),
        ...newTask,
        status: 'queued',
        momentum: 70,
        createdAt: new Date().toISOString()
      };
      setTasks([...tasks, localTask]);
      setNewTask({ title: '', description: '', priority: 'medium', estimatedMinutes: 30, tags: [], dri: '', done_criteria: '', next_action: '', risks: '' });
      setShowAddTask(false);
      toast.success('Task created (local)');
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      const res = await axios.put(`${API_URL}/api/mission/tasks/${taskId}`, updates, { withCredentials: true });
      setTasks(tasks.map(t => t.id === taskId ? res.data.task : t));
      return res.data.task;
    } catch (error) {
      // Fallback to local update
      const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, ...updates } : t);
      setTasks(updatedTasks);
      return updatedTasks.find(t => t.id === taskId);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    await updateTask(taskId, { status: newStatus });
    toast.success(`Task moved to ${newStatus.replace('_', ' ')}`);
  };

  const deleteTask = async (taskId) => {
    try {
      await axios.delete(`${API_URL}/api/mission/tasks/${taskId}`, { withCredentials: true });
      setTasks(tasks.filter(t => t.id !== taskId));
      toast.success('Task deleted');
    } catch (error) {
      setTasks(tasks.filter(t => t.id !== taskId));
      toast.success('Task deleted (local)');
    }
  };

  const addTagToNewTask = () => {
    if (newTag.trim() && !newTask.tags.includes(newTag.trim())) {
      setNewTask({ ...newTask, tags: [...newTask.tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const removeTagFromNewTask = (tag) => {
    setNewTask({ ...newTask, tags: newTask.tags.filter(t => t !== tag) });
  };

  // Drag and Drop handlers
  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragOver = (e, columnId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(columnId);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e, columnId) => {
    e.preventDefault();
    setDragOverColumn(null);
    
    if (draggedTask && draggedTask.status !== columnId) {
      await updateTaskStatus(draggedTask.id, columnId);
    }
    setDraggedTask(null);
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  const getTasksByColumn = (columnId) => {
    return tasks
      .filter(task => task.status === columnId)
      .sort((a, b) => (b.momentum || 0) - (a.momentum || 0));
  };

  const TaskCard = ({ task }) => {
    const isEditing = editingTask === task.id;
    const [localEdit, setLocalEdit] = useState(task);
    const cost = estimateCost(task);

    const saveEdit = async () => {
      await updateTask(task.id, localEdit);
      setEditingTask(null);
      toast.success('Task updated');
    };

    if (isEditing) {
      return (
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
          <Input
            value={localEdit.title}
            onChange={(e) => setLocalEdit({ ...localEdit, title: e.target.value })}
            className="mb-2 bg-black/20 border-white/10 text-white"
            placeholder="Task title"
          />
          <Textarea
            value={localEdit.description || ''}
            onChange={(e) => setLocalEdit({ ...localEdit, description: e.target.value })}
            className="mb-2 bg-black/20 border-white/10 text-white text-sm"
            placeholder="Description (optional)"
            rows={2}
          />
          <div className="flex gap-2 mb-2">
            <select
              value={localEdit.priority}
              onChange={(e) => setLocalEdit({ ...localEdit, priority: e.target.value })}
              className="px-2 py-1 rounded bg-black/20 border border-white/10 text-white text-sm"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <Input
              type="number"
              value={localEdit.estimatedMinutes}
              onChange={(e) => setLocalEdit({ ...localEdit, estimatedMinutes: parseInt(e.target.value) || 30 })}
              className="w-20 bg-black/20 border-white/10 text-white text-sm"
              placeholder="Min"
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={saveEdit} className="bg-emerald-600 hover:bg-emerald-500">
              <Save className="w-3 h-3 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditingTask(null)} className="bg-white/5 border-white/10">
              Cancel
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div
        draggable
        onDragStart={(e) => handleDragStart(e, task)}
        onDragEnd={handleDragEnd}
        className={`p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all group cursor-grab active:cursor-grabbing ${
          draggedTask?.id === task.id ? 'opacity-50' : ''
        }`}
        data-testid={`task-${task.id}`}
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-white/20 group-hover:text-white/40" />
            {task.status === 'done' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : task.status === 'in_progress' ? (
              <PlayCircle className="w-5 h-5 text-blue-400" />
            ) : task.status === 'review' ? (
              <Clock className="w-5 h-5 text-amber-400" />
            ) : (
              <Circle className="w-5 h-5 text-white/30" />
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setEditingTask(task.id)}
              className="p-1 rounded hover:bg-white/10 text-white/30 hover:text-white transition-colors"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              onClick={() => deleteTask(task.id)}
              className="p-1 rounded hover:bg-red-500/20 text-white/30 hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
        
        <h4 className="font-medium text-white mb-1">{task.title}</h4>
        {task.description && (
          <p className="text-sm text-white/50 mb-2 line-clamp-2">{task.description}</p>
        )}
        
        {/* DRI / Done Criteria / Risks */}
        {(task.dri || task.done_criteria || task.risks) && (
          <div className="space-y-1 mb-2">
            {task.dri && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-white/30">DRI:</span>
                <span className="text-blue-400/80 font-medium">{task.dri}</span>
              </div>
            )}
            {task.done_criteria && (
              <div className="flex items-start gap-1.5 text-xs">
                <span className="text-white/30 shrink-0">Done:</span>
                <span className="text-white/50 line-clamp-1">{task.done_criteria}</span>
              </div>
            )}
            {task.risks && (
              <div className="flex items-start gap-1.5 text-xs">
                <span className="text-red-400/50 shrink-0">Risk:</span>
                <span className="text-red-400/40 line-clamp-1">{task.risks}</span>
              </div>
            )}
          </div>
        )}
        
        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {task.tags.map(tag => (
              <span key={tag} className="px-2 py-0.5 text-xs rounded-full bg-white/10 text-white/60">
                {tag}
              </span>
            ))}
          </div>
        )}
        
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
          <div className="flex items-center gap-3">
            {/* Priority */}
            <Badge className={`text-xs ${
              task.priority === 'high' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
              task.priority === 'low' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
              'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}>
              {task.priority}
            </Badge>
            
            {/* Time estimate */}
            {task.estimatedMinutes && (
              <div className="flex items-center gap-1 text-xs text-white/40">
                <Clock className="w-3 h-3" />
                <span>{task.estimatedMinutes}m</span>
              </div>
            )}
            
            {/* Cost estimate */}
            <div className="flex items-center gap-1 text-xs text-emerald-400/70">
              <DollarSign className="w-3 h-3" />
              <span>${cost}</span>
            </div>
          </div>
          
          {/* Momentum & Move */}
          <div className="flex items-center gap-2">
            {task.momentum && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                <Zap className="w-3 h-3 text-blue-400" />
                <span className="text-xs text-blue-400 font-mono">{task.momentum}%</span>
              </div>
            )}
            
            {task.status !== 'done' && (
              <button
                onClick={() => {
                  const nextStatus = task.status === 'queued' ? 'in_progress' : 
                                    task.status === 'in_progress' ? 'review' : 'done';
                  updateTaskStatus(task.id, nextStatus);
                }}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
                title="Move to next stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const totalEstimatedCost = tasks
    .filter(t => t.status !== 'done')
    .reduce((sum, t) => sum + parseFloat(estimateCost(t)), 0)
    .toFixed(4);

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Workshop</h1>
            <p className="text-white/50 mt-1">Drag tasks between columns to update status</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-sm">
              <span className="text-white/50">Est. Cost: </span>
              <span className="text-emerald-400 font-mono">${totalEstimatedCost}</span>
            </div>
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
              data-testid="add-task-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Task
            </Button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4">
          {TASK_COLUMNS.map(col => {
            const count = getTasksByColumn(col.id).length;
            const Icon = col.icon;
            return (
              <div
                key={col.id}
                className={`p-4 rounded-xl bg-white/5 border border-white/10`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Icon className={`w-4 h-4 text-${col.color === 'white' ? 'white/50' : col.color + '-400'}`} />
                  <span className="text-sm text-white/50">{col.label}</span>
                </div>
                <p className="text-2xl font-heading font-bold text-white">{count}</p>
              </div>
            );
          })}
        </div>

        {/* Add Task Modal */}
        {showAddTask && (
          <GlassCard title="Create New Task" icon={Plus}>
            <div className="space-y-4">
              <Input
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                placeholder="Task title *"
                className="bg-black/20 border-white/10 text-white"
                autoFocus
              />
              <Textarea
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                placeholder="Description (optional)"
                className="bg-black/20 border-white/10 text-white"
                rows={3}
              />
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-white/50 block mb-1">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Est. Minutes</label>
                  <Input
                    type="number"
                    value={newTask.estimatedMinutes}
                    onChange={(e) => setNewTask({ ...newTask, estimatedMinutes: parseInt(e.target.value) || 30 })}
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Est. Cost</label>
                  <div className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">
                    ${estimateCost(newTask)}
                  </div>
                </div>
              </div>
              
              {/* Tags */}
              <div>
                <label className="text-xs text-white/50 block mb-1">Tags</label>
                <div className="flex gap-2 flex-wrap mb-2">
                  {newTask.tags.map(tag => (
                    <span key={tag} className="px-2 py-1 text-sm rounded-full bg-white/10 text-white/70 flex items-center gap-1">
                      {tag}
                      <button onClick={() => removeTagFromNewTask(tag)} className="hover:text-red-400">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add tag"
                    className="flex-1 bg-black/20 border-white/10 text-white"
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTagToNewTask())}
                  />
                  <Button variant="outline" onClick={addTagToNewTask} className="bg-white/5 border-white/10">
                    <Tag className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* DRI / Done Criteria / Next Action / Risks */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/50 block mb-1">DRI (Owner Agent)</label>
                  <select
                    value={newTask.dri}
                    onChange={(e) => setNewTask({ ...newTask, dri: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm"
                    data-testid="task-dri-select"
                  >
                    <option value="">Unassigned</option>
                    <option value="wednesday">Wednesday (CEO)</option>
                    <option value="saturday">Saturday (CSO)</option>
                    <option value="sunday">Sunday (R&D)</option>
                    <option value="pmo">PMO (Chief of Staff)</option>
                    <option value="monday">Monday (Revenue)</option>
                    <option value="tuesday">Tuesday (Marketing)</option>
                    <option value="thursday">Thursday (CTO)</option>
                    <option value="friday">Friday (CFO)</option>
                    <option value="sentinel">Sentinel (Security)</option>
                    <option value="reliability">Reliability (QA)</option>
                    <option value="keeper">Keeper (DevOps)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Done Criteria</label>
                  <Input
                    value={newTask.done_criteria}
                    onChange={(e) => setNewTask({ ...newTask, done_criteria: e.target.value })}
                    placeholder="How do we know it's done?"
                    className="bg-black/20 border-white/10 text-white"
                    data-testid="task-done-criteria-input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/50 block mb-1">Next Action</label>
                  <Input
                    value={newTask.next_action}
                    onChange={(e) => setNewTask({ ...newTask, next_action: e.target.value })}
                    placeholder="Concrete next step"
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/50 block mb-1">Risks</label>
                  <Input
                    value={newTask.risks}
                    onChange={(e) => setNewTask({ ...newTask, risks: e.target.value })}
                    placeholder="Known risks (if any)"
                    className="bg-black/20 border-white/10 text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button onClick={addTask} className="bg-emerald-600 hover:bg-emerald-500">
                  Create Task
                </Button>
                <Button variant="outline" onClick={() => setShowAddTask(false)} className="bg-white/5 border-white/10">
                  Cancel
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Kanban Board */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {TASK_COLUMNS.map(column => (
            <div key={column.id} className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <column.icon className={`w-4 h-4 text-${column.color === 'white' ? 'white/50' : column.color + '-400'}`} />
                  <h3 className="font-medium text-white/70">{column.label}</h3>
                </div>
                <Badge className="bg-white/10 text-white/60 border-white/10">
                  {getTasksByColumn(column.id).length}
                </Badge>
              </div>
              
              <div 
                className={`space-y-3 min-h-[300px] p-3 rounded-xl border transition-all ${
                  dragOverColumn === column.id 
                    ? 'bg-blue-500/10 border-blue-500/30' 
                    : 'bg-white/5 border-white/10'
                }`}
                onDragOver={(e) => handleDragOver(e, column.id)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, column.id)}
              >
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-5 h-5 text-white/30 animate-spin" />
                  </div>
                ) : getTasksByColumn(column.id).length === 0 ? (
                  <div className="text-center py-12 text-white/30">
                    <ListTodo className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Drop tasks here</p>
                  </div>
                ) : (
                  getTasksByColumn(column.id).map(task => (
                    <TaskCard key={task.id} task={task} />
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Info Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-400">Momentum Score</h4>
                <p className="text-sm text-blue-200/70 mt-1">
                  Tasks are ranked by momentum (0-100%). Higher priority and older queued tasks get boosted automatically.
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-start gap-3">
              <DollarSign className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-emerald-400">Cost Estimation</h4>
                <p className="text-sm text-emerald-200/70 mt-1">
                  Estimated costs based on task complexity, time, and priority. Uses default model pricing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MissionLayout>
  );
}
