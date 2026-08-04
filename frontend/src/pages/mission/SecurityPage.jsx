import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MissionLayout } from '@/components/layout/MissionLayout';
import { GlassCard } from '@/components/mission/GlassCard';
import { StatusCard } from '@/components/mission/StatusCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Shield,
  Key,
  Lock,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  FileText,
  Server,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function SecurityPage() {
  const [secData, setSecData] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statusRes, auditRes] = await Promise.all([
        axios.get(`${API_URL}/api/mission/security/status`, { withCredentials: true }),
        axios.get(`${API_URL}/api/mission/security/audit?limit=30`, { withCredentials: true })
      ]);
      setSecData(statusRes.data);
      setAuditLog(auditRes.data.entries || []);
    } catch (error) {
      console.error('Failed to fetch security data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const checks = secData?.checks || [];
  const summary = secData?.summary || {};
  const maskedKeys = secData?.masked_keys || {};
  const gatewayAuth = secData?.gateway_auth || {};

  if (loading) {
    return (
      <MissionLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
        </div>
      </MissionLayout>
    );
  }

  return (
    <MissionLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight" data-testid="security-title">Security</h1>
            <p className="text-white/50 mt-1 text-sm">Authentication, keys & access control</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            data-testid="refresh-security-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatusCard
            title="Security Posture"
            value={secData?.overall === 'secure' ? 'Secure' : 'Review'}
            subtitle={`${summary.passed}/${summary.total} checks passed`}
            icon={Shield}
            status={secData?.overall === 'secure' ? 'success' : 'warning'}
          />
          <StatusCard
            title="Authentication"
            value="Enabled"
            subtitle="Google OAuth 2.0"
            icon={UserCheck}
            status="success"
          />
          <StatusCard
            title="API Providers"
            value={secData?.api_providers?.length || 0}
            subtitle="Keys configured"
            icon={Key}
            status="default"
          />
          <StatusCard
            title="Gateway Auth"
            value={gatewayAuth.has_token ? 'Secured' : 'Open'}
            subtitle={`Mode: ${gatewayAuth.mode || 'unknown'}`}
            icon={Server}
            status={gatewayAuth.has_token ? 'success' : 'warning'}
          />
        </div>

        {/* Security Checks */}
        <GlassCard title="Security Checks" subtitle="Automated verification" icon={Shield}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {checks.map((check) => (
              <div
                key={check.id}
                className={`p-3 rounded-xl border flex items-start gap-3 ${
                  check.status === 'pass'
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : check.status === 'warning'
                      ? 'bg-amber-500/5 border-amber-500/20'
                      : 'bg-red-500/5 border-red-500/20'
                }`}
                data-testid={`security-check-${check.id}`}
              >
                {check.status === 'pass' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : check.status === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-white text-sm">{check.label}</h4>
                  <p className="text-xs text-white/40 mt-0.5">{check.description}</p>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* API Keys */}
        {Object.keys(maskedKeys).length > 0 && (
          <GlassCard title="API Key Status" subtitle="Configured provider keys" icon={Key}>
            <div className="space-y-2">
              {Object.entries(maskedKeys).map(([provider, masked]) => (
                <div key={provider} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.03] border border-white/10" data-testid={`api-key-${provider}`}>
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-sm text-white">{provider}</span>
                  </div>
                  <span className="text-xs text-white/40 font-mono">{masked}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        )}

        {/* Audit Log */}
        <GlassCard
          title="Audit Log"
          subtitle="Security events"
          icon={FileText}
          actions={
            <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px]">
              {auditLog.length} events
            </Badge>
          }
        >
          {auditLog.length === 0 ? (
            <div className="text-center py-8 text-white/30">
              <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No audit events recorded</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {auditLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-3 p-3 rounded-lg border ${
                    entry.severity === 'high'
                      ? 'bg-red-500/5 border-red-500/15'
                      : 'bg-white/[0.02] border-white/10'
                  }`}
                  data-testid={`audit-entry-${idx}`}
                >
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    entry.severity === 'high' ? 'bg-red-400' : 'bg-emerald-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium text-white">{entry.action}</span>
                      <Badge className={`text-[10px] ${
                        entry.severity === 'high' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-white/10 text-white/50 border-white/10'
                      }`}>{entry.severity}</Badge>
                    </div>
                    <p className="text-xs text-white/40 truncate">{entry.details}</p>
                    <p className="text-[10px] text-white/25 mt-0.5">
                      {new Date(entry.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Security Tips */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/15">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-400 text-sm">API Key Security</h4>
                <p className="text-xs text-blue-200/50 mt-1">
                  Keys stored locally in clawdbot.json and masked in UI. Never share your config file.
                </p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">
            <div className="flex items-start gap-3">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-medium text-emerald-400 text-sm">Session Security</h4>
                <p className="text-xs text-emerald-200/50 mt-1">
                  Sessions secured with HTTP-only cookies. Log out when not in use.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MissionLayout>
  );
}
