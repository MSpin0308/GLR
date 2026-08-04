import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Target, TrendingUp, AlertTriangle, CheckCircle, Play, Bell,
  Clock, Gavel, DollarSign, RefreshCw, Loader2, Eye, Shield
} from "lucide-react";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

export default function EnforcementDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [cases, setCases] = useState<any[]>([]);
  const [actions, setActions] = useState<any[]>([]);
  const [deadlines, setDeadlines] = useState<any>({ alerts: [], total: 0, urgent: 0, warning: 0 });
  const [researchStats, setResearchStats] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Active cases from Supabase
      const { data: casesData } = await supabase
        .from("cases").select("id, case_number, debtor_name, judgment_state, status, original_judgment_amount, updated_at")
        .in("status", ["active", "enforcement"]).order("updated_at", { ascending: false });
      setCases(casesData || []);

      // Enforcement actions from Supabase
      const { data: actionsData } = await supabase
        .from("enforcement_actions").select("*, case:cases(case_number, debtor_name)")
        .order("created_at", { ascending: false }).limit(50);
      setActions(actionsData || []);

      // Deadline alerts from backend
      try {
        const deadRes = await fetch(`${BRIDGE_URL}/api/glrs/strategy/dashboard/deadlines`);
        if (deadRes.ok) setDeadlines(await deadRes.json());
      } catch (e) { console.error("Deadlines fetch failed"); }

      // Research queue stats from backend
      try {
        const rqRes = await fetch(`${BRIDGE_URL}/api/glrs/case-status/research-queue/stats`);
        if (rqRes.ok) setResearchStats(await rqRes.json());
      } catch (e) { console.error("Research stats fetch failed"); }
    } catch (e) {
      toast.error("Failed to load enforcement data");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const activeActions = actions.filter(a => ["filed", "served", "active", "pending"].includes(a.status));
  const completedActions = actions.filter(a => a.status === "completed");
  const totalRecovered = completedActions.reduce((s, a) => s + (a.levy_amount || 0), 0);

  if (loading) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Enforcement Dashboard</h1>
            <p className="text-muted-foreground text-sm">Portfolio-wide enforcement overview across all active cases</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="h-4 w-4 mr-1" /> Refresh</Button>
        </div>

        {/* Alert Bar */}
        {deadlines.total > 0 && (
          <Card className={`border-2 ${deadlines.urgent > 0 ? 'border-red-400 bg-red-50' : 'border-amber-400 bg-amber-50'}`}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Bell className={`h-5 w-5 ${deadlines.urgent > 0 ? 'text-red-600' : 'text-amber-600'}`} />
                <span className="font-semibold text-sm">{deadlines.total} deadline alert{deadlines.total !== 1 ? 's' : ''} across all cases</span>
              </div>
              <div className="space-y-1">
                {deadlines.alerts.slice(0, 5).map((alert: any, i: number) => (
                  <div key={i} className={`flex items-center justify-between p-2 rounded text-xs ${
                    alert.severity === 'urgent' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    <div className="flex items-center gap-2">
                      {alert.severity === 'urgent' ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      <span>{alert.message}</span>
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => navigate(`/admin/cases/${alert.case_id}`)}>
                      View Case
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card><CardContent className="pt-4 text-center">
            <Target className="h-5 w-5 mx-auto text-primary mb-1" />
            <div className="text-2xl font-bold">{cases.length}</div>
            <div className="text-xs text-muted-foreground">Active Cases</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <Play className="h-5 w-5 mx-auto text-blue-600 mb-1" />
            <div className="text-2xl font-bold text-blue-600">{activeActions.length}</div>
            <div className="text-xs text-muted-foreground">Active Actions</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <CheckCircle className="h-5 w-5 mx-auto text-green-600 mb-1" />
            <div className="text-2xl font-bold text-green-600">{completedActions.length}</div>
            <div className="text-xs text-muted-foreground">Completed</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <DollarSign className="h-5 w-5 mx-auto text-emerald-600 mb-1" />
            <div className="text-2xl font-bold text-emerald-600">${totalRecovered.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">Total Recovered</div>
          </CardContent></Card>
          <Card className={deadlines.urgent > 0 ? "border-red-300" : ""}>
            <CardContent className="pt-4 text-center">
              <Bell className={`h-5 w-5 mx-auto mb-1 ${deadlines.urgent > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
              <div className={`text-2xl font-bold ${deadlines.urgent > 0 ? 'text-red-600' : ''}`}>{deadlines.urgent}</div>
              <div className="text-xs text-muted-foreground">Urgent Alerts</div>
            </CardContent>
          </Card>
        </div>

        {/* Research Queue Coverage */}
        {researchStats && (
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">State Mapping Coverage</span>
                </div>
                <span className="text-sm font-bold">{researchStats.coverage_percent}%</span>
              </div>
              <Progress value={researchStats.coverage_percent} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{researchStats.approved} approved</span>
                <span>{researchStats.draft} drafts pending</span>
                <span>{researchStats.high_priority_remaining} high priority remaining</span>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="cases">
          <TabsList>
            <TabsTrigger value="cases">Active Cases ({cases.length})</TabsTrigger>
            <TabsTrigger value="actions">Active Actions ({activeActions.length})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({completedActions.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="cases" className="space-y-2 mt-4">
            {cases.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => navigate(`/admin/cases/${c.id}`)}>
                <div>
                  <span className="font-medium text-sm">{c.debtor_name}</span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{c.case_number}</span>
                    <Badge variant="outline" className="text-[10px]">{c.judgment_state}</Badge>
                    <span>${(c.original_judgment_amount || 0).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-700 text-[10px]">{c.status}</Badge>
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            ))}
            {cases.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No active cases</div>
            )}
          </TabsContent>

          <TabsContent value="actions" className="space-y-2 mt-4">
            {activeActions.map(a => (
              <div key={a.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 cursor-pointer transition-colors"
                onClick={() => navigate(`/admin/cases/${a.case_id}`)}>
                <div className="flex items-center gap-3">
                  <Gavel className="h-4 w-4 text-primary" />
                  <div>
                    <span className="font-medium text-sm capitalize">{a.action_type?.replace(/_/g, " ")}</span>
                    <div className="text-xs text-muted-foreground">
                      {a.case?.debtor_name} — {a.case?.case_number}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={`text-[10px] ${
                    a.status === 'active' ? 'bg-green-100 text-green-700' :
                    a.status === 'filed' ? 'bg-blue-100 text-blue-700' :
                    a.status === 'served' ? 'bg-indigo-100 text-indigo-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>{a.status}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {activeActions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No active enforcement actions</div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-2 mt-4">
            {completedActions.map(a => (
              <div key={a.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <div>
                    <span className="font-medium text-sm capitalize">{a.action_type?.replace(/_/g, " ")}</span>
                    <div className="text-xs text-muted-foreground">{a.case?.debtor_name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {a.levy_amount && <span className="text-green-600 font-medium text-sm">${Number(a.levy_amount).toLocaleString()}</span>}
                  <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {completedActions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No completed actions yet</div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
