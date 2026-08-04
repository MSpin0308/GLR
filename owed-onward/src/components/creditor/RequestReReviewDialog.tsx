import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, X, FileText, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface RequestReReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  rejectionCategory: string | null;
  rejectionNotes: string | null;
  resubmissionCount: number;
  onSuccess: () => void;
}

export function RequestReReviewDialog({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  rejectionCategory,
  rejectionNotes,
  resubmissionCount,
  onSuccess,
}: RequestReReviewDialogProps) {
  const [notes, setNotes] = useState("");
  const [newInfoSummary, setNewInfoSummary] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxResubmissions = 3;
  const canResubmit = resubmissionCount < maxResubmissions;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter((file) => {
      const validTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid file type. Use PDF, JPG, PNG, or WEBP.`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name}: File too large. Max 10MB.`);
        return false;
      }
      return true;
    });
    setUploadedFiles((prev) => [...prev, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!newInfoSummary.trim()) {
      toast.error("Please describe what new information you're providing");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload any new documents
      const uploadedDocIds: string[] = [];
      for (const file of uploadedFiles) {
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `cases/${caseId}/resubmission/${Date.now()}_${sanitizedName}`;

        const { error: uploadError } = await supabase.storage
          .from("documents")
          .upload(filePath, file, { contentType: file.type });

        if (uploadError) throw uploadError;

        const { data: docData, error: docError } = await supabase
          .from("documents")
          .insert([
            {
              case_id: caseId,
              document_type: "client_upload",
              file_name: file.name,
              file_path: filePath,
              file_size: file.size,
              mime_type: file.type,
              uploaded_by: user.id,
            },
          ])
          .select("id")
          .single();

        if (docError) throw docError;
        if (docData) uploadedDocIds.push(docData.id);
      }

      // Create resubmission record
      const { error: resubError } = await supabase
        .from("case_resubmissions")
        .insert([
          {
            case_id: caseId,
            submitted_by: user.id,
            notes: notes.trim() || null,
            new_info_summary: newInfoSummary.trim(),
            document_ids: uploadedDocIds,
          },
        ]);

      if (resubError) throw resubError;

      // Update case resubmission count
      const { error: updateError } = await supabase
        .from("cases")
        .update({
          resubmission_count: resubmissionCount + 1,
          last_resubmitted_at: new Date().toISOString(),
          resubmission_notes: newInfoSummary.trim(),
        })
        .eq("id", caseId);

      if (updateError) throw updateError;

      // Trigger notification to staff about the re-review request
      try {
        await supabase.functions.invoke("trigger-notifications", {
          body: {
            event_type: "case_resubmitted",
            case_id: caseId,
            metadata: {
              new_info_summary: newInfoSummary.trim(),
            },
          },
        });
      } catch (notifError) {
        // Don't fail the submission if notification fails
        console.error("Failed to send re-review notification:", notifError);
      }

      toast.success("Re-review request submitted successfully");
      onOpenChange(false);
      onSuccess();

      // Reset form
      setNotes("");
      setNewInfoSummary("");
      setUploadedFiles([]);
    } catch (error: any) {
      console.error("Error submitting re-review request:", error);
      toast.error(`Failed to submit: ${error.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const getRejectionCategoryLabel = (category: string | null) => {
    const labels: Record<string, string> = {
      incomplete_documentation: "Incomplete Documentation",
      judgment_too_old: "Judgment Too Old",
      unsupported_state: "Unsupported State",
      bankruptcy_filing: "Active Bankruptcy Filing",
      debtor_deceased: "Debtor Deceased",
      debtor_out_of_country: "Debtor Out of Country",
      low_judgment_amount: "Judgment Amount Too Low",
      previously_assigned: "Previously Assigned",
      duplicate_case: "Duplicate Case",
      insufficient_debtor_info: "Insufficient Debtor Information",
      other: "Other",
    };
    return labels[category || ""] || category || "Unknown";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Request Re-Review</DialogTitle>
          <DialogDescription>
            Submit new information or documents to request a re-review of case {caseNumber}.
          </DialogDescription>
        </DialogHeader>

        {!canResubmit ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Maximum Attempts Reached</AlertTitle>
            <AlertDescription>
              This case has been resubmitted {resubmissionCount} times. Please contact support for assistance.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4 py-4">
            {/* Rejection Reason Display */}
            <div className="rounded-lg bg-destructive/10 p-4 space-y-2">
              <p className="text-sm font-medium text-destructive">Rejection Reason:</p>
              <p className="text-sm">{getRejectionCategoryLabel(rejectionCategory)}</p>
              {rejectionNotes && (
                <p className="text-sm text-muted-foreground">{rejectionNotes}</p>
              )}
            </div>

            {resubmissionCount > 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  This is attempt {resubmissionCount + 1} of {maxResubmissions}. Please provide substantial new information.
                </AlertDescription>
              </Alert>
            )}

            {/* New Information Summary */}
            <div className="space-y-2">
              <Label>What new information are you providing? *</Label>
              <Textarea
                value={newInfoSummary}
                onChange={(e) => setNewInfoSummary(e.target.value)}
                placeholder="Describe the new information or documents you're providing that address the rejection reason..."
                rows={3}
              />
            </div>

            {/* Additional Notes */}
            <div className="space-y-2">
              <Label>Additional Notes (Optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional context or explanation..."
                rows={2}
              />
            </div>

            {/* File Upload */}
            <div className="space-y-2">
              <Label>Upload Supporting Documents</Label>
              <div
                className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  PDF, JPG, PNG, WEBP up to 10MB
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={handleFileSelect}
              />

              {uploadedFiles.length > 0 && (
                <div className="space-y-2 mt-2">
                  {uploadedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-muted rounded-md"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          {canResubmit && (
            <Button onClick={handleSubmit} disabled={submitting || !newInfoSummary.trim()}>
              {submitting ? "Submitting..." : "Submit Re-Review Request"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}