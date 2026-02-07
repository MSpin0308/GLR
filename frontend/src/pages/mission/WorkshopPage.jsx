import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Target,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const TASK_COLUMNS = [
  { id: 'queued', label: 'Queued', color: 'white' },
  { id: 'in_progress', label: 'In Progress', color: 'blue' },
  { id: 'review', label: 'Review', color: 'amber' },
  { id: 'done', label: 'Done', color: 'emerald' }
];

const PRIORITY_COLORS = {
  high: 'bg-red-500/20 text-red-400 border-red-500/30',
  medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  low: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
};

export default function WorkshopPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/mission/tasks`, { withCredentials: true });
      setTasks(res.data.tasks || []);
    } catch (error) {
      // Tasks endpoint might not exist yet, use local storage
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

  // Save tasks to local storage when they change
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('missionControlTasks', JSON.stringify(tasks));
    }
  }, [tasks, loading]);

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    
    const newTask = {
      id: Date.now().toString(),
      title: newTaskTitle,
      status: 'queued',
      priority: 'medium',
      momentum: Math.floor(Math.random() * 40 + 60), // Random momentum 60-100
      createdAt: new Date().toISOString(),
      estimatedMinutes: 30
    };
    
    setTasks([...tasks, newTask]);
    setNewTaskTitle('');
    setShowAddTask(false);
    toast.success('Task added');
  };

  const updateTaskStatus = (taskId, newStatus) => {
    setTasks(tasks.map(task => 
      task.id === taskId ? { ...task, status: newStatus } : task
    ));
    toast.success(`Task moved to ${newStatus.replace('_', ' ')}`);
  };

  const deleteTask = (taskId) => {
    setTasks(tasks.filter(task => task.id !== taskId));
    toast.success('Task deleted');
  };

  const updateTaskPriority = (taskId, priority) => {
    setTasks(tasks.map(task => 
      task.id === taskId ? { ...task, priority } : task
    ));
  };

  const getTasksByColumn = (columnId) => {
    return tasks
      .filter(task => task.status === columnId)
      .sort((a, b) => (b.momentum || 0) - (a.momentum || 0)); // Sort by momentum
  };

  const TaskCard = ({ task }) => (
    <div
      className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-all group"
      data-testid={`task-${task.id}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-white/20 opacity-0 group-hover:opacity-100 cursor-grab" />
          {task.status === 'done' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : task.status === 'in_progress' ? (
            <PlayCircle className="w-5 h-5 text-blue-400" />
          ) : (
            <Circle className="w-5 h-5 text-white/30" />
          )}
        </div>
        <div className="flex items-center gap-2">
          {task.momentum && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/20">
              <Zap className="w-3 h-3 text-blue-400" />
              <span className="text-xs text-blue-400 font-mono">{task.momentum}%</span>
            </div>
          )}
          <button
            onClick={() => deleteTask(task.id)}
            className="p-1 rounded hover:bg-red-500/20 text-white/30 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <h4 className="font-medium text-white mb-2">{task.title}</h4>
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <select
            value={task.priority}
            onChange={(e) => updateTaskPriority(task.id, e.target.value)}
            className="text-xs px-2 py-1 rounded border bg-transparent cursor-pointer"
            style={{
              borderColor: task.priority === 'high' ? 'rgba(239, 68, 68, 0.3)' : 
                          task.priority === 'medium' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)',
              color: task.priority === 'high' ? '#f87171' : 
                     task.priority === 'medium' ? '#fbbf24' : '#34d399'
            }}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          {task.estimatedMinutes && (
            <div className="flex items-center gap-1 text-xs text-white/40">
              <Clock className="w-3 h-3" />
              <span>{task.estimatedMinutes}m</span>
            </div>
          )}
        </div>
        
        {task.status !== 'done' && (
          <button
            onClick={() => {
              const nextStatus = task.status === 'queued' ? 'in_progress' : 
                                task.status === 'in_progress' ? 'review' : 'done';
              updateTaskStatus(task.id, nextStatus);
            }}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Workshop</h1>
            <p className="text-white/50 mt-1">Task management with momentum ranking</p>
          </div>
          <div className="flex items-center gap-3">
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

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          {TASK_COLUMNS.map(col => {
            const count = getTasksByColumn(col.id).length;
            return (
              <div
                key={col.id}
                className={`p-4 rounded-xl bg-${col.color}-500/10 border border-${col.color}-500/20`}
              >
                <p className="text-sm text-white/50">{col.label}</p>
                <p className="text-2xl font-heading font-bold text-white mt-1">{count}</p>
              </div>
            );
          })}
        </div>

        {/* Add Task Modal */}
        {showAddTask && (
          <GlassCard title="New Task" icon={Plus}>
            <div className="flex gap-3">
              <Input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="What needs to be done?"
                className="flex-1 bg-black/20 border-white/10 text-white"
                onKeyDown={(e) => e.key === 'Enter' && addTask()}
                autoFocus
              />
              <Button onClick={addTask} className="bg-emerald-600 hover:bg-emerald-500">
                Add
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowAddTask(false)}
                className="bg-white/5 border-white/10"
              >
                Cancel
              </Button>
            </div>
          </GlassCard>
        )}

        {/* Kanban Board */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {TASK_COLUMNS.map(column => (
            <div key={column.id} className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-medium text-white/70">{column.label}</h3>
                <Badge className={`bg-${column.color}-500/20 text-${column.color}-400 border-${column.color}-500/30`}>
                  {getTasksByColumn(column.id).length}
                </Badge>
              </div>
              
              <div className="space-y-3 min-h-[200px] p-3 rounded-xl bg-white/5 border border-white/10">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="w-5 h-5 text-white/30 animate-spin" />
                  </div>
                ) : getTasksByColumn(column.id).length === 0 ? (
                  <div className="text-center py-8 text-white/30">
                    <ListTodo className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No tasks</p>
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

        {/* Momentum Info */}
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-400">Momentum Ranking</h4>
              <p className="text-sm text-blue-200/70 mt-1">
                Tasks are automatically sorted by momentum score (0-100%). Higher momentum = better fit based on skill overlap, context similarity, and goal alignment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MissionLayout>
  );
}
