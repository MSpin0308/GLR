import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, XCircle, AlertTriangle, Search, ExternalLink, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface Lead {
  id: string;
  state: string;
  county?: string;
  court_case_number?: string;
  debtor_name?: string;
  judgment_amount?: string;
  [key: string]: any;
}

interface VerificationResult {
  court_lookup?: {
    status: string;
    court_system?: string;
    lookup_url?: string;
    judgment_data?: {
      case_number?: string;
      caption?: string;
      case_status?: string;
      county?: string;
      filing_date?: string;
    };
    message?: string;
  };
  verification_checks?: Array<{
    check: string;
    status: string;
    court_system?: string;
    lookup_url?: string;
  }>;
}

export function VerificationPanel({ lead }: { lead: Lead }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const runVerification = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${BRIDGE_URL}/api/glrs/verify/pre-assignment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_id: lead.id,
          state: lead.state,
          county: lead.county || "",
          court_case_number: lead.court_case_number || "",
          debtor_name: lead.debtor_name || "",
          judgment_amount: parseFloat(lead.judgment_amount || "0") || 0
        })
      });
      const data = await resp.json();
      setResult(data);
      toast.success("Verification complete");
    } catch (e) {
      toast.error("Verification failed");
    } finally { setLoading(false); }
  };

  const cl = result?.court_lookup;
  const jd = cl?.judgment_data;

  return (
    <Card className="border-blue-200 bg-blue-50/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600" />
          Pre-Assignment Verification
          <Badge variant="outline" className="text-[10px] ml-auto">Public Records Only</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!result ? (
          <div className="flex items-center gap-3">
            <Button size="sm" onClick={runVerification} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Search className="h-4 w-4 mr-2" />}
              {loading ? "Checking..." : "Run Verification"}
            </Button>
            <span className="text-xs text-muted-foreground">
              {lead.court_case_number ? "Will check court records + public data" : "No case number — limited verification"}
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Court Record Check */}
            {cl && (
              <div className="flex items-start gap-2 p-2 rounded bg-white border">
                {cl.status === "found" ? (
                  <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                ) : cl.status === "not_found" ? (
                  <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Court Record</span>
                    <Badge variant={cl.status === "found" ? "default" : cl.status === "not_found" ? "destructive" : "secondary"} className="text-[10px]">
                      {cl.status === "found" ? "VERIFIED" : cl.status === "not_found" ? "NOT FOUND" : "MANUAL CHECK"}
                    </Badge>
                  </div>
                  {cl.court_system && <p className="text-xs text-muted-foreground">{cl.court_system}</p>}
                  {jd && (
                    <div className="mt-1 text-xs space-y-0.5">
                      {jd.caption && <p><strong>Caption:</strong> {jd.caption}</p>}
                      {jd.case_status && <p><strong>Status:</strong> {jd.case_status}</p>}
                      {jd.filing_date && <p><strong>Filed:</strong> {jd.filing_date}</p>}
                    </div>
                  )}
                  {cl.lookup_url && (
                    <a href={cl.lookup_url} target="_blank" rel="noopener noreferrer"
                       className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mt-1">
                      View in court system <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Re-run */}
            <Button size="sm" variant="outline" onClick={runVerification} disabled={loading} className="text-xs">
              {loading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Search className="h-3 w-3 mr-1" />}
              Re-verify
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
