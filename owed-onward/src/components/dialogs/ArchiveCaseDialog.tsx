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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Archive } from "lucide-react";

interface ArchiveCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  debtorName: string;
  currentStatus: string;
  onSuccess: () => void;
}

const ARCHIVE_REASONS = [
  { value: "completed", label: "Case completed / Paid in full" },
  { value: "uncollectible", label: "Uncollectible" },
  { value: "bankruptcy", label: "Debtor bankruptcy" },
  { value: "judgment_expired", label: "Judgment expired" },
  { value: "client_withdrew", label: "Client withdrew case" },
  { value: "manual", label: "Manual archive" },
];

export function ArchiveCaseDialog({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  debtorName,
  currentStatus,
  onSuccess,
}: ArchiveCaseDialogProps) {
  const [reason, setReason] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleArchive = async () => {
    if (!reason) {
      toast.error("Please select a reason for archiving");
      return;
    }

    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from("cases")
        .update({
          status: "archived" as any,
          archived_at: new Date().toISOString(),
          archived_reason: reason,
          archived_from_status: currentStatus,
          archived_by: user?.id || null,
        })
        .eq("id", caseId);

      if (error) throw error;

      toast.success(`Case ${caseNumber} has been archived`);
      onOpenChange(false);
      setReason("");
      setNotes("");
      onSuccess();
    } catch (error: any) {
      console.error("Error archiving case:", error);
      toast.error(`Failed to archive: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            Archive Case
          </DialogTitle>
          <DialogDescription>
            Archive case {caseNumber} ({debtorName})? This will move the case to the 
            Archive Center where it can be restored later if needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for archiving</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {ARCHIVE_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any additional notes about this archival..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleArchive}
            disabled={isProcessing || !reason}
          >
            {isProcessing ? "Archiving..." : "Archive Case"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
