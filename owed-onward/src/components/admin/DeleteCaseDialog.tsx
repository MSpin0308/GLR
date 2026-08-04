import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DeleteCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  onDeleteSuccess: () => void;
}

export function DeleteCaseDialog({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  onDeleteSuccess,
}: DeleteCaseDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleDelete = async () => {
    if (confirmText !== caseNumber) {
      toast.error("Please type the case number correctly to confirm deletion");
      return;
    }

    setProcessing(true);
    try {
      // Delete related records first (cascade)
      await supabase.from("case_comments").delete().eq("case_id", caseId);
      await supabase.from("case_activities").delete().eq("case_id", caseId);
      await supabase.from("case_costs").delete().eq("case_id", caseId);
      await supabase.from("balance_ledger").delete().eq("case_id", caseId);
      await supabase.from("debtor_profiles").delete().eq("case_id", caseId);
      await supabase.from("documents").delete().eq("case_id", caseId);
      
      // Finally delete the case itself
      const { error } = await supabase.from("cases").delete().eq("id", caseId);

      if (error) throw error;

      // Log to audit
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("audit_log").insert({
        user_id: user?.id,
        action: "DELETE",
        entity_type: "cases",
        entity_id: caseId,
        old_values: { case_number: caseNumber, deleted_reason: "Admin deletion" },
      });

      toast.success(`Case ${caseNumber} deleted successfully`);
      onDeleteSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error deleting case:", error);
      toast.error("Failed to delete case: " + error.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Delete Case {caseNumber}
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. All case data, documents, and related records will be permanently deleted.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            This will permanently delete the case and all associated data including documents, comments, activities, and financial records.
          </AlertDescription>
        </Alert>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="confirm">
              Type <span className="font-mono font-bold">{caseNumber}</span> to confirm deletion
            </Label>
            <Input
              id="confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type case number here"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={processing || confirmText !== caseNumber}
          >
            {processing ? "Deleting..." : "Delete Case Permanently"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
