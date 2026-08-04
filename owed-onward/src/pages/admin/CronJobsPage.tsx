import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Clock, Play, Loader2, RefreshCw, CheckCircle, XCircle, Pause } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

const scheduleLabels: Record<string, string> = {
  every_4_hours: "Every 4 hours",
  daily_8am: "Daily at 8:00 AM",
  daily_10am: "Daily at 10:00 AM",
  weekly_monday: "Weekly on Monday",
  weekly_wednesday: "Weekly on Wednesday",
  weekly_sunday: "Weekly on Sunday",
  on_new_case: "On new case activation",
  manual: "Manual only",
};

export default function CronJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/cron-jobs`);
      if (res.ok) setJobs((await res.json()).jobs || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, []);

  const toggleJob = async (jobId: string, enabled: boolean) => {
    setToggling(jobId);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/cron-jobs/${jobId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      if (res.ok) { toast.success(enabled ? "Job enabled" : "Job disabled"); fetchJobs(); }
    } catch (e) { toast.error("Failed"); }
    finally { setToggling(null); }
  };

  const runJob = async (jobId: string) => {
    setRunning(jobId);
    toast.info("Running job...");
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/cron-jobs/${jobId}/run`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Job completed: ${data.result?.message || "done"}`);
        fetchJobs();
      }
    } catch (e) { toast.error("Job failed"); }
    finally { setRunning(null); }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Clock className="h-6 w-6" /> Cron Jobs</h1>
            <p className="text-muted-foreground text-sm">Scheduled agent tasks — enable to run automatically</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchJobs}><RefreshCw className="h-4 w-4 mr-1" /> Refresh</Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{jobs.length}</div>
            <div className="text-xs text-muted-foreground">Total Jobs</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-green-600">{jobs.filter(j => j.enabled).length}</div>
            <div className="text-xs text-muted-foreground">Active</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-gray-400">{jobs.filter(j => !j.enabled).length}</div>
            <div className="text-xs text-muted-foreground">Disabled</div>
          </CardContent></Card>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <div className="space-y-3">
            {jobs.map(job => (
              <Card key={job.id} className={job.enabled ? "border-green-200" : ""}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm">{job.name}</span>
                        <Badge variant="outline" className="text-[10px]">{job.agent}</Badge>
                        <Badge className={`text-[10px] ${job.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {scheduleLabels[job.schedule] || job.schedule}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{job.description}</p>
                      {job.last_run && (
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                          {job.last_result === "success" ? <CheckCircle className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-red-500" />}
                          Last run: {new Date(job.last_run).toLocaleString()}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Button size="sm" variant="outline" className="text-xs h-7" disabled={running === job.id}
                        onClick={() => runJob(job.id)}>
                        {running === job.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 mr-1" />}
                        Run Now
                      </Button>
                      <Switch checked={job.enabled} disabled={toggling === job.id}
                        onCheckedChange={(checked) => toggleJob(job.id, checked)} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
