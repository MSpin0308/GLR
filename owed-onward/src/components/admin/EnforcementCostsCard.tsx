import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign } from "lucide-react";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface EnforcementCostsCardProps {
  caseId: string;
}

export function EnforcementCostsCard({ caseId }: EnforcementCostsCardProps) {
  const [costs, setCosts] = useState<any[]>([]);
  const [totals, setTotals] = useState({ total: 0, amount: 0, recoverable: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCosts = async () => {
      try {
        const res = await fetch(`${BRIDGE_URL}/api/glrs/docs/costs/${caseId}`);
        if (res.ok) {
          const data = await res.json();
          setCosts(data.costs || []);
          setTotals({ total: data.total, amount: data.total_amount, recoverable: data.recoverable_amount });
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchCosts();
  }, [caseId]);

  if (loading || costs.length === 0) return null;

  return (
    <Card data-testid="enforcement-costs-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-green-600" />
          Enforcement Workflow Costs
        </CardTitle>
        <CardDescription className="text-xs">
          Costs from AI document generation, agent research, and enforcement actions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-2 rounded-lg bg-muted text-center">
            <div className="text-lg font-bold">${totals.amount.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground">Total</div>
          </div>
          <div className="p-2 rounded-lg bg-green-50 text-center">
            <div className="text-lg font-bold text-green-700">${totals.recoverable.toFixed(2)}</div>
            <div className="text-xs text-green-600">Recoverable</div>
          </div>
          <div className="p-2 rounded-lg bg-muted text-center">
            <div className="text-lg font-bold">{totals.total}</div>
            <div className="text-xs text-muted-foreground">Items</div>
          </div>
        </div>
        <div className="space-y-1.5">
          {costs.map((cost, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 border rounded text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="outline" className="text-[10px] shrink-0">{cost.cost_type}</Badge>
                <span className="truncate text-xs">{cost.description}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-medium">${cost.amount?.toFixed(2)}</span>
                {cost.recoverable && <Badge className="bg-green-100 text-green-700 text-[9px]">Recoverable</Badge>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
