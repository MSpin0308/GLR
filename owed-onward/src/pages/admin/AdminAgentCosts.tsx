import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Gauge, DollarSign, AlertTriangle, CheckCircle } from "lucide-react";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

export default function AdminAgentCosts() {
  const [budget, setBudget] = useState<any>(null);
  const [costs, setCosts] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [budgetRes, costsRes] = await Promise.all([
        fetch(`${BRIDGE_URL}/api/mission/router/budget-status`),
        fetch(`${BRIDGE_URL}/api/glrs/costs`)
      ]);
      setBudget(await budgetRes.json());
      setCosts(await costsRes.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Agent Cost Control</h1>
            <p className="text-muted-foreground">Router budget, model routing, and case costs</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
        </div>

        {budget && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card><CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-1"><DollarSign className="h-4 w-4 text-muted-foreground" /><span className="text-sm text-muted-foreground">Daily</span></div>
                <div className="text-2xl font-bold">${budget.daily_spend?.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">of ${budget.daily_limit} limit ({budget.daily_percent}%)</p>
              </CardContent></Card>
              <Card><CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-1"><DollarSign className="h-4 w-4 text-muted-foreground" /><span className="text-sm text-muted-foreground">Weekly</span></div>
                <div className="text-2xl font-bold">${budget.weekly_spend?.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">of ${budget.weekly_limit} limit ({budget.weekly_percent}%)</p>
              </CardContent></Card>
              <Card><CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-1"><DollarSign className="h-4 w-4 text-muted-foreground" /><span className="text-sm text-muted-foreground">Monthly</span></div>
                <div className="text-2xl font-bold">${budget.monthly_spend?.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">of ${budget.monthly_hard_cap} hard cap ({budget.monthly_percent}%)</p>
              </CardContent></Card>
              <Card><CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-1"><Gauge className="h-4 w-4 text-muted-foreground" /><span className="text-sm text-muted-foreground">Policy</span></div>
                <div className="flex items-center gap-2">
                  {budget.policy_state === "normal" ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertTriangle className="h-5 w-5 text-amber-500" />}
                  <span className="text-lg font-bold capitalize">{budget.policy_state}</span>
                </div>
                <p className="text-xs text-muted-foreground">{budget.budget_source}</p>
              </CardContent></Card>
            </div>

            <Card>
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-3">Threshold Rules</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>70% ($175) — Warn Wednesday</span><Badge variant={budget.monthly_percent >= 70 ? "destructive" : "outline"}>{budget.monthly_percent >= 70 ? "ACTIVE" : "inactive"}</Badge></div>
                  <div className="flex justify-between"><span>85% ($212.50) — Cheapest models only</span><Badge variant={budget.monthly_percent >= 85 ? "destructive" : "outline"}>{budget.monthly_percent >= 85 ? "ACTIVE" : "inactive"}</Badge></div>
                  <div className="flex justify-between"><span>95% ($237.50) — Require approval</span><Badge variant={budget.monthly_percent >= 95 ? "destructive" : "outline"}>{budget.monthly_percent >= 95 ? "ACTIVE" : "inactive"}</Badge></div>
                  <div className="flex justify-between"><span>100% ($250) — Hard block</span><Badge variant={budget.hard_block ? "destructive" : "outline"}>{budget.hard_block ? "BLOCKED" : "inactive"}</Badge></div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {costs && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-3">Recent Case Costs ({costs.entry_count} entries)</h3>
              <p className="text-sm text-muted-foreground mb-3">Total across all cases: ${costs.total_all_cases?.toFixed(2)}</p>
              <div className="space-y-2">
                {(costs.costs || []).slice(0, 10).map((c: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-sm border-b pb-2">
                    <div>
                      <span className="font-medium">{c.case_id}</span>
                      <span className="text-muted-foreground ml-2">{c.description}</span>
                    </div>
                    <Badge variant="outline">${c.amount?.toFixed(2)}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
