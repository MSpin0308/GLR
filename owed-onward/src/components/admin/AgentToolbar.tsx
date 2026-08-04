import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bot, Search, FileText, Gavel, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface AgentToolbarProps {
  caseId: string;
  debtorName?: string;
  judgmentState?: string;
  judgmentCounty?: string;
  judgmentAmount?: number;
  knownAssets?: Record<string, string>;
  courtCaseNumber?: string;
}

export function AgentToolbar({
  caseId, debtorName, judgmentState, judgmentCounty,
  judgmentAmount, knownAssets, courtCaseNumber
}: AgentToolbarProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, any>>({});

  const runAgent = async (action: string, endpoint: string, body: any) => {
    setLoading(action);
    try {
      const resp = await fetch(`${BRIDGE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await resp.json();
      setResults(prev => ({ ...prev, [action]: data }));
      toast.success(`${action} complete`);
    } catch (e) {
      toast.error(`${action} failed`);
    } finally { setLoading(null); }
  };

  const tools = [
    {
      id: "research",
      label: "Run OSINT",
      icon: Search,
      description: "Public records search",
      action: () => runAgent("research", "/api/glrs/research/auto-search", {
        case_id: caseId, debtor_name: debtorName || "",
        judgment_state: judgmentState || "", judgment_county: judgmentCounty || "",
        known_info: knownAssets || {}
      })
    },
    {
      id: "enforcement",
      label: "Analyze Enforcement",
      icon: Gavel,
      description: "Strategy analysis",
      action: () => runAgent("enforcement", "/api/glrs/enforcement/analyze", {
        case_id: caseId, debtor_name: debtorName || "", debtor_type: "individual",
        judgment_state: judgmentState || "", judgment_county: judgmentCounty || "",
        judgment_amount: judgmentAmount || 0, known_assets: knownAssets || {}
      })
    },
    {
      id: "forms",
      label: "Find Court Forms",
      icon: FileText,
      description: "Jurisdiction forms",
      action: () => runAgent("forms", "/api/glrs/court/forms-lookup", {
        case_id: caseId, state: judgmentState || "", county: judgmentCounty || "",
        action_type: "wage_garnishment"
      })
    },
    {
      id: "verify",
      label: "Verify Case",
      icon: CheckCircle,
      description: "Court record check",
      disabled: !courtCaseNumber,
      action: () => runAgent("verify", "/api/tools/court/lookup", {
        state: judgmentState || "", county: judgmentCounty || "",
        case_number: courtCaseNumber || "", requesting_agent: "research"
      })
    }
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" />
          AI Agent Tools
          <Badge variant="outline" className="text-[10px] ml-auto">Case {caseId}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-3">
          {tools.map(tool => (
            <Button
              key={tool.id}
              size="sm"
              variant={results[tool.id] ? "secondary" : "outline"}
              disabled={loading !== null || tool.disabled}
              onClick={tool.action}
              className="text-xs"
            >
              {loading === tool.id ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : (
                <tool.icon className="h-3 w-3 mr-1" />
              )}
              {tool.label}
            </Button>
          ))}
        </div>

        {/* Show results inline */}
        {Object.entries(results).map(([action, data]) => (
          <div key={action} className="mt-2 p-3 rounded-lg bg-muted/50 text-sm">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              <span className="font-medium capitalize">{action}</span>
              {data.cost_logged && <Badge variant="outline" className="text-[10px]">${data.cost_logged.amount}</Badge>}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-3">
              {data.results?.substring(0, 200) || data.analysis?.substring(0, 200) || data.message || "Complete"}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
