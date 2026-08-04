import { useState } from "react";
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
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface WithdrawApplicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicationId: string;
  onSuccess: () => void;
}

export function WithdrawApplicationDialog({
  open,
  onOpenChange,
  applicationId,
  onSuccess,
}: WithdrawApplicationDialogProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleWithdraw = async () => {
    if (!reason.trim()) {
      toast.error("Please provide a reason for withdrawing");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({
          withdrawn_at: new Date().toISOString(),
          withdrawn_reason: reason,
          status: "withdrawn",
        })
        .eq("id", applicationId);

      if (error) throw error;

      toast.success("Application withdrawn successfully");
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error withdrawing application:", error);
      toast.error("Failed to withdraw application");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw Partner Application</DialogTitle>
          <DialogDescription>
            Are you sure you want to withdraw your partner application? This action can be reversed by submitting a new application.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Withdrawal *</Label>
            <Textarea
              id="reason"
              placeholder="Please let us know why you're withdrawing..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleWithdraw}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Withdrawing..." : "Withdraw Application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
