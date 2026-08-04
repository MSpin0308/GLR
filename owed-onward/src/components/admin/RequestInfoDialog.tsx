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
import { useState } from "react";
import { HelpCircle } from "lucide-react";

interface RequestInfoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseNumber: string;
  onRequestInfo: (message: string) => Promise<void>;
  processing: boolean;
}

export function RequestInfoDialog({
  open,
  onOpenChange,
  caseNumber,
  onRequestInfo,
  processing,
}: RequestInfoDialogProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = async () => {
    if (!message.trim()) return;
    
    await onRequestInfo(message);
    setMessage("");
  };

  const isValid = message.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-amber-500" />
            Request More Information
          </DialogTitle>
          <DialogDescription>
            Request additional information from the client for case {caseNumber}. 
            They will be notified and can respond via comments.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>What information do you need? *</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Please provide additional details such as:
- Debtor's current employer information
- Updated address for the debtor
- Copy of the original judgment
- etc."
              rows={5}
            />
            <p className="text-xs text-muted-foreground">
              This message will be visible to the client as a comment on the case.
            </p>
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
            onClick={handleSubmit}
            disabled={!isValid || processing}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {processing ? "Sending..." : "Send Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
