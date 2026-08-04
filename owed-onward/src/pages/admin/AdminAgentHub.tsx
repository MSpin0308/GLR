import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bot, Cpu, DollarSign, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

const categoryColors: Record<string, string> = {
  leadership: "bg-purple-100 text-purple-700",
  intelligence: "bg-blue-100 text-blue-700",
  operations: "bg-green-100 text-green-700",
  system: "bg-gray-100 text-gray-700",
  finance: "bg-emerald-100 text-emerald-700",
  legal: "bg-red-100 text-red-700",
  analytics: "bg-indigo-100 text-indigo-700",
  marketing: "bg-amber-100 text-amber-700",
  knowledge: "bg-cyan-100 text-cyan-700",
};

export default function AdminAgentHub() {
  const [agents, setAgents] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [agentRes, modelRes] = await Promise.all([
        fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/agents`),
        fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/models`),
      ]);
      if (agentRes.ok) setAgents((await agentRes.json()).agents || []);
      if (modelRes.ok) setModels((await modelRes.json()).models || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const updateModel = async (agentId: string, modelId: string) => {
    setUpdating(agentId);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/agents/${agentId}/model?model_id=${modelId}`, { method: "PATCH" });
      if (res.ok) {
        toast.success("Model updated");
        fetchData();
      }
    } catch (e) { toast.error("Failed to update model"); }
    finally { setUpdating(null); }
  };

  const categories = [...new Set(agents.map(a => a.category))];

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Bot className="h-6 w-6" /> Agent Hub</h1>
            <p className="text-muted-foreground text-sm">{agents.length} agents configured — OpenClaw v2026.3.7</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="h-4 w-4 mr-1" /> Refresh</Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold">{agents.length}</div>
            <div className="text-xs text-muted-foreground">Total Agents</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{agents.filter(a => a.tier === "premium").length}</div>
            <div className="text-xs text-muted-foreground">Premium (Claude)</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{agents.filter(a => a.tier === "standard").length}</div>
            <div className="text-xs text-muted-foreground">Standard</div>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <div className="text-2xl font-bold text-green-600">{agents.filter(a => a.tier === "economy").length}</div>
            <div className="text-xs text-muted-foreground">Economy</div>
          </CardContent></Card>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          categories.map(cat => (
            <div key={cat}>
              <h2 className="text-lg font-semibold capitalize mb-3 flex items-center gap-2">
                <Badge className={categoryColors[cat] || "bg-gray-100"}>{cat}</Badge>
                <span className="text-muted-foreground text-sm">({agents.filter(a => a.category === cat).length} agents)</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                {agents.filter(a => a.category === cat).map(agent => (
                  <Card key={agent.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="font-semibold text-sm">{agent.display_name}</div>
                          <div className="text-xs text-muted-foreground">{agent.role}</div>
                        </div>
                        <Badge variant="outline" className="text-[9px]">{agent.tier}</Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <Cpu className="h-3 w-3 text-muted-foreground shrink-0" />
                        <Select value={agent.model} onValueChange={(v) => updateModel(agent.id, v)} disabled={updating === agent.id}>
                          <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {models.map(m => (
                              <SelectItem key={m.id} value={m.id} className="text-xs">
                                {m.name} (${m.cost_input}/{m.cost_output})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}
