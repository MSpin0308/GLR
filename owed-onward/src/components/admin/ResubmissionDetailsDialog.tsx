import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { FileText, Download, Calendar, User, Clock, ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface ResubmissionDetails {
  id: string;
  new_info_summary: string | null;
  notes: string | null;
  submitted_at: string;
  submitted_by: string | null;
  document_ids: string[] | null;
  review_outcome: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  submitter?: {
    full_name: string | null;
    email: string | null;
  };
  documents?: Array<{
    id: string;
    file_name: string;
    file_path: string;
    file_size: number;
  }>;
}

interface ResubmissionDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  onApprove?: () => void;
  onReject?: () => void;
}

export function ResubmissionDetailsDialog({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  onApprove,
  onReject,
}: ResubmissionDetailsDialogProps) {
  const [loading, setLoading] = useState(true);
  const [resubmissions, setResubmissions] = useState<ResubmissionDetails[]>([]);

  useEffect(() => {
    if (open && caseId) {
      fetchResubmissions();
    }
  }, [open, caseId]);

  const fetchResubmissions = async () => {
    setLoading(true);
    try {
      // Fetch resubmissions for this case
      const { data: resubData, error } = await supabase
        .from("case_resubmissions")
        .select(`
          id,
          new_info_summary,
          notes,
          submitted_at,
          submitted_by,
          document_ids,
          review_outcome,
          reviewed_at,
          review_notes
        `)
        .eq("case_id", caseId)
        .order("submitted_at", { ascending: false });

      if (error) throw error;

      // Fetch submitter profiles and documents for each resubmission
      const enrichedResubmissions = await Promise.all(
        (resubData || []).map(async (resub) => {
          let submitter = undefined;
          let documents: ResubmissionDetails["documents"] = [];

          // Fetch submitter info
          if (resub.submitted_by) {
            const { data: profileData } = await supabase
              .from("profiles")
              .select("full_name, email")
              .eq("id", resub.submitted_by)
              .single();
            submitter = profileData || undefined;
          }

          // Fetch documents
          if (resub.document_ids && resub.document_ids.length > 0) {
            const { data: docData } = await supabase
              .from("documents")
              .select("id, file_name, file_path, file_size")
              .in("id", resub.document_ids);
            documents = docData || [];
          }

          return { ...resub, submitter, documents };
        })
      );

      setResubmissions(enrichedResubmissions);
    } catch (error) {
      console.error("Error fetching resubmissions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDocument = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .download(filePath);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading document:", error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const pendingResubmission = resubmissions.find((r) => !r.reviewed_at);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Re-Review Submissions</DialogTitle>
          <DialogDescription>
            Viewing resubmission requests for case {caseNumber}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : resubmissions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No resubmission requests found</p>
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {resubmissions.map((resub, index) => {
              const isPending = !resub.reviewed_at;
              
              return (
                <div
                  key={resub.id}
                  className={`rounded-lg border p-4 space-y-4 ${
                    isPending
                      ? "border-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20"
                      : "border-border"
                  }`}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={isPending ? "default" : "secondary"}
                          className={isPending ? "bg-amber-500" : ""}
                        >
                          {isPending
                            ? "Pending Review"
                            : resub.review_outcome === "approved"
                            ? "Approved"
                            : "Rejected"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Submission #{resubmissions.length - index}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(resub.submitted_at), "MMM d, yyyy h:mm a")}
                        </span>
                        {resub.submitter && (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {resub.submitter.full_name || resub.submitter.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* New Information Summary */}
                  <div>
                    <h4 className="text-sm font-medium mb-1">New Information Provided</h4>
                    <p className="text-sm bg-muted/50 p-3 rounded-md">
                      {resub.new_info_summary || "No summary provided"}
                    </p>
                  </div>

                  {/* Additional Notes */}
                  {resub.notes && (
                    <div>
                      <h4 className="text-sm font-medium mb-1">Additional Notes</h4>
                      <p className="text-sm text-muted-foreground">{resub.notes}</p>
                    </div>
                  )}

                  {/* Documents */}
                  {resub.documents && resub.documents.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">Uploaded Documents</h4>
                      <div className="space-y-2">
                        {resub.documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between p-2 bg-muted rounded-md"
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm truncate max-w-[300px]">
                                {doc.file_name}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                ({formatFileSize(doc.file_size)})
                              </span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleDownloadDocument(doc.file_path, doc.file_name)
                              }
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Review Notes (if reviewed) */}
                  {resub.reviewed_at && resub.review_notes && (
                    <div className="border-t pt-3 mt-3">
                      <h4 className="text-sm font-medium mb-1">Review Notes</h4>
                      <p className="text-sm text-muted-foreground">{resub.review_notes}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        <Clock className="h-3 w-3 inline mr-1" />
                        Reviewed on {format(new Date(resub.reviewed_at), "MMM d, yyyy")}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Action buttons for pending resubmission */}
            {pendingResubmission && (onApprove || onReject) && (
              <div className="flex justify-end gap-2 pt-4 border-t">
                {onReject && (
                  <Button variant="outline" onClick={onReject}>
                    Keep Rejected
                  </Button>
                )}
                {onApprove && (
                  <Button onClick={onApprove}>
                    Restore to Review
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
