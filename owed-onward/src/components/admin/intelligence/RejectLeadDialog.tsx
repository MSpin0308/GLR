import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { XCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface RejectLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: {
    id: string;
    lead_type: string;
    data: any;
  } | null;
  onSuccess: () => void;
}

const REJECTION_REASONS = [
  { value: "wrong_person", label: "Wrong Person - Different individual with same name" },
  { value: "outdated", label: "Outdated Information - No longer accurate" },
  { value: "duplicate", label: "Duplicate - Already captured elsewhere" },
  { value: "insufficient_evidence", label: "Insufficient Evidence - Cannot confirm" },
  { value: "incorrect_data", label: "Incorrect Data - Information is factually wrong" },
  { value: "unverifiable", label: "Unverifiable - Cannot be confirmed through any means" },
  { value: "other", label: "Other" },
];

export function RejectLeadDialog({ open, onOpenChange, lead, onSuccess }: RejectLeadDialogProps) {
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReject = async () => {
    if (!lead) return;
    
    if (!rejectionReason) {
      toast.error("Please select a rejection reason");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .update({
          status: "rejected",
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString(),
          rejection_reason: rejectionReason,
          review_notes: notes || null,
        })
        .eq("id", lead.id);

      if (error) throw error;

      toast.success("Lead rejected");
      onSuccess();
      onOpenChange(false);
      
      // Reset form
      setRejectionReason("");
      setNotes("");
    } catch (error: any) {
      console.error("Rejection error:", error);
      toast.error(`Failed to reject lead: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLeadDisplayName = () => {
    if (!lead) return "";
    const data = lead.data || {};
    switch (lead.lead_type) {
      case "employment":
        return data.employer_name || "Employment Lead";
      case "address":
        return data.address || "Address Lead";
      case "bank":
        return data.bank_name || "Bank Lead";
      case "vehicle":
        return `${data.year || ''} ${data.make || ''} ${data.model || ''}`.trim() || "Vehicle Lead";
      default:
        return `${lead.lead_type} Lead`;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            Reject Intelligence Lead
          </DialogTitle>
          <DialogDescription>
            Mark this lead as incorrect for: <strong>{getLeadDisplayName()}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Rejection Reason *</Label>
            <Select value={rejectionReason} onValueChange={setRejectionReason}>
              <SelectTrigger>
                <SelectValue placeholder="Why is this lead being rejected?" />
              </SelectTrigger>
              <SelectContent>
                {REJECTION_REASONS.map((reason) => (
                  <SelectItem key={reason.value} value={reason.value}>
                    {reason.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="e.g., This is a different Matthew Spindler - PhD professor, not our debtor who is a construction worker"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleReject} disabled={isSubmitting} variant="destructive">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Rejecting...
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 mr-2" />
                Reject Lead
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}