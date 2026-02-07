import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Search, Plus, RefreshCw, Trash2, ChevronDown, ChevronUp, Target, TrendingUp,
  Lightbulb, Eye, XCircle, CheckCircle2, Archive, Filter, Bot
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const CATEGORIES = [
  { id: 'opportunity', label: 'Opportunity', color: 'emerald' },
  { id: 'competitive', label: 'Competitive Intel', color: 'amber' },
  { id: 'market', label: 'Market Analysis', color: 'blue' },
  { id: 'technology', label: 'Technology', color: 'purple' },
  { id: 'trend', label: 'Trend', color: 'sky' }
];

const STATUSES = [
  { id: 'new', label: 'New', icon: Lightbulb, color: 'white' },
  { id: 'investigating', label: 'Investigating', icon: Eye, color: 'blue' },
  { id: 'validated', label: 'Validated', icon: CheckCircle2, color: 'emerald' },
  { id: 'invalidated', label: 'Invalidated', icon: XCircle, color: 'red' },
  { id: 'archived', label: 'Archived', icon: Archive, color: 'zinc' }
];

function getCategoryColor(cat) {
  const c = CATEGORIES.find(c => c.id === cat);
  return c ? c.color : 'zinc';
}

export default function ResearchPage() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [form, setForm] = useState({
    title: '', category: 'opportunity', description: '', source: '',
    assigned_agent: 'saturday', priority: 'medium', tags: '', market_size: '',
    findings: '', action_items: '', confidence: 50
  });
  const [editId, setEditId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const params = {};
      if (filterCat) params.category = filterCat;
      if (filterStatus) params.status = filterStatus;
      const [itemsRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/research/items`, { params, withCredentials: true }),
        axios.get(`${API_URL}/api/mission/research/stats`, { withCredentials: true })
      ]);
      setItems(itemsRes.data.items || []);
      setStats(statsRes.data);
    } catch (e) {
      toast.error('Failed to load research data');
    } finally { setLoading(false); }
  }, [filterCat, filterStatus]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const submitItem = async () => {
    if (!form.title.trim()) { toast.error('Title required'); return; }
    const payload = {
      ...form,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      action_items: form.action_items ? form.action_items.split('\n').filter(Boolean) : [],
      confidence: parseInt(form.confidence) || null
    };
    try {
      if (editId) {
        await axios.put(`${API_URL}/api/mission/research/items/${editId}`, payload, { withCredentials: true });
        toast.success('Updated');
      } else {
        await axios.post(`${API_URL}/api/mission/research/items`, payload, { withCredentials: true });
        toast.success('Created');
      }
      setShowForm(false);
      setEditId(null);
      setForm({ title: '', category: 'opportunity', description: '', source: '', assigned_agent: 'saturday', priority: 'medium', tags: '', market_size: '', findings: '', action_items: '', confidence: 50 });
      fetchData();
    } catch (e) { toast.error('Failed'); }
  };

  const deleteItem = async (id) => {
    try {
      await axios.delete(`${API_URL}/api/mission/research/items/${id}`, { withCredentials: true });
      toast.success('Deleted');
      fetchData();
    } catch (e) { toast.error('Failed'); }
  };

  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API_URL}/api/mission/research/items/${id}`, { status }, { withCredentials: true });
      fetchData();
    } catch (e) { toast.error('Failed'); }
  };

  const editItem = (item) => {
    setForm({
      title: item.title, category: item.category, description: item.description || '',
      source: item.source || '', assigned_agent: item.assigned_agent || 'saturday',
      priority: item.priority || 'medium', tags: (item.tags || []).join(', '),
      market_size: item.market_size || '', findings: item.findings || '',
      action_items: (item.action_items || []).join('\n'), confidence: item.confidence || 50
    });
    setEditId(item.id);
    setShowForm(true);
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="research-title">Use Case Research</h1>
            <p className="text-white/50 mt-1 text-sm">Market scanning, competitive intel & opportunity tracking</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchData} className="bg-white/5 border-white/10 text-white" data-testid="refresh-research-btn"><RefreshCw className="w-4 h-4" /></Button>
            <Button size="sm" onClick={() => { setShowForm(!showForm); setEditId(null); }} className="bg-emerald-600 hover:bg-emerald-500" data-testid="add-research-btn"><Plus className="w-4 h-4 mr-1" /> New Research</Button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {CATEGORIES.map(cat => (
              <div key={cat.id} className={`p-3 rounded-xl bg-${cat.color}-500/5 border border-${cat.color}-500/15`}>
                <span className="text-xs text-white/40">{cat.label}</span>
                <p className="text-lg font-heading font-bold text-white">{stats.by_category?.[cat.id] || 0}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          <select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="px-3 py-1.5 rounded-lg bg-black/20 border border-white/10 text-white text-xs" data-testid="filter-category">
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-1.5 rounded-lg bg-black/20 border border-white/10 text-white text-xs" data-testid="filter-status">
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>

        {/* Create/Edit Form */}
        {showForm && (
          <GlassCard title={editId ? "Edit Research Item" : "New Research Item"} icon={Lightbulb}>
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Title *</label>
                  <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Research title..." className="bg-black/20 border-white/10 text-white" data-testid="research-title-input" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-white/50 mb-1 block">Category</label>
                    <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm" data-testid="research-category-select">
                      {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-white/50 mb-1 block">Priority</label>
                    <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Description</label>
                <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Describe the research item..." className="bg-black/20 border-white/10 text-white" rows={2} data-testid="research-desc-input" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Source URL</label>
                  <Input value={form.source} onChange={e => setForm({...form, source: e.target.value})} placeholder="https://..." className="bg-black/20 border-white/10 text-white" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Market Size</label>
                  <Input value={form.market_size} onChange={e => setForm({...form, market_size: e.target.value})} placeholder="e.g. $50B TAM" className="bg-black/20 border-white/10 text-white" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Assigned Agent</label>
                  <select value={form.assigned_agent} onChange={e => setForm({...form, assigned_agent: e.target.value})} className="w-full px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm" data-testid="research-agent-select">
                    <option value="saturday">Saturday (CSO)</option>
                    <option value="sunday">Sunday (R&D)</option>
                    <option value="bi">BI (Analytics)</option>
                    <option value="tuesday">Tuesday (Marketing)</option>
                    <option value="monday">Monday (Revenue)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Findings</label>
                <Textarea value={form.findings} onChange={e => setForm({...form, findings: e.target.value})} placeholder="Key findings..." className="bg-black/20 border-white/10 text-white" rows={2} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Tags (comma-separated)</label>
                  <Input value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} placeholder="ai, saas, fintech" className="bg-black/20 border-white/10 text-white" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">Confidence: {form.confidence}%</label>
                  <input type="range" min="0" max="100" value={form.confidence} onChange={e => setForm({...form, confidence: e.target.value})} className="w-full" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={submitItem} className="bg-emerald-600 hover:bg-emerald-500" data-testid="submit-research-btn">{editId ? 'Update' : 'Create'}</Button>
                <Button variant="outline" onClick={() => { setShowForm(false); setEditId(null); }} className="bg-white/5 border-white/10 text-white/70">Cancel</Button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Research Items */}
        {loading ? (
          <div className="flex justify-center py-12"><RefreshCw className="w-6 h-6 animate-spin text-white/30" /></div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-white/30">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-40" />
            <p className="text-sm">No research items yet. Start scanning for opportunities.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => {
              const catColor = getCategoryColor(item.category);
              const status = STATUSES.find(s => s.id === item.status) || STATUSES[0];
              const StatusIcon = status.icon;
              return (
                <div key={item.id} className={`p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/15 transition-all`} data-testid={`research-item-${item.id}`}>
                  <div className="flex items-start gap-3">
                    <StatusIcon className={`w-4 h-4 mt-1 shrink-0 text-${status.color}-400`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-medium text-white">{item.title}</h4>
                        <Badge className={`text-[10px] bg-${catColor}-500/15 text-${catColor}-400 border-${catColor}-500/25`}>{item.category}</Badge>
                        {item.priority === 'high' && <Badge className="text-[10px] bg-red-500/15 text-red-400 border-red-500/25">high</Badge>}
                        {item.confidence != null && (
                          <span className="text-[10px] text-white/30">{item.confidence}% confidence</span>
                        )}
                      </div>
                      {item.description && <p className="text-xs text-white/40 mt-1 line-clamp-2">{item.description}</p>}
                      {item.findings && <p className="text-xs text-emerald-400/60 mt-1 line-clamp-1">Findings: {item.findings}</p>}
                      <div className="flex items-center gap-3 mt-2">
                        {item.assigned_agent && (
                          <span className="text-[10px] text-white/30 flex items-center gap-1"><Bot className="w-3 h-3" />{item.assigned_agent}</span>
                        )}
                        {item.market_size && <span className="text-[10px] text-white/30">{item.market_size}</span>}
                        {(item.tags || []).map(tag => (
                          <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/30">{tag}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.status !== 'validated' && item.status !== 'invalidated' && (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => updateStatus(item.id, 'investigating')} className="h-7 px-2 text-[10px] text-blue-400/60 hover:text-blue-400">Investigate</Button>
                          <Button variant="ghost" size="sm" onClick={() => updateStatus(item.id, 'validated')} className="h-7 px-2 text-[10px] text-emerald-400/60 hover:text-emerald-400">Validate</Button>
                        </>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => editItem(item)} className="h-7 px-2 text-[10px] text-white/30 hover:text-white">Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteItem(item.id)} className="h-7 px-2 text-[10px] text-white/30 hover:text-red-400" data-testid={`delete-research-${item.id}`}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </MissionLayout>
  );
}
