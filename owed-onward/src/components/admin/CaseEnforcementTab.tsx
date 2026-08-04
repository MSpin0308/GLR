import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { EnforcementWorkflowPanel } from "@/components/admin/EnforcementWorkflowPanel";
import {
  Gavel, Clock, CheckCircle, AlertTriangle, FileText, Truck,
  Mail, Building, Download, Eye, TrendingUp, DollarSign, Loader2,
  ChevronDown, Bell, Play, Shield, Zap, Calendar, MapPin, User
} from "lucide-react";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface CaseEnforcementTabProps {
  caseId: string;
  judgmentState: string;
  caseStatus: string;
  enforcementAmounts?: any;
  countyInfo?: any;
  caseData?: {
    employer_name?: string | null;
    known_bank_name?: string | null;
    debtor_business_name?: string | null;
    vehicle_make?: string | null;
    vehicle_vin?: string | null;
    judgment_date?: string | null;
    case_number?: string | null;
    court_case_number?: string | null;
    court_name?: string | null;
    debtor_name?: string | null;
    debtor_first_name?: string | null;
    debtor_last_name?: string | null;
    debtor_address_line1?: string | null;
    employer_address?: string | null;
    judgment_county?: string | null;
  };
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  filed: "bg-blue-100 text-blue-800",
  served: "bg-indigo-100 text-indigo-800",
  active: "bg-green-100 text-green-800",
  completed: "bg-emerald-100 text-emerald-800",
  failed: "bg-red-100 text-red-800",
  sent: "bg-green-100 text-green-800",
  scheduled: "bg-blue-100 text-blue-800",
};

export function CaseEnforcementTab({ caseId, judgmentState, caseStatus, caseData, enforcementAmounts, countyInfo }: CaseEnforcementTabProps) {
  const [complianceResult, setComplianceResult] = useState<any>(null);
  const [complianceLoading, setComplianceLoading] = useState(false);
  const [approvalToken, setApprovalToken] = useState<string | null>(null);
  const [approvedMethod, setApprovedMethod] = useState<string | null>(null);
  const [strategyRecs, setStrategyRecs] = useState<any>(null);
  const [selectedEnforcementPath, setSelectedEnforcementPath] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Fetch strategy recommendations
  const fetchStrategyRecommendations = async () => {
    try {
      const known: Record<string, any> = {};
      if (caseData?.employer_name) known.employer_name = caseData.employer_name;
      if (caseData?.known_bank_name) known.bank_name = caseData.known_bank_name;
      if (caseData?.debtor_business_name) known.business_legal_name = caseData.debtor_business_name;
      if (caseData?.vehicle_make) known.vehicles = caseData.vehicle_make;
      if (caseData?.debtor_address_line1) known.current_address = caseData.debtor_address_line1;

      const res = await fetch(`${BRIDGE_URL}/api/glrs/strategy/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: caseId, known_fields: known, current_actions: [], completed_actions: [],
          state: judgmentState, debtor_type: caseData?.debtor_business_name ? "business" : "individual",
        }),
      });
      if (res.ok) setStrategyRecs(await res.json());
    } catch (e) { console.error("Strategy fetch failed:", e); }
  };

  // Run enforcement validation with approval token
  const runComplianceCheck = async (methodId: string) => {
    setComplianceLoading(true);
    setApprovalToken(null);
    setApprovedMethod(null);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/strategy/validate-enforcement-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method_id: methodId, state: judgmentState, case_id: caseId, user_id: "admin",
          case_data: { employer_name: caseData?.employer_name, employer_address: caseData?.employer_address || "",
            bank_identified: !!caseData?.known_bank_name, debtor_is_business: !!caseData?.debtor_business_name },
          judgment_date: caseData?.judgment_date || "",
        }),
      });
      if (res.ok) {
        const result = await res.json();
        setComplianceResult(result);
        if (!result.approved) {
          toast.error(`BLOCKED: ${result.reason}`);
        } else if (result.gate === "APPROVED_WITH_WARNING") {
          toast.warning(`Approved with warnings`);
          setApprovalToken(result.approval_token);
          setApprovedMethod(methodId);
        } else {
          toast.success("Compliance approved — ready to execute");
          setApprovalToken(result.approval_token);
          setApprovedMethod(methodId);
        }
      }
    } catch (e) { toast.error("Compliance check failed"); }
    finally { setComplianceLoading(false); }
  };

  useEffect(() => { fetchStrategyRecommendations(); }, [caseId]);

  // Fetch enforcement actions
  const { data: enforcementActions, isLoading } = useQuery({
    queryKey: ["enforcement-actions", caseId],
    queryFn: async () => {
      const { data, error } = await supabase.from("enforcement_actions").select("*")
        .eq("case_id", caseId).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch service attempts
  const { data: serviceAttempts } = useQuery({
    queryKey: ["service-attempts", caseId],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_attempts").select("*, documents(file_name)")
        .eq("case_id", caseId).order("attempt_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch letter campaigns
  const { data: letterCampaigns } = useQuery({
    queryKey: ["letter-campaigns", caseId],
    queryFn: async () => {
      const { data, error } = await supabase.from("letter_campaigns").select("*, document_templates(name)")
        .eq("case_id", caseId).order("sequence_position", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const activeActions = enforcementActions?.filter(a => ["filed", "served", "active", "pending"].includes(a.status)) || [];
  const completedActions = enforcementActions?.filter(a => a.status === "completed") || [];

  // Calculate deadlines and alerts
  const deadlineAlerts = useMemo(() => {
    const alerts: { type: string; message: string; daysLeft: number; actionId: string; severity: "urgent" | "warning" | "info" }[] = [];
    if (!enforcementActions) return alerts;

    for (const action of enforcementActions) {
      if (action.status === "completed" || action.status === "failed") continue;

      // Renewal deadlines
      if (action.renewal_due_date) {
        const days = differenceInDays(new Date(action.renewal_due_date), new Date());
        if (days <= 0) {
          alerts.push({ type: "renewal_expired", message: `${action.action_type.replace(/_/g, " ")} renewal EXPIRED ${Math.abs(days)} days ago — REFILE IMMEDIATELY`, daysLeft: days, actionId: action.id, severity: "urgent" });
        } else if (days <= 7) {
          alerts.push({ type: "renewal_urgent", message: `${action.action_type.replace(/_/g, " ")} renewal due in ${days} days`, daysLeft: days, actionId: action.id, severity: "urgent" });
        } else if (days <= 30) {
          alerts.push({ type: "renewal_warning", message: `${action.action_type.replace(/_/g, " ")} renewal due in ${days} days`, daysLeft: days, actionId: action.id, severity: "warning" });
        }
      }

      // Filed but not served (waiting for service)
      if (action.status === "filed" && action.filed_at) {
        const daysSinceFiled = differenceInDays(new Date(), new Date(action.filed_at));
        if (daysSinceFiled > 14) {
          alerts.push({ type: "service_overdue", message: `${action.action_type.replace(/_/g, " ")} filed ${daysSinceFiled} days ago — service pending`, daysLeft: -daysSinceFiled, actionId: action.id, severity: "warning" });
        }
      }

      // Served, waiting for response (employer has ~20 days)
      if (action.status === "served" && action.served_at) {
        const daysSinceServed = differenceInDays(new Date(), new Date(action.served_at));
        const responseDeadline = 20;
        const daysLeft = responseDeadline - daysSinceServed;
        if (daysLeft <= 0) {
          alerts.push({ type: "response_overdue", message: `${action.action_type.replace(/_/g, " ")} — no response in ${daysSinceServed} days — consider Motion to Compel`, daysLeft, actionId: action.id, severity: "urgent" });
        } else if (daysLeft <= 5) {
          alerts.push({ type: "response_due_soon", message: `${action.action_type.replace(/_/g, " ")} — response due in ${daysLeft} days`, daysLeft, actionId: action.id, severity: "warning" });
        }
      }
    }

    return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [enforcementActions]);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }

  return (
    <div className="space-y-4" data-testid="enforcement-tab">

      {/* ═══ ALERT BAR — Items needing immediate attention ═══ */}
      {deadlineAlerts.length > 0 && (
        <Card className={`border-2 ${deadlineAlerts.some(a => a.severity === "urgent") ? "border-red-400 bg-red-50" : "border-amber-400 bg-amber-50"}`}>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2">
              <Bell className={`h-5 w-5 ${deadlineAlerts.some(a => a.severity === "urgent") ? "text-red-600" : "text-amber-600"}`} />
              <span className="font-semibold text-sm">{deadlineAlerts.length} item{deadlineAlerts.length > 1 ? "s" : ""} need{deadlineAlerts.length === 1 ? "s" : ""} attention</span>
            </div>
            <div className="space-y-1.5">
              {deadlineAlerts.slice(0, 5).map((alert, i) => (
                <div key={i} className={`flex items-center gap-2 text-xs p-2 rounded ${
                  alert.severity === "urgent" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                }`}>
                  {alert.severity === "urgent" ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <Clock className="h-3.5 w-3.5 shrink-0" />}
                  <span className="flex-1">{alert.message}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ═══ SUMMARY STRIP ═══ */}
      <div className="grid grid-cols-4 gap-3">
        <Card><CardContent className="pt-4 text-center">
          <div className="text-2xl font-bold">{activeActions.length}</div>
          <div className="text-xs text-muted-foreground">Active</div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <div className="text-2xl font-bold text-green-600">{completedActions.length}</div>
          <div className="text-xs text-muted-foreground">Completed</div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 text-center">
          <div className="text-2xl font-bold text-purple-600">{serviceAttempts?.length || 0}</div>
          <div className="text-xs text-muted-foreground">Services</div>
        </CardContent></Card>
        <Card className={deadlineAlerts.filter(a => a.type.startsWith("renewal")).length > 0 ? "border-orange-300" : ""}>
          <CardContent className="pt-4 text-center">
            <div className={`text-2xl font-bold ${deadlineAlerts.filter(a => a.type.startsWith("renewal")).length > 0 ? "text-orange-600" : ""}`}>
              {deadlineAlerts.filter(a => a.type.startsWith("renewal")).length}
            </div>
            <div className="text-xs text-muted-foreground">Renewals Due</div>
          </CardContent>
        </Card>
      </div>

      {/* ═══ SECTION 1: ACTIVE ENFORCEMENT ACTIONS ═══ */}
      {activeActions.length > 0 && (
        <Card data-testid="active-enforcement-section">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Play className="h-5 w-5 text-green-600" />
              Active Enforcement Actions
            </CardTitle>
            <CardDescription className="text-xs">Actions in progress — monitor deadlines and next steps</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeActions.map((action) => {
              const daysSinceCreated = differenceInDays(new Date(), new Date(action.created_at));
              const renewalDays = action.renewal_due_date ? differenceInDays(new Date(action.renewal_due_date), new Date()) : null;
              const steps = [
                { label: "Filed", done: !!action.filed_at, date: action.filed_at },
                { label: "Served", done: !!action.served_at, date: action.served_at },
                { label: "Active", done: action.status === "active", date: null },
                { label: "Complete", done: action.status === "completed", date: null },
              ];
              const currentStep = steps.findIndex(s => !s.done);
              const progress = (currentStep / steps.length) * 100;

              return (
                <div key={action.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gavel className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-sm capitalize">{action.action_type.replace(/_/g, " ")}</span>
                      <Badge className={statusColors[action.status] || ""}>{action.status}</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">Day {daysSinceCreated}</span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <Progress value={progress} className="h-2" />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      {steps.map((step, i) => (
                        <span key={i} className={step.done ? "text-green-600 font-medium" : currentStep === i ? "text-primary font-medium" : ""}>
                          {step.done ? "✓ " : ""}{step.label}
                          {step.date && <span className="block">{format(new Date(step.date), "M/d")}</span>}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Next action */}
                  <div className="text-xs p-2 bg-blue-50 rounded border border-blue-200 text-blue-800">
                    <span className="font-medium">Next: </span>
                    {action.status === "pending" && "File with court clerk"}
                    {action.status === "filed" && "Serve debtor/employer (process server)"}
                    {action.status === "served" && "Wait for response (monitor deadline)"}
                    {action.status === "active" && "Monitor collections — check for payments"}
                  </div>

                  {/* Renewal warning */}
                  {renewalDays !== null && renewalDays <= 30 && (
                    <div className={`text-xs p-2 rounded border ${renewalDays <= 7 ? "bg-red-50 border-red-200 text-red-800" : "bg-orange-50 border-orange-200 text-orange-800"}`}>
                      <Clock className="h-3 w-3 inline mr-1" />
                      Renewal due in {renewalDays} days ({action.renewal_due_date && format(new Date(action.renewal_due_date), "MMM d, yyyy")})
                    </div>
                  )}

                  {action.levy_amount && (
                    <div className="text-xs text-green-600 font-medium">
                      <DollarSign className="h-3 w-3 inline" /> Amount: ${Number(action.levy_amount).toLocaleString()}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* ═══ SECTION 2: START NEW ENFORCEMENT ═══ */}
      <Card data-testid="start-enforcement-section">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-5 w-5 text-teal-600" />
            {strategyRecs?.state_profile?.profile
              ? `Recommended Actions — ${judgmentState}`
              : "Start New Enforcement"}
          </CardTitle>
          <CardDescription className="text-xs">
            Ranked by effectiveness for {judgmentState}. Click "Check & Start" to validate compliance before executing.
            {strategyRecs?.state_profile?.notes && <span className="block mt-0.5 italic">{strategyRecs.state_profile.notes}</span>}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {strategyRecs?.recommendations?.length > 0 ? (
            <>
              {/* Parallel opportunity callout */}
              {strategyRecs.parallel_opportunities?.length > 0 && (
                <div className="p-2 bg-indigo-50 border border-indigo-200 rounded text-xs text-indigo-800 mb-3">
                  <Zap className="h-3.5 w-3.5 inline mr-1" />
                  <span className="font-medium">Parallel opportunity: </span>
                  {strategyRecs.parallel_opportunities[0].reason}
                </div>
              )}

              {strategyRecs.recommendations.map((rec: any, idx: number) => (
                <div key={rec.method} className={`flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors ${idx === 0 ? "border-teal-300 bg-teal-50/30" : ""}`}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {idx === 0 && <Badge className="bg-teal-600 text-white text-[9px]">Best</Badge>}
                      <span className="font-medium text-sm capitalize">{rec.method.replace(/_/g, " ")}</span>
                      {rec.requires_strict_gate && <Badge variant="outline" className="text-[9px] h-4 px-1 border-amber-300 text-amber-600">Strict</Badge>}
                      <Badge variant="secondary" className="text-[9px] h-4 px-1">L{rec.level}</Badge>
                      <Badge variant="outline" className="text-[9px] h-4 px-1">{rec.confidence_score}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{rec.reason}</p>
                  </div>
                  <Button size="sm" variant={idx === 0 ? "default" : "outline"} className="ml-2 text-xs" disabled={complianceLoading}
                    onClick={() => runComplianceCheck(rec.method)} data-testid={`check-start-${rec.method}`}>
                    {complianceLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Shield className="h-3 w-3 mr-1" />}
                    Check & Start
                  </Button>
                </div>
              ))}

              {/* Discovery needed callout */}
              {!strategyRecs.recommendations?.length && (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="font-medium">Not enough data for enforcement</p>
                  <p className="text-sm">Go to the Intelligence tab to run searches and fill data gaps</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin opacity-50" />
              <p className="text-sm">Loading strategy recommendations...</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ═══ COMPLIANCE GATE RESULT ═══ */}
      {complianceResult && (
        <Card className={`border-2 ${
          complianceResult.approved !== false ? (complianceResult.gate === 'APPROVED' ? 'border-green-400 bg-green-50' : 'border-amber-400 bg-amber-50')
          : 'border-red-400 bg-red-50'
        }`} data-testid="compliance-result">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              {complianceResult.approved !== false ? <CheckCircle className="h-4 w-4 text-green-600" /> : <AlertTriangle className="h-4 w-4 text-red-600" />}
              Compliance: {complianceResult.gate}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">{complianceResult.reason}</p>
            {complianceResult.exemption_calculation && (
              <div className="p-2 bg-background rounded border text-xs">
                <span className="font-medium">Max garnishable: </span>${complianceResult.exemption_calculation.max_garnishable}/wk ({complianceResult.exemption_calculation.rule})
              </div>
            )}
            {complianceResult.timeline_check && (
              <div className="p-2 bg-background rounded border text-xs">
                <span className="font-medium">Timeline: </span>{complianceResult.timeline_check.message}
              </div>
            )}
            {complianceResult.requirements?.map((req: any, i: number) => (
              <div key={i} className="text-xs p-1.5 bg-background rounded border flex items-center gap-2">
                <Badge variant="outline" className="text-[9px] h-4">{req.type}</Badge>
                {req.detail}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ═══ APPROVAL TOKEN → EXECUTE ═══ */}
      {approvalToken && approvedMethod && (
        <Card className="border-2 border-green-500 bg-green-50" data-testid="approval-token">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-sm text-green-800">Approved: {approvedMethod.replace(/_/g, " ")} in {judgmentState}</p>
                  <p className="text-xs text-green-600">Token: {approvalToken.substring(0, 8)}... (24hrs)</p>
                </div>
              </div>
              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => { setSelectedEnforcementPath(approvedMethod); toast.success(`Starting workflow`); }}>
                <Play className="h-3 w-3 mr-1" /> Execute
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ═══ WORKFLOW PANEL — Always visible for active cases ═══ */}
      {caseStatus === "active" && (
        <EnforcementWorkflowPanel
          caseId={caseId}
          state={judgmentState || ""}
          county={caseData?.judgment_county || ""}
          selectedMethod={selectedEnforcementPath}
          approvalToken={approvalToken}
          caseData={{
            debtor_name: caseData?.debtor_name || `${caseData?.debtor_first_name || ""} ${caseData?.debtor_last_name || ""}`.trim(),
            case_number: caseData?.court_case_number || caseData?.case_number || "",
            court_name: caseData?.court_name || countyInfo?.data?.court_name || "",
            judgment_amount: enforcementAmounts?.formatted?.total || String(enforcementAmounts?.judgment_amount || ""),
            judgment_date: caseData?.judgment_date || "",
            accrued_interest: enforcementAmounts?.formatted?.interest || "0",
            total_amount_due: enforcementAmounts?.formatted?.total || "",
            employer_name: caseData?.employer_name || "",
            employer_address: caseData?.employer_address || "",
            debtor_address: caseData?.debtor_address_line1 || "",
            county: caseData?.judgment_county || "",
            creditor_name: "Great Lakes Recovery Services",
            clerk_phone: countyInfo?.data?.clerk_phone || "",
            sheriff_phone: countyInfo?.data?.sheriff_phone || "",
          }}
        />
      )}

      {/* ═══ SECTION 3: HISTORY (Collapsed) ═══ */}
      <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
        <CollapsibleTrigger className="flex items-center gap-2 w-full p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm flex-1 text-left">
            Enforcement History ({completedActions.length} completed, {serviceAttempts?.length || 0} services, {letterCampaigns?.length || 0} letters)
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${historyOpen ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-3">
          {/* Completed Actions */}
          {completedActions.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Completed Actions</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {completedActions.map((action) => (
                  <div key={action.id} className="flex items-center justify-between p-2 border rounded text-sm">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="capitalize">{action.action_type.replace(/_/g, " ")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {action.levy_amount && <span className="text-green-600 font-medium">${Number(action.levy_amount).toLocaleString()}</span>}
                      <span className="text-xs text-muted-foreground">{format(new Date(action.created_at), "MMM d, yyyy")}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Service Attempts */}
          {serviceAttempts && serviceAttempts.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Truck className="h-4 w-4" /> Service Attempts</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {serviceAttempts.map((attempt: any) => (
                  <div key={attempt.id} className="flex items-center justify-between p-2 border rounded text-sm">
                    <div className="flex items-center gap-2">
                      <Badge className={`text-[10px] ${attempt.result === "successful" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                        {attempt.result?.replace(/_/g, " ")}
                      </Badge>
                      <span className="text-xs">{attempt.service_address}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{format(new Date(attempt.attempt_date), "MMM d")}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Letters */}
          {letterCampaigns && letterCampaigns.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Mail className="h-4 w-4" /> Letters & Notices</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {letterCampaigns.map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between p-2 border rounded text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold">{c.sequence_position}</span>
                      <span className="capitalize text-xs">{c.trigger_condition?.replace(/_/g, " ")}</span>
                    </div>
                    <Badge className={statusColors[c.status] || ""}>{c.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {completedActions.length === 0 && (!serviceAttempts || serviceAttempts.length === 0) && (!letterCampaigns || letterCampaigns.length === 0) && (
            <div className="text-center py-8 text-muted-foreground text-sm">No enforcement history yet</div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
