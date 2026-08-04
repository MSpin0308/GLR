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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

const REJECTION_CATEGORIES = [
  { value: "incomplete_documentation", label: "Incomplete Documentation" },
  { value: "judgment_too_old", label: "Judgment Too Old (Near Expiration)" },
  { value: "unsupported_state", label: "Unsupported State" },
  { value: "bankruptcy_filing", label: "Active Bankruptcy Filing" },
  { value: "debtor_deceased", label: "Debtor Deceased" },
  { value: "debtor_out_of_country", label: "Debtor Out of Country" },
  { value: "low_judgment_amount", label: "Judgment Amount Too Low" },
  { value: "previously_assigned", label: "Previously Assigned to Another Agency" },
  { value: "duplicate_case", label: "Duplicate Case Submission" },
  { value: "insufficient_debtor_info", label: "Insufficient Debtor Information" },
  { value: "other", label: "Other" },
];

interface RejectCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseNumber: string;
  onReject: (category: string, notes: string) => Promise<void>;
  processing: boolean;
}

export function RejectCaseDialog({
  open,
  onOpenChange,
  caseNumber,
  onReject,
  processing,
}: RejectCaseDialogProps) {
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = async () => {
    if (!category) return;
    if (category === "other" && !notes.trim()) return;
    
    await onReject(category, notes);
    setCategory("");
    setNotes("");
  };

  const isValid = category && (category !== "other" || notes.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reject Case {caseNumber}</DialogTitle>
          <DialogDescription>
            Provide a reason for rejecting this case. The client will be notified.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Rejection Reason *</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {REJECTION_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>
              Additional Notes {category === "other" ? "*" : "(Optional)"}
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide additional details about the rejection..."
              rows={4}
            />
            {category === "other" && !notes.trim() && (
              <p className="text-xs text-destructive">
                Notes are required when selecting "Other"
              </p>
            )}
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
            {processing ? "Rejecting..." : "Reject Case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function getRejectionLabel(category: string): string {
  const found = REJECTION_CATEGORIES.find((c) => c.value === category);
  return found?.label || category;
}
