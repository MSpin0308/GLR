import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface RejectionReasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: string;
  details: string;
  suggestions: string;
  canReapply: boolean;
  rejectionCount: number;
  onReapply: () => void;
  onContactSupport: () => void;
}

export function RejectionReasonDialog({
  open,
  onOpenChange,
  category,
  details,
  suggestions,
  canReapply,
  rejectionCount,
  onReapply,
  onContactSupport,
}: RejectionReasonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-warning" />
            Partner Application Update
          </DialogTitle>
          <DialogDescription>
            Your application has been reviewed
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert variant="destructive">
            <AlertDescription>
              <strong>Application Not Approved</strong>
            </AlertDescription>
          </Alert>

          <div>
            <h4 className="font-semibold text-sm mb-2">Reason:</h4>
            <p className="text-sm text-muted-foreground">{category}</p>
          </div>

          {details && (
            <div>
              <h4 className="font-semibold text-sm mb-2">Details:</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{details}</p>
            </div>
          )}

          {suggestions && (
            <div>
              <h4 className="font-semibold text-sm mb-2">Suggestions for Improvement:</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{suggestions}</p>
            </div>
          )}

          {rejectionCount >= 3 ? (
            <Alert>
              <AlertDescription>
                You've reached the maximum number of application attempts. Please contact our support team to discuss your application.
              </AlertDescription>
            </Alert>
          ) : canReapply ? (
            <Alert>
              <AlertDescription>
                Our team would love to work with you once we can verify these details. You're welcome to resubmit your application when ready.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertDescription>
                Please contact our support team before reapplying.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={onContactSupport}
          >
            Contact Support
          </Button>
          {canReapply && rejectionCount < 3 ? (
            <Button onClick={onReapply}>
              Reapply Now →
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
