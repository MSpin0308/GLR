import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, XCircle } from "lucide-react";

interface Supplement {
  id: string;
  supplement_type: string;
  title: string;
  description: string | null;
  data: Record<string, any> | null;
  status: string;
  submitted_at: string;
}

interface SupplementReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplement: Supplement;
  caseId: string;
  action: "approve" | "reject";
  onComplete: () => void;
}

export function SupplementReviewDialog({
  open,
  onOpenChange,
  supplement,
  caseId,
  action,
  onComplete,
}: SupplementReviewDialogProps) {
  const [processing, setProcessing] = useState(false);
  const [notes, setNotes] = useState("");
  const [applyChanges, setApplyChanges] = useState(true);

  const handleSubmit = async () => {
    if (action === "reject" && !notes.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update the supplement status
      const { error: updateError } = await supabase
        .from("case_supplements")
        .update({
          status: action === "approve" ? "approved" : "rejected",
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          admin_notes: notes || null,
          applied_changes: action === "approve" && applyChanges ? supplement.data : null,
        })
        .eq("id", supplement.id);

      if (updateError) throw updateError;

      // If approving and applying changes, update the case
      if (action === "approve" && applyChanges && supplement.data) {
        const updates: Record<string, any> = {};

        if (supplement.supplement_type === "address_change") {
          if (supplement.data.address) updates.debtor_address_line1 = supplement.data.address;
          if (supplement.data.city) updates.debtor_city = supplement.data.city;
          if (supplement.data.state) updates.debtor_state = supplement.data.state;
          if (supplement.data.zip) updates.debtor_zip_code = supplement.data.zip;
        } else if (supplement.supplement_type === "contact_update") {
          if (supplement.data.phone) updates.debtor_phone = supplement.data.phone;
          if (supplement.data.email) updates.debtor_email = supplement.data.email;
        }
        // For employment and asset info, we don't update the case directly
        // Those go to debtor_assets table or are just informational

        if (Object.keys(updates).length > 0) {
          const { error: caseError } = await supabase
            .from("cases")
            .update(updates)
            .eq("id", caseId);

          if (caseError) {
            console.error("Error updating case:", caseError);
            // Don't throw, just log - the supplement was still approved
          }
        }

        // If it's employment info, create a debtor asset
        if (supplement.supplement_type === "employment_info" && supplement.data.employer_name) {
          await supabase.from("debtor_assets").insert({
            case_id: caseId,
            asset_type: "employment",
            description: `Employer: ${supplement.data.employer_name}`,
            employer_name: supplement.data.employer_name,
            employer_address: supplement.data.employer_address || null,
            created_by: user.id,
            verified: false,
            notes: `Added from creditor supplement: ${supplement.title}`,
          });
        }

        // If it's asset info, create a debtor asset
        if (supplement.supplement_type === "new_asset_info" && supplement.data.asset_description) {
          await supabase.from("debtor_assets").insert({
            case_id: caseId,
            asset_type: "other",
            description: supplement.data.asset_description,
            created_by: user.id,
            verified: false,
            notes: `Added from creditor supplement: ${supplement.title}`,
          });
        }
      }

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: action === "approve" ? "SupplementApproved" : "SupplementRejected",
        description: `Admin ${action === "approve" ? "approved" : "rejected"} creditor update: ${supplement.title}${notes ? ` - ${notes}` : ""}`,
        performed_by: user.id,
        internal_only: false,
      });

      toast.success(
        action === "approve"
          ? "Update approved and applied"
          : "Update rejected"
      );
      onComplete();
    } catch (error: any) {
      console.error("Error processing supplement:", error);
      toast.error(error.message || "Failed to process update");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {action === "approve" ? (
              <>
                <CheckCircle className="h-5 w-5 text-green-600" />
                Approve Update
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-red-600" />
                Reject Update
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {action === "approve"
              ? "Review and apply this update from the creditor."
              : "Provide a reason for rejecting this update."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="font-medium">{supplement.title}</p>
            {supplement.description && (
              <p className="text-sm text-muted-foreground mt-1">{supplement.description}</p>
            )}
            {supplement.data && Object.keys(supplement.data).length > 0 && (
              <div className="mt-3 text-sm">
                <p className="font-medium mb-1">Submitted Data:</p>
                {Object.entries(supplement.data).map(([key, value]) => (
                  <p key={key}>
                    <span className="text-muted-foreground capitalize">
                      {key.replace(/_/g, " ")}:
                    </span>{" "}
                    {String(value)}
                  </p>
                ))}
              </div>
            )}
          </div>

          {action === "approve" && supplement.data && Object.keys(supplement.data).length > 0 && (
            <div className="flex items-center space-x-2">
              <Checkbox
                id="applyChanges"
                checked={applyChanges}
                onCheckedChange={(checked) => setApplyChanges(checked as boolean)}
              />
              <Label htmlFor="applyChanges">
                Apply changes to case record automatically
              </Label>
            </div>
          )}

          <div>
            <Label htmlFor="notes">
              {action === "approve" ? "Notes (optional)" : "Rejection Reason *"}
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                action === "approve"
                  ? "Any notes about this approval..."
                  : "Explain why this update is being rejected..."
              }
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={processing}
            variant={action === "approve" ? "default" : "destructive"}
          >
            {processing
              ? "Processing..."
              : action === "approve"
              ? "Approve"
              : "Reject"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
