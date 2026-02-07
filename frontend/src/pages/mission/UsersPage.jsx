import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Users, UserPlus, Shield, Crown, Eye, Settings, Trash2, RefreshCw, Mail
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ROLE_CONFIG = {
  owner: { color: 'amber', icon: Crown },
  admin: { color: 'purple', icon: Shield },
  operator: { color: 'blue', icon: Settings },
  viewer: { color: 'zinc', icon: Eye }
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [roles, setRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');

  const fetchData = useCallback(async () => {
    try {
      const [usersRes, rolesRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/users`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/users/roles`, { withCredentials: true })
      ]);
      setUsers(usersRes.data.users || []);
      setInvites(usersRes.data.invites || []);
      setRoles(rolesRes.data.roles || {});
    } catch (e) {
      console.error('Failed to fetch users:', e);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      toast.error('Enter a valid email');
      return;
    }
    try {
      await axios.post(`${API_URL}/api/mission/users/invite`, { email: inviteEmail, role: inviteRole }, { withCredentials: true });
      toast.success(`Invited ${inviteEmail}`);
      setInviteEmail('');
      setShowInvite(false);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to invite');
    }
  };

  const handleRoleChange = async (email, newRole) => {
    try {
      await axios.put(`${API_URL}/api/mission/users/${encodeURIComponent(email)}/role`, { role: newRole }, { withCredentials: true });
      toast.success(`Updated role for ${email}`);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed');
    }
  };

  const handleRevoke = async (email) => {
    try {
      await axios.delete(`${API_URL}/api/mission/users/${encodeURIComponent(email)}`, { withCredentials: true });
      toast.success(`Revoked access for ${email}`);
      fetchData();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed');
    }
  };

  return (
    <MissionLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="users-title">Team Access</h1>
            <p className="text-white/50 mt-1 text-sm">Manage who can access Mission Control</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchData} className="bg-white/5 border-white/10 text-white"><RefreshCw className="w-4 h-4" /></Button>
            <Button size="sm" onClick={() => setShowInvite(!showInvite)} className="bg-blue-600 hover:bg-blue-500" data-testid="invite-user-btn"><UserPlus className="w-4 h-4 mr-1" /> Invite</Button>
          </div>
        </div>

        {/* Invite Form */}
        {showInvite && (
          <GlassCard title="Invite User" icon={UserPlus}>
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="text-xs text-white/50 block mb-1">Email</label>
                <Input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="user@example.com" className="bg-black/20 border-white/10 text-white" data-testid="invite-email-input" />
              </div>
              <div>
                <label className="text-xs text-white/50 block mb-1">Role</label>
                <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="px-3 py-2 rounded-lg bg-black/20 border border-white/10 text-white text-sm" data-testid="invite-role-select">
                  <option value="viewer">Viewer</option>
                  <option value="operator">Operator</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <Button onClick={handleInvite} className="bg-emerald-600 hover:bg-emerald-500" data-testid="send-invite-btn">Invite</Button>
              <Button variant="outline" onClick={() => setShowInvite(false)} className="bg-white/5 border-white/10 text-white/70">Cancel</Button>
            </div>
          </GlassCard>
        )}

        {/* Roles Legend */}
        <div className="flex gap-3 flex-wrap">
          {Object.entries(roles).map(([key, role]) => {
            const cfg = ROLE_CONFIG[key] || ROLE_CONFIG.viewer;
            return (
              <div key={key} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-${cfg.color}-500/10 border border-${cfg.color}-500/20`}>
                <cfg.icon className={`w-3.5 h-3.5 text-${cfg.color}-400`} />
                <span className={`text-xs text-${cfg.color}-400 font-medium`}>{role.label}</span>
                <span className="text-[10px] text-white/30">{role.permissions.join(', ')}</span>
              </div>
            );
          })}
        </div>

        {/* Users List */}
        <GlassCard title="Active Users" subtitle={`${users.length} users`} icon={Users}>
          {loading ? (
            <div className="flex justify-center py-8"><RefreshCw className="w-6 h-6 animate-spin text-white/30" /></div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-white/30"><Users className="w-10 h-10 mx-auto mb-3 opacity-40" /><p className="text-sm">No users yet</p></div>
          ) : (
            <div className="space-y-2">
              {users.map(user => {
                const cfg = ROLE_CONFIG[user.role] || ROLE_CONFIG.viewer;
                const RoleIcon = cfg.icon;
                return (
                  <div key={user.email} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/10" data-testid={`user-${user.email}`}>
                    {user.picture ? (
                      <img src={user.picture} alt="" className="w-8 h-8 rounded-full" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><span className="text-xs text-white/50">{user.name?.[0]?.toUpperCase()}</span></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{user.name}</p>
                      <p className="text-xs text-white/40 truncate">{user.email}</p>
                    </div>
                    <Badge className={`bg-${cfg.color}-500/15 text-${cfg.color}-400 border-${cfg.color}-500/25 text-[10px]`}>
                      <RoleIcon className="w-3 h-3 mr-1" />{user.role_label}
                    </Badge>
                    {user.role !== 'owner' && (
                      <div className="flex gap-1">
                        <select value={user.role} onChange={e => handleRoleChange(user.email, e.target.value)} className="px-2 py-1 rounded bg-black/20 border border-white/10 text-white text-[10px]">
                          <option value="viewer">Viewer</option>
                          <option value="operator">Operator</option>
                          <option value="admin">Admin</option>
                        </select>
                        <Button variant="ghost" size="sm" onClick={() => handleRevoke(user.email)} className="h-7 px-2 text-white/30 hover:text-red-400"><Trash2 className="w-3 h-3" /></Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Pending Invites */}
        {invites.length > 0 && (
          <GlassCard title="Pending Invites" icon={Mail}>
            <div className="space-y-2">
              {invites.map(inv => (
                <div key={inv.email} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/10">
                  <Mail className="w-4 h-4 text-amber-400" />
                  <div className="flex-1">
                    <p className="text-sm text-white">{inv.email}</p>
                    <p className="text-[10px] text-white/30">Invited {new Date(inv.invited_at).toLocaleDateString()}</p>
                  </div>
                  <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/25 text-[10px]">{inv.role}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => handleRevoke(inv.email)} className="h-7 text-white/30 hover:text-red-400"><Trash2 className="w-3 h-3" /></Button>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </MissionLayout>
  );
}
