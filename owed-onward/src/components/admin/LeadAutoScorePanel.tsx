import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Zap, CheckCircle, AlertTriangle, XCircle, Loader2, Bot, Phone } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface LeadAutoScorePanelProps {
  lead: Record<string, any>;
  onProcessed?: (result: any) => void;
}

export function LeadAutoScorePanel({ lead, onProcessed }: LeadAutoScorePanelProps) {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runAutoScore = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/leads/auto-process?lead_id=${lead.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: lead.state,
          county: lead.county,
          judgment_amount: lead.judgment_amount,
          court_case_number: lead.court_case_number,
          debtor_name: lead.debtor_name,
          full_name: lead.full_name,
          email: lead.email,
          phone: lead.phone,
          knows_debtor_address: lead.knows_debtor_address,
          knows_debtor_employer: lead.knows_debtor_employer,
          debtor_bankruptcy_status: lead.debtor_bankruptcy_status,
        })
      });
      const data = await res.json();
      setResult(data);
      onProcessed?.(data);
      toast.success(`Lead scored: ${data.score}/100`);
    } catch (e) {
      toast.error("Auto-scoring failed");
    } finally { setLoading(false); }
  };

  const getRecBadge = (rec: string) => {
    switch (rec) {
      case "auto_qualify": return <Badge className="bg-green-600 text-white">Auto-Qualify</Badge>;
      case "review": return <Badge className="bg-amber-600 text-white">Needs Review</Badge>;
      case "reject": return <Badge variant="destructive">Reject</Badge>;
      default: return <Badge variant="outline">{rec}</Badge>;
    }
  };

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="pt-4 pb-3">
        {!result ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">AI Lead Analysis</span>
            </div>
            <Button size="sm" onClick={runAutoScore} disabled={loading}>
              {loading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Zap className="h-3 w-3 mr-1" />}
              {loading ? "Analyzing..." : "Run Auto-Score"}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">AI Score: {result.score}/100</span>
                {getRecBadge(result.recommendation)}
              </div>
              <Button size="sm" variant="ghost" onClick={runAutoScore} disabled={loading}>
                {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
              </Button>
            </div>

            {/* Flags */}
            {result.flags?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {result.flags.map((f: string) => (
                  <Badge key={f} variant="outline" className={`text-[10px] ${
                    f.includes("bankruptcy") ? "border-red-300 text-red-700" :
                    f.includes("high_value") ? "border-amber-300 text-amber-700" :
                    f.includes("invalid") ? "border-red-300 text-red-700" :
                    "border-blue-300 text-blue-700"
                  }`}>
                    {f === "high_value_recommend_call" && <Phone className="h-2.5 w-2.5 mr-0.5" />}
                    {f.replace(/_/g, " ")}
                  </Badge>
                ))}
              </div>
            )}

            {/* Steps */}
            <div className="text-xs text-muted-foreground space-y-0.5">
              {result.steps?.map((s: any, i: number) => (
                <div key={i} className="flex items-center gap-1">
                  {s.result === "auto_qualify" || s.result === "found" ? <CheckCircle className="h-3 w-3 text-green-500" /> :
                   s.result === "reject" || s.result === "error" ? <XCircle className="h-3 w-3 text-red-500" /> :
                   <AlertTriangle className="h-3 w-3 text-amber-500" />}
                  <span>{s.step}: {s.result || s.action}</span>
                </div>
              ))}
            </div>

            {/* Court verification link */}
            {result.court_verification?.lookup_url && (
              <a href={result.court_verification.lookup_url} target="_blank" rel="noopener noreferrer"
                className="text-xs text-primary hover:underline">
                Verify in court system →
              </a>
            )}

            {/* Recommended action */}
            <div className={`text-xs p-2 rounded ${
              result.action === "auto_qualify_and_invite" ? "bg-green-50 text-green-800 border border-green-200" :
              result.action === "flag_for_call" ? "bg-amber-50 text-amber-800 border border-amber-200" :
              result.action === "auto_reject" ? "bg-red-50 text-red-800 border border-red-200" :
              "bg-muted"
            }`}>
              <strong>Recommended:</strong> {
                result.action === "auto_qualify_and_invite" ? "Auto-qualify and send invitation email" :
                result.action === "flag_for_call" ? "High value — schedule personal call, then invite" :
                result.action === "flag_for_review" ? "Manual review needed before deciding" :
                result.action === "auto_reject" ? "Auto-reject — outside criteria" :
                result.action
              }
            </div>

            {/* Email preview */}
            {result.email_content && (
              <details className="text-xs">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Preview email: {result.email_content.subject}</summary>
                <pre className="mt-1 p-2 bg-muted rounded text-[10px] whitespace-pre-wrap max-h-32 overflow-y-auto">{result.email_content.body}</pre>
              </details>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
