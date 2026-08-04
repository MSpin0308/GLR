import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import {
  XCircle,
  RotateCcw,
  Archive,
  AlertTriangle,
  FileText,
  Download,
  User,
  Building2,
  DollarSign,
  MapPin,
  Calendar,
  ChevronDown,
  ChevronUp,
  History,
  Ban,
  CheckCircle2,
} from "lucide-react";
import { getRejectionLabel } from "./RejectCaseDialog";

const FINAL_REJECTION_REASONS = [
  { value: "bankruptcy_filed", label: "Bankruptcy Filed" },
  { value: "debtor_deceased", label: "Debtor Deceased" },
  { value: "statute_expired", label: "Statute of Limitations Expired" },
  { value: "fraud_detected", label: "Fraud Detected" },
  { value: "unenforceable_judgment", label: "Unenforceable Judgment" },
  { value: "debtor_out_of_country", label: "Debtor Out of Country" },
  { value: "max_resubmissions", label: "Maximum Resubmissions Reached" },
  { value: "other", label: "Other" },
];

interface CaseDetails {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_first_name: string | null;
  debtor_last_name: string | null;
  debtor_ssn_last4: string | null;
  debtor_address_line1: string | null;
  debtor_city: string | null;
  debtor_state: string | null;
  debtor_zip_code: string | null;
  debtor_phone: string | null;
  debtor_email: string | null;
  employer_name: string | null;
  employer_address: string | null;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  court_name: string | null;
  court_case_number: string | null;
  rejection_category: string | null;
  rejection_notes: string | null;
  rejection_client_message: string | null;
  rejection_internal_notes: string | null;
  rejection_date: string | null;
  rejected_by: string | null;
  resubmission_count: number | null;
  last_resubmitted_at: string | null;
  was_previously_rejected: boolean | null;
  previous_rejection_category: string | null;
  previous_rejection_notes: string | null;
  previous_rejection_date: string | null;
  is_final_rejection: boolean | null;
  final_rejection_reason: string | null;
  final_rejection_date: string | null;
  final_rejection_internal_notes: string | null;
  organization: {
    id: string;
    name: string;
    contact_email: string;
  } | null;
  rejector?: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface Resubmission {
  id: string;
  case_id: string;
  new_info_summary: string | null;
  notes: string | null;
  submitted_at: string;
  submitted_by: string | null;
  review_outcome: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  document_ids: string[] | null;
  submitter?: {
    first_name: string | null;
    last_name: string | null;
  } | null;
  documents?: {
    id: string;
    file_name: string;
    file_size: number;
    file_path: string;
  }[];
}

interface Document {
  id: string;
  file_name: string;
  file_size: number;
  file_path: string;
  document_type: string;
  created_at: string;
}

interface RejectedCaseDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string | null;
  onApprove?: () => void;
  onArchive?: () => void;
  onFinalReject?: () => void;
}

export function RejectedCaseDetailSheet({
  open,
  onOpenChange,
  caseId,
  onApprove,
  onArchive,
  onFinalReject,
}: RejectedCaseDetailSheetProps) {
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [resubmissions, setResubmissions] = useState<Resubmission[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [showFinalRejectDialog, setShowFinalRejectDialog] = useState(false);
  const [finalRejectReason, setFinalRejectReason] = useState("");
  const [finalRejectNotes, setFinalRejectNotes] = useState("");
  const [historyOpen, setHistoryOpen] = useState(true);

  useEffect(() => {
    if (open && caseId) {
      fetchCaseDetails();
    }
  }, [open, caseId]);

  const fetchCaseDetails = async () => {
    if (!caseId) return;
    setLoading(true);

    try {
      // Fetch case details
      const { data: caseData, error: caseError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          debtor_first_name,
          debtor_last_name,
          debtor_ssn_last4,
          debtor_address_line1,
          debtor_city,
          debtor_state,
          debtor_zip_code,
          debtor_phone,
          debtor_email,
          employer_name,
          employer_address,
          original_judgment_amount,
          judgment_date,
          judgment_state,
          court_name,
          court_case_number,
          rejection_category,
          rejection_notes,
          rejection_client_message,
          rejection_internal_notes,
          rejection_date,
          rejected_by,
          resubmission_count,
          last_resubmitted_at,
          was_previously_rejected,
          previous_rejection_category,
          previous_rejection_notes,
          previous_rejection_date,
          is_final_rejection,
          final_rejection_reason,
          final_rejection_date,
          final_rejection_internal_notes,
          organizations(id, name, contact_email)
        `)
        .eq("id", caseId)
        .single();

      if (caseError) throw caseError;

      // Fetch rejector info if available
      let rejectorInfo = null;
      if (caseData.rejected_by) {
        const { data: rejector } = await supabase
          .from("profiles")
          .select("first_name, last_name")
          .eq("id", caseData.rejected_by)
          .single();
        rejectorInfo = rejector;
      }

      setCaseDetails({
        ...caseData,
        organization: caseData.organizations,
        rejector: rejectorInfo,
      } as CaseDetails);

      // Fetch resubmissions
      const { data: resubData } = await supabase
        .from("case_resubmissions")
        .select("*")
        .eq("case_id", caseId)
        .order("submitted_at", { ascending: false });

      // Enrich resubmissions with submitter info and documents
      const enrichedResubs: Resubmission[] = [];
      for (const resub of resubData || []) {
        let submitter = null;
        if (resub.submitted_by) {
          const { data: submitterData } = await supabase
            .from("profiles")
            .select("first_name, last_name")
            .eq("id", resub.submitted_by)
            .single();
          submitter = submitterData;
        }

        let docs: Document[] = [];
        if (resub.document_ids && resub.document_ids.length > 0) {
          const { data: docsData } = await supabase
            .from("documents")
            .select("id, file_name, file_size, file_path")
            .in("id", resub.document_ids);
          docs = docsData as Document[] || [];
        }

        enrichedResubs.push({
          ...resub,
          submitter,
          documents: docs,
        });
      }
      setResubmissions(enrichedResubs);

      // Fetch case documents
      const { data: docsData } = await supabase
        .from("documents")
        .select("id, file_name, file_size, file_path, document_type, created_at")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });

      setDocuments(docsData as Document[] || []);
    } catch (error) {
      console.error("Error fetching case details:", error);
      toast.error("Failed to load case details");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDocument = async (doc: { file_path: string; file_name: string }) => {
    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .download(doc.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.file_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading document:", error);
      toast.error("Failed to download document");
    }
  };

  const handleRestore = async () => {
    if (!caseDetails) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Restore to pending_review, preserving rejection history
      await supabase
        .from("cases")
        .update({
          status: "pending_review",
          was_previously_rejected: true,
          previous_rejection_category: caseDetails.rejection_category,
          previous_rejection_notes: caseDetails.rejection_notes,
          previous_rejection_date: caseDetails.rejection_date,
          rejection_category: null,
          rejection_notes: null,
          rejection_date: null,
          rejected_by: null,
        })
        .eq("id", caseDetails.id);

      // Mark pending resubmissions as approved
      await supabase
        .from("case_resubmissions")
        .update({
          review_outcome: "approved",
          reviewed_at: new Date().toISOString(),
          reviewed_by: user?.id,
        })
        .eq("case_id", caseDetails.id)
        .is("reviewed_at", null);

      toast.success(`Case ${caseDetails.case_number} restored to review queue`);
      setShowRestoreDialog(false);
      onOpenChange(false);
      onApprove?.();
    } catch (error: any) {
      console.error("Error restoring case:", error);
      toast.error(`Failed to restore: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleArchive = async () => {
    if (!caseDetails) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from("cases")
        .update({
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_by: user?.id,
          archived_from_status: "rejected",
          archived_reason: "rejected_permanent",
        })
        .eq("id", caseDetails.id);

      toast.success(`Case ${caseDetails.case_number} archived`);
      setShowArchiveDialog(false);
      onOpenChange(false);
      onArchive?.();
    } catch (error: any) {
      console.error("Error archiving case:", error);
      toast.error(`Failed to archive: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleFinalReject = async () => {
    if (!caseDetails || !finalRejectReason) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase
        .from("cases")
        .update({
          is_final_rejection: true,
          final_rejection_reason: finalRejectReason,
          final_rejection_date: new Date().toISOString(),
          final_rejection_by: user?.id,
          // Also update rejection notes with final reason
          rejection_notes: caseDetails.rejection_notes
            ? `${caseDetails.rejection_notes}\n\n--- FINAL REJECTION ---\n${getFinalRejectLabel(finalRejectReason)}${finalRejectNotes ? `: ${finalRejectNotes}` : ""}`
            : `--- FINAL REJECTION ---\n${getFinalRejectLabel(finalRejectReason)}${finalRejectNotes ? `: ${finalRejectNotes}` : ""}`,
        })
        .eq("id", caseDetails.id);

      toast.success(`Case ${caseDetails.case_number} marked as final rejection`);
      setShowFinalRejectDialog(false);
      onOpenChange(false);
      onFinalReject?.();
    } catch (error: any) {
      console.error("Error marking final rejection:", error);
      toast.error(`Failed to mark final rejection: ${error.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const getFinalRejectLabel = (value: string) => {
    return FINAL_REJECTION_REASONS.find(r => r.value === value)?.label || value;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getCategoryBadgeColor = (category: string | null) => {
    const colorMap: Record<string, string> = {
      incomplete_documentation: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
      judgment_too_old: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
      unsupported_state: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
      bankruptcy_filing: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      debtor_deceased: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
      debtor_out_of_country: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
      low_judgment_amount: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
      previously_assigned: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
      duplicate_case: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
      insufficient_debtor_info: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
      other: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
    };
    return colorMap[category || ""] || "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
  };

  if (!open) return null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-hidden flex flex-col">
          <SheetHeader className="pb-4">
            <SheetTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              Rejected Case Details
            </SheetTitle>
            <SheetDescription>
              Review rejection details, resubmissions, and take action
            </SheetDescription>
          </SheetHeader>

          {loading ? (
            <div className="space-y-4 p-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : !caseDetails ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">Case not found</p>
            </div>
          ) : (
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-6 pb-6">
                {/* Final Rejection Warning */}
                {caseDetails.is_final_rejection && (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Ban className="h-5 w-5 text-destructive mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-destructive">Final Rejection</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          This case has been permanently rejected and cannot be resubmitted.
                        </p>
                        <p className="text-sm font-medium mt-2">
                          Reason: {getFinalRejectLabel(caseDetails.final_rejection_reason || "")}
                        </p>
                        {caseDetails.final_rejection_date && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(caseDetails.final_rejection_date), "PPpp")}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Case Header */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-mono">
                          {caseDetails.case_number}
                        </CardTitle>
                        <p className="text-muted-foreground mt-1">
                          {caseDetails.debtor_name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">
                          ${caseDetails.original_judgment_amount.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Judgment: {format(new Date(caseDetails.judgment_date), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{caseDetails.organization?.name || "Unknown"}</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Current Rejection Info */}
                <Card className="border-destructive/30 bg-destructive/5">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      Rejection Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Reason</p>
                      <Badge className={getCategoryBadgeColor(caseDetails.rejection_category)}>
                        {getRejectionLabel(caseDetails.rejection_category || "unknown")}
                      </Badge>
                    </div>

                    {/* Client-Facing Message */}
                    {(caseDetails.rejection_client_message || caseDetails.rejection_notes) && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-1 flex items-center gap-1">
                          <User className="h-3 w-3" /> Message to Client
                        </p>
                        <p className="text-sm bg-background rounded p-3">
                          {caseDetails.rejection_client_message || caseDetails.rejection_notes}
                        </p>
                      </div>
                    )}

                    {/* Internal Staff Notes */}
                    {caseDetails.rejection_internal_notes && (
                      <div>
                        <p className="text-sm text-amber-600 dark:text-amber-400 mb-1 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Internal Notes (Staff Only)
                        </p>
                        <p className="text-sm bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded p-3 text-amber-800 dark:text-amber-200">
                          {caseDetails.rejection_internal_notes}
                        </p>
                      </div>
                    )}

                    {/* Final Rejection Internal Notes */}
                    {caseDetails.is_final_rejection && caseDetails.final_rejection_internal_notes && (
                      <div>
                        <p className="text-sm text-destructive mb-1 flex items-center gap-1">
                          <Ban className="h-3 w-3" /> Final Rejection Notes (Staff Only)
                        </p>
                        <p className="text-sm bg-destructive/10 border border-destructive/30 rounded p-3">
                          {caseDetails.final_rejection_internal_notes}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {caseDetails.rejection_date
                          ? formatDistanceToNow(new Date(caseDetails.rejection_date), { addSuffix: true })
                          : "Unknown"}
                      </div>
                      {caseDetails.rejector && (
                        <div className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          {caseDetails.rejector.first_name} {caseDetails.rejector.last_name}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Tabs for Details */}
                <Tabs defaultValue="resubmissions" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="resubmissions" className="relative">
                      Resubmissions
                      {resubmissions.length > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                          {resubmissions.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="debtor">Debtor Info</TabsTrigger>
                    <TabsTrigger value="documents">
                      Documents
                      {documents.length > 0 && (
                        <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                          {documents.length}
                        </Badge>
                      )}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="resubmissions" className="mt-4 space-y-4">
                    {resubmissions.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <History className="h-10 w-10 mx-auto mb-2 opacity-50" />
                        <p>No resubmissions yet</p>
                        <p className="text-sm">Client has not requested a re-review</p>
                      </div>
                    ) : (
                      resubmissions.map((resub, index) => (
                        <Card key={resub.id} className={
                          resub.review_outcome === null
                            ? "border-amber-500/50 bg-amber-50/50 dark:bg-amber-900/10"
                            : resub.review_outcome === "approved"
                            ? "border-green-500/50"
                            : ""
                        }>
                          <CardHeader className="pb-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant={
                                    resub.review_outcome === null
                                      ? "default"
                                      : resub.review_outcome === "approved"
                                      ? "secondary"
                                      : "outline"
                                  }
                                  className={
                                    resub.review_outcome === null
                                      ? "bg-amber-500"
                                      : resub.review_outcome === "approved"
                                      ? "bg-green-500 text-white"
                                      : ""
                                  }
                                >
                                  {resub.review_outcome === null
                                    ? "Pending Review"
                                    : resub.review_outcome === "approved"
                                    ? "Approved"
                                    : "Rejected"}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  Attempt #{resubmissions.length - index}
                                </span>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(resub.submitted_at), "MMM d, yyyy 'at' h:mm a")}
                              </span>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {resub.submitter && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <User className="h-3.5 w-3.5" />
                                Submitted by {resub.submitter.first_name} {resub.submitter.last_name}
                              </div>
                            )}

                            {resub.new_info_summary && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">
                                  New Information
                                </p>
                                <p className="text-sm bg-background rounded p-2">
                                  {resub.new_info_summary}
                                </p>
                              </div>
                            )}

                            {resub.notes && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">
                                  Additional Notes
                                </p>
                                <p className="text-sm bg-background rounded p-2">
                                  {resub.notes}
                                </p>
                              </div>
                            )}

                            {resub.documents && resub.documents.length > 0 && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">
                                  Uploaded Documents
                                </p>
                                <div className="space-y-1">
                                  {resub.documents.map((doc) => (
                                    <div
                                      key={doc.id}
                                      className="flex items-center justify-between p-2 bg-background rounded text-sm"
                                    >
                                      <div className="flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-muted-foreground" />
                                        <span className="truncate max-w-[200px]">{doc.file_name}</span>
                                        <span className="text-xs text-muted-foreground">
                                          ({formatFileSize(doc.file_size)})
                                        </span>
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleDownloadDocument(doc)}
                                      >
                                        <Download className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {resub.review_notes && (
                              <div className="mt-2 pt-2 border-t">
                                <p className="text-xs font-medium text-muted-foreground mb-1">
                                  Review Notes
                                </p>
                                <p className="text-sm">{resub.review_notes}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="debtor" className="mt-4">
                    <Card>
                      <CardContent className="pt-6 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Full Name</p>
                            <p className="font-medium">{caseDetails.debtor_name}</p>
                          </div>
                          {caseDetails.debtor_ssn_last4 && (
                            <div>
                              <p className="text-xs text-muted-foreground">SSN (Last 4)</p>
                              <p className="font-medium font-mono">***-**-{caseDetails.debtor_ssn_last4}</p>
                            </div>
                          )}
                        </div>

                        <Separator />

                        {caseDetails.debtor_address_line1 && (
                          <div>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> Address
                            </p>
                            <p className="font-medium">{caseDetails.debtor_address_line1}</p>
                            <p className="text-sm text-muted-foreground">
                              {caseDetails.debtor_city}, {caseDetails.debtor_state} {caseDetails.debtor_zip_code}
                            </p>
                          </div>
                        )}

                        {(caseDetails.debtor_phone || caseDetails.debtor_email) && (
                          <>
                            <Separator />
                            <div className="grid grid-cols-2 gap-4">
                              {caseDetails.debtor_phone && (
                                <div>
                                  <p className="text-xs text-muted-foreground">Phone</p>
                                  <p className="font-medium">{caseDetails.debtor_phone}</p>
                                </div>
                              )}
                              {caseDetails.debtor_email && (
                                <div>
                                  <p className="text-xs text-muted-foreground">Email</p>
                                  <p className="font-medium">{caseDetails.debtor_email}</p>
                                </div>
                              )}
                            </div>
                          </>
                        )}

                        {caseDetails.employer_name && (
                          <>
                            <Separator />
                            <div>
                              <p className="text-xs text-muted-foreground flex items-center gap-1">
                                <Building2 className="h-3 w-3" /> Employer
                              </p>
                              <p className="font-medium">{caseDetails.employer_name}</p>
                              {caseDetails.employer_address && (
                                <p className="text-sm text-muted-foreground">{caseDetails.employer_address}</p>
                              )}
                            </div>
                          </>
                        )}

                        <Separator />

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Court</p>
                            <p className="font-medium">{caseDetails.court_name || "Not specified"}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Court Case #</p>
                            <p className="font-medium font-mono">{caseDetails.court_case_number || "N/A"}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="documents" className="mt-4">
                    {documents.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileText className="h-10 w-10 mx-auto mb-2 opacity-50" />
                        <p>No documents uploaded</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between p-3 border rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <FileText className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium text-sm">{doc.file_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {doc.document_type} • {formatFileSize(doc.file_size)} •{" "}
                                  {format(new Date(doc.created_at), "MMM d, yyyy")}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadDocument(doc)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>

                {/* Previous Rejection History */}
                {caseDetails.was_previously_rejected && caseDetails.previous_rejection_category && (
                  <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
                    <Card className="border-amber-500/30">
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-base flex items-center gap-2">
                              <History className="h-4 w-4 text-amber-600" />
                              Previous Rejection
                            </CardTitle>
                            {historyOpen ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            )}
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="pt-0 space-y-3">
                          <div>
                            <p className="text-sm text-muted-foreground mb-1">Reason</p>
                            <Badge className={getCategoryBadgeColor(caseDetails.previous_rejection_category)}>
                              {getRejectionLabel(caseDetails.previous_rejection_category)}
                            </Badge>
                          </div>
                          {caseDetails.previous_rejection_notes && (
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Notes</p>
                              <p className="text-sm bg-background rounded p-2">
                                {caseDetails.previous_rejection_notes}
                              </p>
                            </div>
                          )}
                          {caseDetails.previous_rejection_date && (
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(caseDetails.previous_rejection_date), "PPpp")}
                            </p>
                          )}
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                )}

                {/* Action Buttons */}
                {!caseDetails.is_final_rejection && (
                  <div className="space-y-2 pt-4 border-t">
                    <Button
                      className="w-full"
                      onClick={() => setShowRestoreDialog(true)}
                      disabled={processing}
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore to Review Queue
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowArchiveDialog(true)}
                        disabled={processing}
                      >
                        <Archive className="h-4 w-4 mr-2" />
                        Archive
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => setShowFinalRejectDialog(true)}
                        disabled={processing}
                      >
                        <Ban className="h-4 w-4 mr-2" />
                        Final Rejection
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>

      {/* Restore Dialog */}
      <AlertDialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore Case to Review?</AlertDialogTitle>
            <AlertDialogDescription>
              This will move case {caseDetails?.case_number} back to the review queue. 
              The rejection history will be preserved for reference.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} disabled={processing}>
              {processing ? "Restoring..." : "Restore"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Archive Dialog */}
      <AlertDialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive This Case?</AlertDialogTitle>
            <AlertDialogDescription>
              This will move case {caseDetails?.case_number} to the archive.
              The client can still request a re-review unless you mark it as a final rejection.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleArchive} disabled={processing}>
              {processing ? "Archiving..." : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Final Rejection Dialog */}
      <AlertDialog open={showFinalRejectDialog} onOpenChange={setShowFinalRejectDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Ban className="h-5 w-5 text-destructive" />
              Mark as Final Rejection
            </AlertDialogTitle>
            <AlertDialogDescription>
              This is a permanent action. The client will not be able to resubmit this case,
              and the debtor will be flagged for future submissions.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Final Rejection Reason *</Label>
              <Select value={finalRejectReason} onValueChange={setFinalRejectReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a reason..." />
                </SelectTrigger>
                <SelectContent>
                  {FINAL_REJECTION_REASONS.map((reason) => (
                    <SelectItem key={reason.value} value={reason.value}>
                      {reason.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Additional Notes (Optional)</Label>
              <Textarea
                value={finalRejectNotes}
                onChange={(e) => setFinalRejectNotes(e.target.value)}
                placeholder="Any additional details..."
                rows={3}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={handleFinalReject}
              disabled={processing || !finalRejectReason}
            >
              {processing ? "Processing..." : "Confirm Final Rejection"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}