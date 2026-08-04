import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CheckCircle, Circle, Clock, AlertTriangle, FileText, Download,
  Play, ChevronDown, ChevronUp, Loader2, ArrowRight, Timer,
  ExternalLink, DollarSign, PenLine, Search, Shield
} from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface WorkflowStep {
  step: number;
  action: string;
  description?: string;
  status: string;
  forms_needed: string[];
  docs_to_generate: string[];
  wait_days?: number;
  wait_expires_at?: string;
  completed_at?: string;
  decision_point?: boolean;
  options?: Array<{ id: string; label: string }>;
  renewal_alert?: boolean;
  renewal_note?: string;
  estimated_cost?: number;
  cost_type?: string;
  notes?: string;
}

interface WorkflowData {
  case_id: string;
  method_id: string;
  name: string;
  status: string;
  steps: WorkflowStep[];
  total_estimated_cost?: number;
  state?: string;
}

interface EnforcementWorkflowPanelProps {
  caseId: string;
  state: string;
  county?: string;
  caseData?: Record<string, any>;
  selectedMethod?: string | null;
  approvalToken?: string | null;
}

const STEP_ICONS: Record<string, React.ElementType> = {
  completed: CheckCircle, ready: Play, waiting: Clock, pending: Circle, action_needed: AlertTriangle,
};
const STEP_COLORS: Record<string, string> = {
  completed: "text-green-600 bg-green-50 border-green-200",
  ready: "text-blue-600 bg-blue-50 border-blue-200",
  waiting: "text-amber-600 bg-amber-50 border-amber-200",
  pending: "text-gray-400 bg-gray-50 border-gray-100",
  action_needed: "text-red-600 bg-red-50 border-red-200",
};

export function EnforcementWorkflowPanel({ caseId, state, county, caseData, selectedMethod, approvalToken: parentToken }: EnforcementWorkflowPanelProps) {
  const [workflows, setWorkflows] = useState<WorkflowData[]>([]);
  const [templates, setTemplates] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const [completing, setCompleting] = useState<number | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set([1]));
  const [showAllMethods, setShowAllMethods] = useState(false);
  const [courtLinks, setCourtLinks] = useState<any>(null);
  const [discoveryDialogOpen, setDiscoveryDialogOpen] = useState(false);
  const [discoveryData, setDiscoveryData] = useState({
    employer_name: "", employer_address: "", employer_phone: "",
    bank_name: "", bank_branch: "",
    property_address: "", vehicles: "", business_name: "",
    income_amount: "", other_assets: "", notes: "", debtor_appeared: true,
  });
  const [discoveryMethodId, setDiscoveryMethodId] = useState("");
  const [discoveryStepNum, setDiscoveryStepNum] = useState(0);
  const [submittingDiscovery, setSubmittingDiscovery] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);
  const [generatedDocs, setGeneratedDocs] = useState<any[]>([]);
  const [generatedPackageInfo, setGeneratedPackageInfo] = useState<any>(null);

  const fetchData = async () => {
    try {
      const activeRes = await fetch(`${BRIDGE_URL}/api/glrs/workflow/active`);
      const activeData = await activeRes.json();
      const caseWorkflows = (activeData.active_workflows || []).filter((w: any) => w.case_id === caseId);

      const fullWorkflows: WorkflowData[] = [];
      for (const wf of caseWorkflows) {
        const statusRes = await fetch(`${BRIDGE_URL}/api/glrs/workflow/status/${caseId}/${wf.method}`);
        const statusData = await statusRes.json();
        if (statusData.steps) {
          // API returns "method" but we use "method_id" — normalize
          statusData.method_id = statusData.method_id || statusData.method;
          fullWorkflows.push(statusData);
        }
      }
      setWorkflows(fullWorkflows);

      const tplRes = await fetch(`${BRIDGE_URL}/api/glrs/workflow/templates`);
      setTemplates((await tplRes.json()).templates || {});

      // Fetch court links
      if (state) {
        const linksRes = await fetch(`${BRIDGE_URL}/api/glrs/workflow/court-links/${state}`);
        if (linksRes.ok) setCourtLinks(await linksRes.json());
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [caseId]);

  const startWorkflow = async (methodId: string) => {
    setStarting(methodId);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/workflow/start`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: caseId, method_id: methodId, state, county: county || "", case_data: caseData || {}, approval_token: parentToken || "" })
      });
      const data = await res.json();
      if (data.ok) { toast.success(`Started ${data.name}`); fetchData(); }
      else { toast.error(data.error || "Failed to start workflow"); }
    } catch (e) { toast.error("Failed to start workflow"); }
    finally { setStarting(null); }
  };

  const completeStep = async (methodId: string, stepNum: number, decision?: string) => {
    setCompleting(stepNum);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/workflow/step/${caseId}/${methodId}/${stepNum}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete", decision_id: decision })
      });
      const data = await res.json();
      if (data.ok) { toast.success(`Step ${stepNum} completed`); fetchData(); }
    } catch (e) { toast.error("Failed"); }
    finally { setCompleting(null); }
  };

  const generateDocument = async (docType: string, methodId: string) => {
    setGenerating(docType);
    try {
      // Use fast forms-only endpoint (no agent calls, downloads PDFs directly)
      const res = await fetch(`${BRIDGE_URL}/api/glrs/enforcement/download-forms`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: caseId, method_id: methodId, state, county: county || "", case_data: caseData || {} })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.downloaded > 0) {
          toast.success(`${data.downloaded} form(s) downloaded${data.filled > 0 ? `, ${data.filled} auto-filled` : ""}`);
        } else {
          toast.warning("No forms could be downloaded — check the court website link above");
        }
      } else { toast.error("Form download failed"); }
    } catch (e) { toast.error("Form download request failed"); }
    finally { setGenerating(null); }
  };

  const generateDraftDocuments = async (methodId: string) => {
    setGenerating(`doc_${methodId}`);
    toast.info("Generating documents... this may take up to 60 seconds");
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      const res = await fetch(`${BRIDGE_URL}/api/glrs/enforcement/generate-package`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: caseId, method_id: methodId, state, county: county || "", case_data: caseData || {} }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        const docs = (data.documents || []).map((doc: any) => ({
          ...doc,
          // Clean AI commentary from content
          content: doc.content ? cleanDocumentContent(doc.content) : "",
        }));
        setGeneratedDocs(docs);
        setGeneratedPackageInfo({ method: data.method_name || methodId, state: data.state, generated_at: data.generated_at, total: data.total_documents });
        setDocPreviewOpen(true);
        toast.success(`${docs.length} document(s) generated — review below`);
      } else {
        const errText = await res.text().catch(() => "");
        toast.error(`Document generation failed (${res.status})${errText ? ': ' + errText.substring(0, 200) : ''}`);
      }
    } catch (e: any) {
      if (e.name === 'AbortError') {
        toast.warning("Document generation is taking longer than expected — it may still complete. Try again in a moment.");
      } else {
        toast.error("Document generation request failed — check your connection");
      }
    }
    finally { setGenerating(null); }
  };

  // Clean AI commentary out of generated documents
  const cleanDocumentContent = (content: string): string => {
    if (!content) return "";
    // Remove common AI commentary patterns
    const patterns = [
      /\*\*DRAFT — NOT FOR FILING.*?\*\*/gs,
      /\*\*Key Features:?\*\*[\s\S]*?(?=\n\n|\*\*Missing|$)/g,
      /\*\*Missing (?:Fields|Information):?\*\*[\s\S]*?(?=\n\n|$)/g,
      /\*\*Statutory Compliance:?\*\*[\s\S]*?(?=\n\n|$)/g,
      /Would you like (?:me to|any)[\s\S]*?\?/g,
      /Here is the properly formatted.*?:\n\n---\n\n/gs,
    ];
    let cleaned = content;
    for (const pattern of patterns) {
      cleaned = cleaned.replace(pattern, "");
    }
    return cleaned.trim();
  };

  // Load previously generated documents for this case from MongoDB
  const loadSavedDocuments = async (methodId: string) => {
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/docs/case/${caseId}/method/${methodId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.documents?.length > 0) {
          setGeneratedDocs(data.documents.map((d: any) => ({
            type: d.doc_type,
            form_name: d.title,
            form_id: d.form_id,
            content: d.content,
            status: d.status,
            source_url: d.source_url,
            pdf_path: d.file_path,
            note: d.note,
            fields_filled: d.fields_filled,
          })));
          setGeneratedPackageInfo({ method: methodId, state, total: data.total });
          setDocPreviewOpen(true);
        }
      }
    } catch (e) { /* silent */ }
  };

  const openDiscoveryResults = (methodId: string, stepNum: number) => {
    setDiscoveryMethodId(methodId);
    setDiscoveryStepNum(stepNum);
    setDiscoveryDialogOpen(true);
  };

  const submitDiscoveryResults = async () => {
    setSubmittingDiscovery(true);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/workflow/discovery-results`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_id: caseId, method_id: discoveryMethodId, step_num: discoveryStepNum, ...discoveryData })
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`${data.results_captured} results captured! ${data.newly_unlocked_methods.length} new methods unlocked.`);
        setDiscoveryDialogOpen(false);
        // Reset form
        setDiscoveryData({ employer_name: "", employer_address: "", employer_phone: "", bank_name: "", bank_branch: "",
          property_address: "", vehicles: "", business_name: "", income_amount: "", other_assets: "", notes: "", debtor_appeared: true });
      }
    } catch (e) { toast.error("Failed to save discovery results"); }
    finally { setSubmittingDiscovery(false); }
  };

  const toggleStep = (stepNum: number) => {
    setExpandedSteps(prev => { const next = new Set(prev); next.has(stepNum) ? next.delete(stepNum) : next.add(stepNum); return next; });
  };

  const getDaysRemaining = (expiresAt: string) => Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  const activeMethodIds = workflows.map(w => w.method_id);
  const availableMethods = Object.entries(templates)
    .filter(([id, states]) => !activeMethodIds.includes(id) && (states as any)[state])
    .map(([id, states]) => ({ id, ...(states as any)[state] }));

  if (loading) return <div className="py-8 text-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>;

  const isDiscoveryMethod = (methodId: string) => ["debtor_examination", "post_judgment_interrogatories", "requests_for_production",
    "subpoena_debtor", "subpoena_third_party", "deposition_debtor"].includes(methodId);

  return (
    <div className="space-y-4" data-testid="workflow-panel">
      {/* Court Filing Link Bar */}
      {courtLinks && (
        <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg text-xs">
          <ExternalLink className="h-3.5 w-3.5 text-blue-600 shrink-0" />
          <span className="text-blue-800">{courtLinks.name}:</span>
          <a href={courtLinks.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800 font-medium">
            E-File Portal
          </a>
          <span className="text-blue-400">|</span>
          <a href={courtLinks.search_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800">
            Court Search
          </a>
          <span className="text-blue-500 ml-auto hidden sm:inline">{courtLinks.notes}</span>
        </div>
      )}

      {/* Active Workflows */}
      {workflows.map(wf => (
        <Card key={wf.method_id} data-testid={`workflow-${wf.method_id}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">{wf.name}</CardTitle>
                <CardDescription>{wf.steps.filter(s => s.status === "completed").length} of {wf.steps.length} steps complete</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={wf.status === "active" ? "default" : "secondary"}>{wf.status}</Badge>
                {wf.total_estimated_cost ? <Badge variant="outline" className="text-[10px]"><DollarSign className="h-3 w-3 mr-0.5" />${wf.total_estimated_cost}</Badge> : null}
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2 mt-2">
              <div className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${(wf.steps.filter(s => s.status === "completed").length / wf.steps.length) * 100}%` }} />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {wf.steps.map(step => {
              const Icon = STEP_ICONS[step.status] || Circle;
              const colors = STEP_COLORS[step.status] || STEP_COLORS.pending;
              const isExpanded = expandedSteps.has(step.step);
              const isActive = step.status === "ready" || step.status === "action_needed";
              const isWaiting = step.status === "waiting";
              const isCompleted = step.status === "completed";

              return (
                <div key={step.step} className={`rounded-lg border p-3 ${colors}`}>
                  <div className="flex items-start gap-3 cursor-pointer" onClick={() => toggleStep(step.step)}>
                    <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">Step {step.step}: {step.action}</span>
                        {step.renewal_alert && <Badge variant="destructive" className="text-[10px]">Renewal</Badge>}
                        {step.estimated_cost ? <Badge variant="outline" className="text-[10px]">${step.estimated_cost}</Badge> : null}
                        {isCompleted && step.completed_at && <span className="text-[10px] text-muted-foreground">{new Date(step.completed_at).toLocaleDateString()}</span>}
                      </div>
                      {isWaiting && step.wait_expires_at && (
                        <p className="text-xs mt-1"><Timer className="h-3 w-3 inline mr-1" />{getDaysRemaining(step.wait_expires_at)} days remaining</p>
                      )}
                    </div>
                    {isExpanded ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
                  </div>

                  {isExpanded && (
                    <div className="mt-3 ml-8 space-y-3">
                      {step.description && <p className="text-sm">{step.description}</p>}

                      {/* Forms & Documents with action buttons */}
                      {step.forms_needed?.length > 0 && (
                        <div className="p-2 bg-background rounded border space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-medium"><FileText className="h-3.5 w-3.5" /> Court Forms Needed</div>
                          <div className="flex flex-wrap gap-1.5">
                            {step.forms_needed.map((form: string) => (
                              <Badge key={form} variant="secondary" className="text-[10px]">{form}</Badge>
                            ))}
                          </div>
                          {isActive && (
                            <Button size="sm" variant="outline" className="text-xs mt-1"
                              disabled={generating === wf.method_id}
                              onClick={() => generateDocument(step.forms_needed[0], wf.method_id)}>
                              {generating === wf.method_id ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Download className="h-3 w-3 mr-1" />}
                              Download & Fill Forms
                            </Button>
                          )}
                        </div>
                      )}

                      {step.docs_to_generate?.length > 0 && (
                        <div className="p-2 bg-background rounded border space-y-1.5">
                          <div className="flex items-center gap-2 text-xs font-medium"><PenLine className="h-3.5 w-3.5" /> Documents to Draft</div>
                          <div className="flex flex-wrap gap-1.5">
                            {step.docs_to_generate.map((doc: string) => (
                              <Badge key={doc} variant="outline" className="text-[10px]">{doc.replace(/_/g, " ")}</Badge>
                            ))}
                          </div>
                          {isActive && (
                            <Button size="sm" variant="outline" className="text-xs mt-1"
                              disabled={generating === `doc_${wf.method_id}`}
                              onClick={() => generateDraftDocuments(wf.method_id)}>
                              {generating === `doc_${wf.method_id}` ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <PenLine className="h-3 w-3 mr-1" />}
                              Generate Documents
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Court filing link for active filing steps */}
                      {isActive && courtLinks && (step.action.toLowerCase().includes("file") || step.action.toLowerCase().includes("court")) && (
                        <a href={courtLinks.url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 p-2 bg-blue-50 rounded border border-blue-200">
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open {courtLinks.name} to file
                        </a>
                      )}

                      {step.renewal_note && <Alert className="mt-2"><AlertDescription className="text-xs">{step.renewal_note}</AlertDescription></Alert>}
                      {step.notes && <p className="text-xs italic text-muted-foreground">{step.notes}</p>}

                      {/* Action buttons */}
                      <div className="flex flex-wrap gap-2 mt-2">
                        {isActive && !step.decision_point && (
                          <Button size="sm" onClick={() => completeStep(wf.method_id, step.step)} disabled={completing === step.step}>
                            {completing === step.step ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <CheckCircle className="h-3 w-3 mr-1" />}
                            Mark Complete
                          </Button>
                        )}
                        {isActive && step.decision_point && step.options && (
                          <div className="space-y-1 w-full">
                            <p className="text-xs font-medium">Decision required:</p>
                            <div className="flex flex-wrap gap-2">
                              {step.options.map((opt: any) => (
                                <Button key={opt.id} size="sm" variant="outline" className="text-xs"
                                  onClick={() => {
                                    completeStep(wf.method_id, step.step, opt.id);
                                    if (opt.id === "assets_found" && isDiscoveryMethod(wf.method_id)) {
                                      openDiscoveryResults(wf.method_id, step.step);
                                    }
                                  }}
                                  disabled={completing === step.step}>
                                  <ArrowRight className="h-3 w-3 mr-1" /> {opt.label}
                                </Button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Discovery results button for completed discovery steps */}
                        {isCompleted && isDiscoveryMethod(wf.method_id) && step.step === wf.steps.length && (
                          <Button size="sm" variant="outline" className="text-xs" onClick={() => openDiscoveryResults(wf.method_id, step.step)}>
                            <Search className="h-3 w-3 mr-1" /> Enter Discovery Results
                          </Button>
                        )}

                        {/* View previously generated documents */}
                        {isCompleted && (step.docs_to_generate?.length > 0 || step.forms_needed?.length > 0) && (
                          <Button size="sm" variant="ghost" className="text-xs" onClick={() => loadSavedDocuments(wf.method_id)}>
                            <FileText className="h-3 w-3 mr-1" /> View Documents
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}

      {/* Start Selected Method or Browse All */}
      {availableMethods.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">{selectedMethod ? `Start: ${selectedMethod.replace(/_/g, " ")}` : "Start Enforcement Action"}</CardTitle>
            <CardDescription>{selectedMethod ? "Compliance-approved method ready to execute" : `Available methods for ${state}`}</CardDescription>
          </CardHeader>
          <CardContent>
            {selectedMethod && (() => {
              const selected = availableMethods.find(m => m.id === selectedMethod);
              if (selected) return (
                <div className="mb-3">
                  <Button size="default" className="w-full justify-start bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => startWorkflow(selected.id)} disabled={starting === selected.id}>
                    {starting === selected.id ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                    <div className="text-left">
                      <div className="font-medium">{selected.name}</div>
                      <div className="text-green-200 text-xs">{selected.steps} steps · {selected.statute}</div>
                    </div>
                  </Button>
                </div>
              );
              return null;
            })()}
            {!showAllMethods && availableMethods.length > 1 && (
              <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={() => setShowAllMethods(true)}>
                Show all {availableMethods.length} available methods
              </Button>
            )}
            {(showAllMethods || !selectedMethod) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                {availableMethods.filter(m => m.id !== selectedMethod).map(m => (
                  <Button key={m.id} variant="outline" size="sm" className="justify-start text-xs h-auto py-2"
                    onClick={() => startWorkflow(m.id)} disabled={starting === m.id}>
                    {starting === m.id ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Play className="h-3 w-3 mr-2" />}
                    <div className="text-left"><div>{m.name}</div><div className="text-muted-foreground">{m.steps} steps · {m.statute}</div></div>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {workflows.length === 0 && availableMethods.length === 0 && (
        <div className="text-center py-8 text-muted-foreground"><p>No workflow templates available for {state}.</p></div>
      )}

      {/* Document Preview Dialog — Side-by-side verification */}
      <Dialog open={docPreviewOpen} onOpenChange={setDocPreviewOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Review Documents Before Filing
            </DialogTitle>
            <DialogDescription>
              Review each document. The sidebar shows where each data point came from so you can verify accuracy.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-4 mt-2">
            {/* Left: Documents (2/3 width) */}
            <div className="col-span-2 space-y-4">
              {generatedDocs.map((doc: any, idx: number) => {
                const isFailed = doc.status === "fetch_failed" || doc.status === "download_failed";
                const hasContent = !!doc.content;

                return (
                  <div key={idx} className="border rounded-lg overflow-hidden">
                    <div className={`px-4 py-2 flex items-center justify-between ${isFailed ? 'bg-red-50' : hasContent ? 'bg-green-50' : 'bg-gray-50'}`}>
                      <div className="flex items-center gap-2">
                        <FileText className={`h-4 w-4 ${isFailed ? 'text-red-500' : 'text-green-600'}`} />
                        <span className="font-medium text-sm capitalize">{doc.form_name || doc.type?.replace(/_/g, " ") || "Document"}</span>
                        {doc.form_id && <Badge variant="outline" className="text-[9px]">{doc.form_id}</Badge>}
                        <Badge className={`text-[9px] ${isFailed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{doc.status}</Badge>
                      </div>
                      {(doc.filled_pdf || doc.pdf_path) && (
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => toast.info(`PDF: ${doc.filled_pdf || doc.pdf_path}`)}>
                          <Download className="h-3 w-3 mr-1" /> Download
                        </Button>
                      )}
                    </div>
                    {hasContent && (
                      <div className="px-4 py-3">
                        <div className="bg-white border rounded p-4 max-h-72 overflow-y-auto text-xs font-mono whitespace-pre-wrap leading-relaxed">
                          {doc.content}
                        </div>
                      </div>
                    )}
                    {isFailed && courtLinks && (
                      <div className="px-4 py-2">
                        <a href={courtLinks.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 underline flex items-center gap-1">
                          <ExternalLink className="h-3 w-3" /> Download from {courtLinks.name}
                        </a>
                      </div>
                    )}
                    {doc.note && !isFailed && (
                      <div className="px-4 py-2 text-xs text-muted-foreground italic">{doc.note}</div>
                    )}
                    {doc.fields_filled && (
                      <div className="px-4 py-2 text-xs text-green-600"><CheckCircle className="h-3 w-3 inline mr-1" />{doc.fields_filled} fields auto-filled</div>
                    )}
                  </div>
                );
              })}
              {generatedDocs.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No documents generated</div>
              )}
            </div>

            {/* Right: Data Source Verification Sidebar (1/3 width) */}
            <div className="space-y-3">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="font-semibold text-sm text-blue-800 mb-2 flex items-center gap-1">
                  <Shield className="h-4 w-4" /> Data Verification
                </div>
                <p className="text-[10px] text-blue-600 mb-3">Verify each field below matches your records before filing.</p>
                <div className="space-y-2 text-xs">
                  {caseData?.debtor_name && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Debtor Name</div>
                      <div className="font-medium">{caseData.debtor_name}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">creditor intake</Badge>
                    </div>
                  )}
                  {(caseData?.case_number || caseData?.court_case_number) && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Case Number</div>
                      <div className="font-medium">{caseData.case_number || caseData.court_case_number}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">case data</Badge>
                    </div>
                  )}
                  {caseData?.court_name && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Court</div>
                      <div className="font-medium">{caseData.court_name}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">case data</Badge>
                    </div>
                  )}
                  {caseData?.judgment_date && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Judgment Date</div>
                      <div className="font-medium">{caseData.judgment_date}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">case data</Badge>
                    </div>
                  )}
                  {caseData?.employer_name && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Employer</div>
                      <div className="font-medium">{caseData.employer_name}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">intelligence</Badge>
                    </div>
                  )}
                  {caseData?.debtor_address_line1 && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">Debtor Address</div>
                      <div className="font-medium">{caseData.debtor_address_line1}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">creditor intake</Badge>
                    </div>
                  )}
                  {caseData?.judgment_county && (
                    <div className="p-2 bg-white rounded border">
                      <div className="text-muted-foreground">County</div>
                      <div className="font-medium">{caseData.judgment_county}</div>
                      <Badge variant="outline" className="text-[8px] mt-0.5">case data</Badge>
                    </div>
                  )}
                </div>
              </div>

              {/* Service Method Guide */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="font-semibold text-sm text-amber-800 mb-1">Service Requirements</div>
                <p className="text-[10px] text-amber-700">
                  {state === "WI" && "WI: Personal service, substituted service, or certified mail with return receipt (§ 801.11)"}
                  {state === "MI" && "MI: Personal service or registered mail (MCR 2.105)"}
                  {state === "IN" && "IN: Personal service, service by mail, or on agent (Trial Rule 4.1)"}
                  {state === "IL" && "IL: Personal or abode service (735 ILCS 5/2-203). Wage deduction requires prior mail notice to debtor."}
                  {state === "MN" && "MN: Personal service or first class mail (R. Civ. P. 4.03). Garnishment requires simultaneous service on debtor."}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Button className="w-full" variant="outline" onClick={() => setDocPreviewOpen(false)}>Close</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Discovery Results Dialog */}
      <Dialog open={discoveryDialogOpen} onOpenChange={setDiscoveryDialogOpen}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Search className="h-5 w-5" /> Enter Discovery Results</DialogTitle>
            <DialogDescription>What did you find during the examination? This data will automatically update the Intelligence profile and unlock new enforcement methods.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Employer Name</Label>
                <Input value={discoveryData.employer_name} onChange={e => setDiscoveryData(p => ({ ...p, employer_name: e.target.value }))} placeholder="Employer discovered" />
              </div>
              <div className="col-span-2">
                <Label>Employer Address</Label>
                <Input value={discoveryData.employer_address} onChange={e => setDiscoveryData(p => ({ ...p, employer_address: e.target.value }))} placeholder="Full address" />
              </div>
              <div>
                <Label>Bank Name</Label>
                <Input value={discoveryData.bank_name} onChange={e => setDiscoveryData(p => ({ ...p, bank_name: e.target.value }))} placeholder="Bank" />
              </div>
              <div>
                <Label>Bank Branch</Label>
                <Input value={discoveryData.bank_branch} onChange={e => setDiscoveryData(p => ({ ...p, bank_branch: e.target.value }))} placeholder="Branch location" />
              </div>
              <div className="col-span-2">
                <Label>Property Address</Label>
                <Input value={discoveryData.property_address} onChange={e => setDiscoveryData(p => ({ ...p, property_address: e.target.value }))} placeholder="Real property owned" />
              </div>
              <div>
                <Label>Vehicles</Label>
                <Input value={discoveryData.vehicles} onChange={e => setDiscoveryData(p => ({ ...p, vehicles: e.target.value }))} placeholder="Year/Make/Model" />
              </div>
              <div>
                <Label>Business Name</Label>
                <Input value={discoveryData.business_name} onChange={e => setDiscoveryData(p => ({ ...p, business_name: e.target.value }))} placeholder="Business owned" />
              </div>
              <div>
                <Label>Income Amount</Label>
                <Input value={discoveryData.income_amount} onChange={e => setDiscoveryData(p => ({ ...p, income_amount: e.target.value }))} placeholder="Weekly/monthly" />
              </div>
              <div>
                <Label>Other Assets</Label>
                <Input value={discoveryData.other_assets} onChange={e => setDiscoveryData(p => ({ ...p, other_assets: e.target.value }))} placeholder="Anything else" />
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={discoveryData.notes} onChange={e => setDiscoveryData(p => ({ ...p, notes: e.target.value }))} placeholder="Additional notes from the examination" />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox checked={discoveryData.debtor_appeared} onCheckedChange={c => setDiscoveryData(p => ({ ...p, debtor_appeared: !!c }))} />
              <Label>Debtor appeared at hearing</Label>
            </div>
            <Button className="w-full" onClick={submitDiscoveryResults} disabled={submittingDiscovery}>
              {submittingDiscovery ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Save Discovery Results & Update Intelligence
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
