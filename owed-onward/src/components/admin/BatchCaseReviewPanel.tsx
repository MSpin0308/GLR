import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  CheckCircle, 
  XCircle, 
  FileText, 
  Loader2, 
  Users,
  DollarSign,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Undo2,
  MessageSquare,
} from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import { RejectCaseDialog } from "./RejectCaseDialog";
import { RequestInfoDialog } from "./RequestInfoDialog";
import { BatchContractPreviewDialog } from "./BatchContractPreviewDialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BatchCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  status: string;
  has_bankruptcy_filing?: boolean;
  debtor_moved_out_of_country?: boolean;
  previously_assigned?: boolean;
  rejection_category?: string | null;
  rejection_notes?: string | null;
  organization_id?: string;
  has_client_response?: boolean; // Track if client has responded to info request
}

interface BatchInfo {
  id: string;
  batch_name: string | null;
  submitted_at: string | null;
  batch_status: string | null;
  cases_approved: number;
  cases_rejected: number;
  contract_generated_at: string | null;
  contract_document_id: string | null;
}

// Track pending actions before final submission
interface PendingAction {
  type: 'approve' | 'reject' | 'info_needed';
  rejectionCategory?: string;
  rejectionNotes?: string;
  infoRequest?: string;
}

interface BatchCaseReviewPanelProps {
  batchId: string;
  currentCaseId: string;
  onCaseApproved?: (caseId: string) => void;
  onCaseRejected?: (caseId: string) => void;
  onBatchContractGenerated?: () => void;
  onSwitchCase?: (caseId: string) => void;
}

export function BatchCaseReviewPanel({
  batchId,
  currentCaseId,
  onCaseApproved,
  onCaseRejected,
  onBatchContractGenerated,
  onSwitchCase,
}: BatchCaseReviewPanelProps) {
  const [loading, setLoading] = useState(true);
  const [batchInfo, setBatchInfo] = useState<BatchInfo | null>(null);
  const [cases, setCases] = useState<BatchCase[]>([]);
  const [isOpen, setIsOpen] = useState(true);
  const [processingCaseId, setProcessingCaseId] = useState<string | null>(null);
  
  // Dialogs
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectingCase, setRejectingCase] = useState<BatchCase | null>(null);
  const [infoDialogOpen, setInfoDialogOpen] = useState(false);
  const [infoRequestCase, setInfoRequestCase] = useState<BatchCase | null>(null);
  
  // Contract generation state
  const [generating, setGenerating] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [generatedDocumentUrl, setGeneratedDocumentUrl] = useState<string | null>(null);
  const [generatedDocumentId, setGeneratedDocumentId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (batchId) {
      fetchBatchData();
    }
  }, [batchId]);

  const fetchBatchData = async () => {
    setLoading(true);
    try {
      // Fetch batch info
      const { data: batch, error: batchError } = await supabase
        .from("case_batches")
        .select("id, batch_name, submitted_at, batch_status, cases_approved, cases_rejected, contract_generated_at, contract_document_id")
        .eq("id", batchId)
        .single();

      if (batchError) throw batchError;
      setBatchInfo(batch);

      // Fetch all cases in batch
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select("id, case_number, debtor_name, original_judgment_amount, judgment_date, judgment_state, status, has_bankruptcy_filing, debtor_moved_out_of_country, previously_assigned, rejection_category, rejection_notes, organization_id")
        .eq("batch_id", batchId)
        .order("created_at", { ascending: true });

      if (casesError) throw casesError;
      
      // Check for client responses on pending_info cases
      const pendingInfoCaseIds = casesData?.filter(c => c.status === "pending_info").map(c => c.id) || [];
      let casesWithResponses: string[] = [];
      
      if (pendingInfoCaseIds.length > 0) {
        // Get the last staff comment for each case and check if there's a newer client comment
        const { data: comments } = await supabase
          .from("case_comments")
          .select("case_id, user_id, is_internal, created_at")
          .in("case_id", pendingInfoCaseIds)
          .order("created_at", { ascending: false });
        
        if (comments) {
          // Group by case_id and check if the most recent non-internal comment is from a client
          const caseCommentMap = new Map<string, { hasClientResponse: boolean }>();
          
          for (const comment of comments) {
            if (!caseCommentMap.has(comment.case_id)) {
              // Most recent comment - if it's not internal, it's a client response
              caseCommentMap.set(comment.case_id, { hasClientResponse: !comment.is_internal });
            }
          }
          
          casesWithResponses = Array.from(caseCommentMap.entries())
            .filter(([_, v]) => v.hasClientResponse)
            .map(([k]) => k);
        }
      }

      // Merge response info with cases
      const casesWithResponseFlags = casesData?.map(c => ({
        ...c,
        has_client_response: casesWithResponses.includes(c.id)
      })) || [];
      
      setCases(casesWithResponseFlags);
    } catch (error) {
      console.error("Error fetching batch data:", error);
      toast.error("Failed to load batch information");
    } finally {
      setLoading(false);
    }
  };

  // Handle single case approval
  const handleApproveSingle = async (caseItem: BatchCase) => {
    setProcessingCaseId(caseItem.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Use batch_approved status to keep case in batch panel until contract is generated
      await supabase
        .from("cases")
        .update({
          status: "batch_approved",
          approved_at: new Date().toISOString(),
          assigned_staff_id: user.id,
        })
        .eq("id", caseItem.id);

      // Update batch counts
      await supabase
        .from("case_batches")
        .update({
          cases_approved: (batchInfo?.cases_approved || 0) + 1,
        })
        .eq("id", batchId);

      toast.success(`Case ${caseItem.case_number} approved`);
      onCaseApproved?.(caseItem.id);
      fetchBatchData();
    } catch (error: any) {
      console.error("Error approving case:", error);
      toast.error(error.message || "Failed to approve case");
    } finally {
      setProcessingCaseId(null);
    }
  };

  // Open reject dialog for single case
  const openRejectDialog = (caseItem: BatchCase) => {
    setRejectingCase(caseItem);
    setRejectDialogOpen(true);
  };

  // Handle single case rejection with category and notes
  const handleRejectSingle = async (category: string, notes: string) => {
    if (!rejectingCase) return;

    setProcessingCaseId(rejectingCase.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      await supabase
        .from("cases")
        .update({
          status: "rejected",
          rejected_by: user.id,
          rejection_date: new Date().toISOString(),
          rejection_category: category,
          rejection_notes: notes,
        })
        .eq("id", rejectingCase.id);

      // Create a comment visible to the client
      if (notes) {
        await supabase.from("case_comments").insert({
          case_id: rejectingCase.id,
          user_id: user.id,
          comment_text: `Case rejected: ${notes}`,
          is_internal: false,
        });
      }

      // Update batch counts
      await supabase
        .from("case_batches")
        .update({
          cases_rejected: (batchInfo?.cases_rejected || 0) + 1,
        })
        .eq("id", batchId);

      toast.success(`Case ${rejectingCase.case_number} rejected`);
      onCaseRejected?.(rejectingCase.id);
      setRejectDialogOpen(false);
      setRejectingCase(null);
      fetchBatchData();
    } catch (error: any) {
      console.error("Error rejecting case:", error);
      toast.error(error.message || "Failed to reject case");
    } finally {
      setProcessingCaseId(null);
    }
  };

  // Open info request dialog
  const openInfoDialog = (caseItem: BatchCase) => {
    setInfoRequestCase(caseItem);
    setInfoDialogOpen(true);
  };

  // Handle request for more information
  const handleRequestInfo = async (message: string) => {
    if (!infoRequestCase) return;

    setProcessingCaseId(infoRequestCase.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update case status to indicate info is needed
      await supabase
        .from("cases")
        .update({
          status: "pending_info",
          screening_notes: message,
        })
        .eq("id", infoRequestCase.id);

      // Create a comment visible to the client
      await supabase.from("case_comments").insert({
        case_id: infoRequestCase.id,
        user_id: user.id,
        comment_text: `Additional information requested:\n\n${message}`,
        is_internal: false,
      });

      toast.success(`Information request sent for case ${infoRequestCase.case_number}`);
      setInfoDialogOpen(false);
      setInfoRequestCase(null);
      fetchBatchData();
    } catch (error: any) {
      console.error("Error requesting info:", error);
      toast.error(error.message || "Failed to send request");
    } finally {
      setProcessingCaseId(null);
    }
  };

  // Undo an action (reset case back to pending_review)
  const handleUndoAction = async (caseItem: BatchCase) => {
    setProcessingCaseId(caseItem.id);
    try {
      const wasApproved = caseItem.status === "contract_review";
      const wasRejected = caseItem.status === "rejected";

      await supabase
        .from("cases")
        .update({
          status: "pending_review",
          approved_at: null,
          rejected_by: null,
          rejection_date: null,
          rejection_category: null,
          rejection_notes: null,
          screening_notes: null,
        })
        .eq("id", caseItem.id);

      // Update batch counts
      if (wasApproved && batchInfo) {
        await supabase
          .from("case_batches")
          .update({ cases_approved: Math.max(0, (batchInfo.cases_approved || 0) - 1) })
          .eq("id", batchId);
      } else if (wasRejected && batchInfo) {
        await supabase
          .from("case_batches")
          .update({ cases_rejected: Math.max(0, (batchInfo.cases_rejected || 0) - 1) })
          .eq("id", batchId);
      }

      toast.success(`Case ${caseItem.case_number} reset to pending`);
      fetchBatchData();
    } catch (error: any) {
      console.error("Error undoing action:", error);
      toast.error(error.message || "Failed to undo action");
    } finally {
      setProcessingCaseId(null);
    }
  };

  // Generate batch contract
  const handleGenerateBatchContract = async () => {
    if (approvedCases.length === 0) {
      toast.error("No approved cases to generate contract for");
      return;
    }
    
    setGenerating(true);
    try {
      const approvedCaseIds = approvedCases.map(c => c.id);
      const orgId = approvedCases[0].organization_id;
      
      // Find appropriate batch contract template
      let templateId: string | null = null;
      
      const { data: batchTemplate } = await supabase
        .from("document_templates")
        .select("id, name")
        .eq("document_type", "multi_contingency_contract")
        .eq("is_active", true)
        .maybeSingle();
      
      if (batchTemplate) {
        templateId = batchTemplate.id;
      } else {
        // Try fallback to assignment_of_judgment template
        const { data: fallbackTemplate } = await supabase
          .from("document_templates")
          .select("id, name")
          .eq("document_type", "assignment_of_judgment")
          .eq("is_active", true)
          .maybeSingle();
        
        if (fallbackTemplate) {
          templateId = fallbackTemplate.id;
          toast.warning("Using assignment template. For better batch results, create a multi-case contract template.");
        }
      }
      
      if (!templateId) {
        throw new Error("No contract template found. Please configure a contract template first.");
      }
      
      // Call generate-document edge function with multiple case IDs
      const { data, error } = await supabase.functions.invoke("generate-document", {
        body: {
          template_id: templateId,
          case_ids: approvedCaseIds,
          document_type: "batch_contract",
        }
      });
      
      if (error) throw error;
      
      // Edge function returns file_path and document_id directly
      if (!data?.file_path) {
        throw new Error("Document generation failed - no file path returned");
      }
      
      // Get the document URL
      const { data: urlData } = await supabase.storage
        .from("documents")
        .createSignedUrl(data.file_path, 3600); // 1 hour expiry
      
      setGeneratedDocumentId(data.document_id);
      setGeneratedDocumentUrl(urlData?.signedUrl || null);
      setPreviewDialogOpen(true);
      
      toast.success("Contract generated! Please review before sending.");
    } catch (error: any) {
      console.error("Error generating batch contract:", error);
      toast.error(error.message || "Failed to generate contract");
    } finally {
      setGenerating(false);
    }
  };

  // Confirm and send contract to client
  const handleConfirmSendContract = async () => {
    if (!generatedDocumentId) return;
    
    setSending(true);
    try {
      const approvedCaseIds = approvedCases.map(c => c.id);
      
      // Update all approved cases to contract_pending
      await supabase
        .from("cases")
        .update({ status: "contract_pending" })
        .in("id", approvedCaseIds);
      
      // Update batch with contract info
      await supabase
        .from("case_batches")
        .update({
          contract_generated_at: new Date().toISOString(),
          contract_document_id: generatedDocumentId,
          batch_status: "contract_sent",
        })
        .eq("id", batchId);
      
      // Create activity log for each case
      const { data: { user } } = await supabase.auth.getUser();
      const activities = approvedCaseIds.map(caseId => ({
        case_id: caseId,
        activity_type: "ContractGenerated",
        description: "Batch contract generated and sent to client",
        performed_by: user?.id,
        performed_at: new Date().toISOString(),
      }));
      
      await supabase.from("case_activities").insert(activities);
      
      toast.success("Contract sent to client successfully!");
      setPreviewDialogOpen(false);
      setGeneratedDocumentId(null);
      setGeneratedDocumentUrl(null);
      onBatchContractGenerated?.();
      fetchBatchData();
    } catch (error: any) {
      console.error("Error sending contract:", error);
      toast.error(error.message || "Failed to send contract");
    } finally {
      setSending(false);
    }
  };

  const handleRowClick = (caseItem: BatchCase, e: React.MouseEvent) => {
    // Don't switch if clicking on action buttons
    if ((e.target as HTMLElement).closest('button')) return;
    onSwitchCase?.(caseItem.id);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending_review":
        return <Badge variant="outline">Pending</Badge>;
      case "pending_info":
        return <Badge className="bg-amber-100 text-amber-800">Info Needed</Badge>;
      case "batch_approved":
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case "contract_review":
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case "contract_pending":
        return <Badge className="bg-green-100 text-green-800">Contract Pending</Badge>;
      case "contract_signed":
        return <Badge className="bg-green-600 text-white">Signed</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getRedFlags = (c: BatchCase) => {
    const flags = [];
    if (c.has_bankruptcy_filing) flags.push("Bankruptcy");
    if (c.debtor_moved_out_of_country) flags.push("Out of Country");
    if (c.previously_assigned) flags.push("Previously Assigned");
    return flags;
  };

  // Calculate current case index for navigation
  const currentIndex = cases.findIndex(c => c.id === currentCaseId);
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < cases.length - 1;

  const goToPrevCase = () => {
    if (canGoPrev) {
      onSwitchCase?.(cases[currentIndex - 1].id);
    }
  };

  const goToNextCase = () => {
    if (canGoNext) {
      onSwitchCase?.(cases[currentIndex + 1].id);
    }
  };

  const pendingCases = cases.filter(c => c.status === "pending_review");
  const pendingInfoCases = cases.filter(c => c.status === "pending_info");
  const approvedCases = cases.filter(c => c.status === "batch_approved" || c.status === "contract_review" || c.status === "contract_pending");
  const rejectedCases = cases.filter(c => c.status === "rejected" || c.status === "withdrawn");
  const totalValue = cases.reduce((sum, c) => sum + c.original_judgment_amount, 0);
  const approvedValue = approvedCases.reduce((sum, c) => sum + c.original_judgment_amount, 0);

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-primary/20">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">
                    Batch Review: {batchInfo?.batch_name || `Batch ${batchId.slice(0, 8)}`}
                  </CardTitle>
                  <CardDescription>
                    {cases.length} cases • Total value: ${totalValue.toLocaleString()}
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Batch navigation */}
                {onSwitchCase && cases.length > 1 && (
                  <div className="flex items-center gap-1 mr-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={goToPrevCase}
                      disabled={!canGoPrev}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground px-2">
                      {currentIndex + 1} of {cases.length}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={goToNextCase}
                      disabled={!canGoNext}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm">
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </CollapsibleTrigger>
              </div>
            </div>

            {/* Summary badges */}
            <div className="flex gap-2 mt-3 flex-wrap">
              <Badge variant="outline" className="gap-1">
                <span className="text-yellow-600">{pendingCases.length}</span> Pending
              </Badge>
              {pendingInfoCases.length > 0 && (
                <Badge variant="outline" className="gap-1">
                  <span className="text-amber-600">{pendingInfoCases.length}</span> Info Needed
                </Badge>
              )}
              <Badge variant="outline" className="gap-1">
                <span className="text-green-600">{approvedCases.length}</span> Approved
              </Badge>
              <Badge variant="outline" className="gap-1">
                <span className="text-red-600">{rejectedCases.length}</span> Rejected
              </Badge>
              {approvedCases.length > 0 && (
                <Badge className="bg-green-100 text-green-800 gap-1">
                  <DollarSign className="h-3 w-3" />
                  ${approvedValue.toLocaleString()} approved
                </Badge>
              )}
            </div>
          </CardHeader>

          <CollapsibleContent>
            <CardContent className="pt-0">
              <Separator className="mb-4" />

              {/* Cases table with individual actions */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case #</TableHead>
                      <TableHead>Debtor</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cases.map((c) => {
                      const flags = getRedFlags(c);
                      const isCurrentCase = c.id === currentCaseId;
                      const isPending = c.status === "pending_review";
                      const isInfoNeeded = c.status === "pending_info";
                      const isApproved = c.status === "contract_review" || c.status === "contract_pending";
                      const isRejected = c.status === "rejected";
                      const isProcessing = processingCaseId === c.id;
                      const canUndo = (isApproved || isRejected || isInfoNeeded) && !batchInfo?.contract_generated_at;

                      return (
                        <TableRow 
                          key={c.id} 
                          className={`${isCurrentCase ? "bg-primary/5" : ""} ${isInfoNeeded && c.has_client_response ? "bg-amber-50" : ""} ${onSwitchCase ? "cursor-pointer hover:bg-muted/50" : ""}`}
                          onClick={(e) => handleRowClick(c, e)}
                        >
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {c.case_number}
                              {isCurrentCase && (
                                <Badge variant="outline" className="text-xs">Viewing</Badge>
                              )}
                              {flags.length > 0 && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Badge variant="destructive" className="text-xs">
                                        {flags.length} flag{flags.length > 1 ? 's' : ''}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      {flags.join(", ")}
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{c.debtor_name}</TableCell>
                          <TableCell>${c.original_judgment_amount.toLocaleString()}</TableCell>
                          <TableCell>{c.judgment_state}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getStatusBadge(c.status)}
                              {isInfoNeeded && c.has_client_response && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Badge className="bg-blue-100 text-blue-800 text-xs gap-1">
                                        <MessageSquare className="h-3 w-3" />
                                        Response
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>Client has responded - review comments</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Pending cases: Show approve/reject/info buttons */}
                              {isPending && (
                                <>
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                                          onClick={() => handleApproveSingle(c)}
                                          disabled={isProcessing}
                                        >
                                          {isProcessing ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                          ) : (
                                            <CheckCircle className="h-4 w-4" />
                                          )}
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Approve</TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                          onClick={() => openRejectDialog(c)}
                                          disabled={isProcessing}
                                        >
                                          <XCircle className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Reject</TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                          onClick={() => openInfoDialog(c)}
                                          disabled={isProcessing}
                                        >
                                          <HelpCircle className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Request Info</TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                </>
                              )}

                              {/* Already actioned: Show undo button */}
                              {canUndo && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                        onClick={() => handleUndoAction(c)}
                                        disabled={isProcessing}
                                      >
                                        {isProcessing ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Undo2 className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Undo - Reset to Pending</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}

                              {/* View button for all cases */}
                              {onSwitchCase && !isCurrentCase && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => onSwitchCase(c.id)}
                                      >
                                        <Eye className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>View Case Details</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Generate contract button - show when no pending cases AND at least one approved */}
              {pendingCases.length === 0 && approvedCases.length > 0 && !batchInfo?.contract_generated_at && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-green-800">
                        {pendingInfoCases.length === 0 
                          ? "All cases reviewed! Ready to generate batch contract."
                          : `Ready to generate contract for approved cases.`}
                      </p>
                      <p className="text-sm text-green-600">
                        {approvedCases.length} approved case{approvedCases.length !== 1 ? 's' : ''} totaling ${approvedValue.toLocaleString()}
                        {pendingInfoCases.length > 0 && (
                          <span className="text-amber-600 ml-2">
                            ({pendingInfoCases.length} case{pendingInfoCases.length !== 1 ? 's' : ''} still awaiting info)
                          </span>
                        )}
                      </p>
                    </div>
                    <Button onClick={handleGenerateBatchContract} disabled={generating}>
                      {generating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4 mr-2" />
                          Generate Batch Contract
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {/* Info needed message - show only when there are still pending cases to review */}
              {pendingInfoCases.length > 0 && pendingCases.length > 0 && (
                <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-amber-800">
                    <strong>{pendingInfoCases.length} case{pendingInfoCases.length !== 1 ? 's' : ''}</strong> awaiting additional information from the client.
                  </p>
                </div>
              )}

              {batchInfo?.contract_generated_at && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 text-blue-800">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">
                      Batch contract generated on {new Date(batchInfo.contract_generated_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* Reject Case Dialog */}
      <RejectCaseDialog
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        caseNumber={rejectingCase?.case_number || ""}
        onReject={handleRejectSingle}
        processing={!!processingCaseId}
      />

      {/* Request Info Dialog */}
      <RequestInfoDialog
        open={infoDialogOpen}
        onOpenChange={setInfoDialogOpen}
        caseNumber={infoRequestCase?.case_number || ""}
        onRequestInfo={handleRequestInfo}
        processing={!!processingCaseId}
      />

      {/* Contract Preview Dialog */}
      <BatchContractPreviewDialog
        open={previewDialogOpen}
        onOpenChange={setPreviewDialogOpen}
        documentUrl={generatedDocumentUrl}
        documentName={`Batch_Contract_${batchInfo?.batch_name || batchId.slice(0, 8)}.docx`}
        approvedCount={approvedCases.length}
        totalValue={approvedValue}
        onConfirmSend={handleConfirmSendContract}
        sending={sending}
      />
    </>
  );
}
