import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Key, Cpu, RefreshCw, Loader2, CheckCircle, XCircle, ExternalLink } from "lucide-react";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

export default function AgentAPIsPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/agent-mgmt/agent-apis`);
      if (res.ok) setProviders((await res.json()).providers || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Cpu className="h-6 w-6" /> Agent APIs</h1>
            <p className="text-muted-foreground text-sm">AI model providers and agent-specific API connections</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="h-4 w-4 mr-1" /> Refresh</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : (
          <div className="space-y-4">
            {providers.map(provider => (
              <Card key={provider.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        {provider.has_key ? <CheckCircle className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-400" />}
                        {provider.name}
                      </CardTitle>
                      <CardDescription className="text-xs">{provider.base_url}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={provider.has_key ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                        {provider.has_key ? "Connected" : "No Key"}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">{provider.models_count} models</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {provider.has_key && (
                    <div className="text-xs text-muted-foreground mb-3">API Key: {provider.key_preview}</div>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {provider.models.map((model: any) => (
                      <div key={model.id} className="p-2 border rounded text-xs">
                        <div className="font-medium truncate" title={model.id}>{model.name}</div>
                        <div className="text-muted-foreground">In: ${model.cost_input} / Out: ${model.cost_output}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}

            {providers.length === 0 && (
              <Card><CardContent className="py-8 text-center text-muted-foreground">No AI providers configured</CardContent></Card>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
