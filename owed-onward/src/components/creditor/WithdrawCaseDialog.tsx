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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertTriangle } from "lucide-react";

interface WithdrawCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  onWithdrawSuccess: () => void;
}

export function WithdrawCaseDialog({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  onWithdrawSuccess,
}: WithdrawCaseDialogProps) {
  const [reason, setReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleWithdraw = async () => {
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("cases")
        .update({
          status: "withdrawn",
          withdrawal_reason: reason || "Withdrawn by creditor",
          withdrawn_at: new Date().toISOString(),
        })
        .eq("id", caseId);

      if (error) throw error;

      // Log the activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "CaseWithdrawn",
        description: `Case withdrawn by creditor${reason ? `: ${reason}` : ""}`,
        performed_at: new Date().toISOString(),
      });

      toast.success("Case withdrawn successfully");
      onWithdrawSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error withdrawing case:", error);
      toast.error("Failed to withdraw case");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Withdraw Case {caseNumber}
          </DialogTitle>
          <DialogDescription>
            This will withdraw your case from review. You can resubmit later if needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for withdrawal (optional)</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Need to correct information, changed my mind, etc."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleWithdraw}
            disabled={processing}
          >
            {processing ? "Withdrawing..." : "Withdraw Case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
