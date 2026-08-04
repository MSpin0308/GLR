import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Activity, Server, CheckCircle, XCircle, Shield } from "lucide-react";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

export default function AdminSystemHealth() {
  const [health, setHealth] = useState<any>(null);
  const [security, setSecurity] = useState<any>(null);
  const [watchdog, setWatchdog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [hRes, sRes, wRes] = await Promise.all([
        fetch(`${BRIDGE_URL}/api/mission/monitoring/health`),
        fetch(`${BRIDGE_URL}/api/mission/security/status`),
        fetch(`${BRIDGE_URL}/api/mission/watchdog/workspace`)
      ]);
      setHealth(await hRes.json());
      setSecurity(await sRes.json());
      setWatchdog(await wRes.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">System Health</h1>
            <p className="text-muted-foreground">Services, security, and workspace monitoring</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
        </div>

        {health && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card><CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-1"><Activity className="h-4 w-4" /><span className="text-sm text-muted-foreground">Status</span></div>
              <Badge variant={health.status === "healthy" ? "default" : "destructive"} className="text-lg">{health.status}</Badge>
            </CardContent></Card>
            <Card><CardContent className="pt-6">
              <span className="text-sm text-muted-foreground">CPU</span>
              <div className="text-2xl font-bold">{health.metrics?.cpu_percent}%</div>
            </CardContent></Card>
            <Card><CardContent className="pt-6">
              <span className="text-sm text-muted-foreground">Memory</span>
              <div className="text-2xl font-bold">{health.metrics?.memory_percent}%</div>
              <p className="text-xs text-muted-foreground">{Math.round(health.metrics?.memory_used_mb || 0)}MB / {Math.round(health.metrics?.memory_total_mb || 0)}MB</p>
            </CardContent></Card>
            <Card><CardContent className="pt-6">
              <span className="text-sm text-muted-foreground">Disk</span>
              <div className="text-2xl font-bold">{health.metrics?.disk_percent}%</div>
            </CardContent></Card>
          </div>
        )}

        {health?.services?.list && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3">Services ({health.services.running}/{health.services.total} running)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {health.services.list.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded border">
                    <div className="flex items-center gap-2">
                      {s.status === "running" ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-500" />}
                      <span className="text-sm font-medium">{s.name}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{s.pid ? `PID ${s.pid}` : ""} {s.uptime || ""}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {security && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3"><Shield className="h-4 w-4 inline mr-2" />Security ({security.summary?.passed}/{security.summary?.total} checks passed)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {(security.checks || []).map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between p-2 rounded border">
                    <span className="text-sm">{c.label}</span>
                    <Badge variant={c.status === "pass" ? "default" : c.status === "warning" ? "secondary" : "destructive"}>{c.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {watchdog && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3">Wednesday Workspace</h3>
              <div className="flex gap-4 text-sm">
                <span>Files: {watchdog.files} / {watchdog.max_files}</span>
                <span>Chars: {watchdog.total_chars?.toLocaleString()} / {watchdog.max_chars?.toLocaleString()}</span>
                <Badge variant={watchdog.healthy ? "default" : "destructive"}>{watchdog.healthy ? "Healthy" : "Over limit"}</Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
