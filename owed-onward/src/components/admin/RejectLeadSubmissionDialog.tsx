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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { XCircle, Clock } from "lucide-react";

export interface RejectionData {
  reason: string;
  notes: string;
  autoArchiveAfter24h: boolean;
}

interface RejectLeadSubmissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadName: string;
  leadType: "single" | "bulk";
  onReject: (data: RejectionData) => Promise<void>;
  processing?: boolean;
}

const REJECTION_REASONS = [
  { value: "incomplete_info", label: "Incomplete Information" },
  { value: "non_serviced_state", label: "Non-Serviced State" },
  { value: "judgment_too_old", label: "Judgment Too Old / Near Expiration" },
  { value: "judgment_too_low", label: "Judgment Amount Too Low" },
  { value: "active_bankruptcy", label: "Active Bankruptcy Filing" },
  { value: "previously_assigned", label: "Previously Assigned to Another Agency" },
  { value: "duplicate_submission", label: "Duplicate Submission" },
  { value: "unable_to_contact", label: "Unable to Contact / No Response" },
  { value: "not_interested", label: "Lead Not Interested / Declined" },
  { value: "invalid_judgment", label: "Invalid or Unenforceable Judgment" },
  { value: "other", label: "Other (specify in notes)" },
];

export function RejectLeadSubmissionDialog({
  open,
  onOpenChange,
  leadName,
  leadType,
  onReject,
  processing = false,
}: RejectLeadSubmissionDialogProps) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [autoArchiveAfter24h, setAutoArchiveAfter24h] = useState(true);

  const handleSubmit = async () => {
    if (!reason) return;
    if (reason === "other" && !notes.trim()) return;

    await onReject({
      reason,
      notes,
      autoArchiveAfter24h,
    });

    // Reset form
    setReason("");
    setNotes("");
    setAutoArchiveAfter24h(true);
  };

  const isValid = reason && (reason !== "other" || notes.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            Reject {leadType === "bulk" ? "Bulk Submission" : "Lead"}
          </DialogTitle>
          <DialogDescription>
            Provide a reason for rejecting <strong>{leadName}</strong>'s submission.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Rejection Reason *</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="reason">
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {REJECTION_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">
              Additional Notes {reason === "other" ? "*" : "(Optional)"}
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide additional context for this rejection..."
              rows={3}
            />
          </div>

          <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
            <Checkbox
              id="autoArchive"
              checked={autoArchiveAfter24h}
              onCheckedChange={(checked) => setAutoArchiveAfter24h(checked === true)}
            />
            <div className="grid gap-1.5 leading-none">
              <Label
                htmlFor="autoArchive"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex items-center gap-2"
              >
                <Clock className="h-3 w-3" />
                Auto-archive after 24 hours
              </Label>
              <p className="text-xs text-muted-foreground">
                Rejected leads will be automatically moved to archived after 24 hours
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={processing}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={!isValid || processing}
          >
            {processing ? "Rejecting..." : "Reject Submission"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function getRejectionReasonLabel(value: string): string {
  const reason = REJECTION_REASONS.find((r) => r.value === value);
  return reason?.label || value.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}
