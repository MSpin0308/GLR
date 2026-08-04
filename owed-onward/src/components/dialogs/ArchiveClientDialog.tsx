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

interface ArchiveClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  organizationName: string;
  organizationEmail: string;
  onSuccess: () => void;
}

const ARCHIVE_REASONS = [
  { value: "no_submission", label: "No cases submitted" },
  { value: "incomplete_onboarding", label: "Incomplete onboarding" },
  { value: "client_withdrew", label: "Client withdrew" },
  { value: "manual", label: "Manual archive" },
];

export function ArchiveClientDialog({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  organizationEmail,
  onSuccess,
}: ArchiveClientDialogProps) {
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
        .from("organizations")
        .update({
          account_status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: reason,
          archived_by: user?.id || null,
        })
        .eq("id", organizationId);

      if (error) throw error;

      // Send archived notification
      try {
        const { data: notifData, error: notifError } = await supabase.functions.invoke("send-archive-notification", {
          body: {
            type: "archived",
            organization_id: organizationId,
            client_name: organizationName,
            client_email: organizationEmail,
            archived_reason: reason,
          },
        });
        
        if (notifError) {
          console.error("Notification error:", notifError);
          toast.warning("Client archived but notification email failed to send");
        } else {
          console.log("Archive notification sent:", notifData);
        }
      } catch (notifErr) {
        console.error("Failed to send archive notification:", notifErr);
      }

      toast.success(`${organizationName} has been archived`);
      onOpenChange(false);
      setReason("");
      setNotes("");
      onSuccess();
    } catch (error: any) {
      console.error("Error archiving client:", error);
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
            Archive Client
          </DialogTitle>
          <DialogDescription>
            Archive {organizationName}? They will receive an email and can reactivate
            their account anytime by logging in.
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
            {isProcessing ? "Archiving..." : "Archive Client"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
