import { AlertCircle, RefreshCcw, HelpCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface RejectionBannerProps {
  rejectionCategory: string | null;
  rejectionNotes: string | null;
  rejectionClientMessage?: string | null;
  rejectionDate: string | null;
  resubmissionCount: number;
  hasPendingResubmission: boolean;
  isFinalRejection?: boolean;
  onRequestReReview: () => void;
  onContactSupport: () => void;
}

const REJECTION_LABELS: Record<string, string> = {
  incomplete_documentation: "Incomplete Documentation",
  judgment_too_old: "Judgment Too Old (Near Expiration)",
  unsupported_state: "Unsupported State",
  bankruptcy_filing: "Active Bankruptcy Filing",
  debtor_deceased: "Debtor Deceased",
  debtor_out_of_country: "Debtor Out of Country",
  low_judgment_amount: "Judgment Amount Too Low",
  previously_assigned: "Previously Assigned to Another Agency",
  duplicate_case: "Duplicate Case Submission",
  insufficient_debtor_info: "Insufficient Debtor Information",
  other: "Other",
};

const REJECTION_GUIDANCE: Record<string, string> = {
  incomplete_documentation: "Please upload the missing documents such as the judgment copy, proof of service, or other required paperwork.",
  judgment_too_old: "This judgment may be close to expiration or expired. You may need to renew the judgment before we can proceed.",
  unsupported_state: "We currently don't operate in the state where this judgment was issued. Contact us for potential alternatives.",
  bankruptcy_filing: "The debtor has an active bankruptcy filing. We cannot proceed while the case is under bankruptcy protection.",
  debtor_deceased: "Our records indicate the debtor may be deceased. Please verify and contact us with estate information if applicable.",
  debtor_out_of_country: "The debtor appears to have moved outside the country. International collections require special handling.",
  low_judgment_amount: "The judgment amount is below our minimum threshold. Contact us to discuss options.",
  previously_assigned: "This case appears to have been previously assigned to another collection agency. Please provide release documentation.",
  duplicate_case: "We found another submission for this same debtor. Please contact us to consolidate or clarify.",
  insufficient_debtor_info: "We need more information about the debtor such as their address, phone number, or employment details.",
  other: "Please review the notes below for specific details about why this case was rejected.",
};

export function RejectionBanner({
  rejectionCategory,
  rejectionNotes,
  rejectionClientMessage,
  rejectionDate,
  resubmissionCount,
  hasPendingResubmission,
  isFinalRejection = false,
  onRequestReReview,
  onContactSupport,
}: RejectionBannerProps) {
  const maxResubmissions = 3;
  // Cannot resubmit if final rejection or max attempts reached
  const canResubmit = !isFinalRejection && resubmissionCount < maxResubmissions && !hasPendingResubmission;
  
  const categoryLabel = REJECTION_LABELS[rejectionCategory || ""] || rejectionCategory || "Unknown Reason";
  const guidance = REJECTION_GUIDANCE[rejectionCategory || ""] || "Please contact our team for more information.";
  
  // Prefer client message, fall back to notes
  const displayMessage = rejectionClientMessage || rejectionNotes;

  return (
    <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
      <AlertCircle className="h-5 w-5" />
      <AlertTitle className="flex items-center gap-2 text-lg">
        {isFinalRejection ? "Case Permanently Rejected" : "Case Rejected"}
        {rejectionDate && (
          <span className="text-sm font-normal text-muted-foreground">
            on {new Date(rejectionDate).toLocaleDateString()}
          </span>
        )}
        {isFinalRejection && (
          <Badge variant="destructive" className="ml-2">Final</Badge>
        )}
      </AlertTitle>
      <AlertDescription className="mt-3 space-y-4">
        {/* Reason */}
        <div>
          <p className="font-medium mb-1">Reason: {categoryLabel}</p>
          {displayMessage && (
            <p className="text-sm text-muted-foreground">{displayMessage}</p>
          )}
        </div>

        {/* Guidance */}
        <div className="bg-background/50 rounded-lg p-3">
          <p className="text-sm font-medium mb-1">What you can do:</p>
          <p className="text-sm text-muted-foreground">{guidance}</p>
        </div>

        {/* Status Badges */}
        <div className="flex flex-wrap gap-2">
          {hasPendingResubmission && (
            <Badge className="bg-amber-100 text-amber-800 border-amber-300">
              <RefreshCcw className="h-3 w-3 mr-1" />
              Re-Review Pending
            </Badge>
          )}
          {resubmissionCount > 0 && (
            <Badge variant="outline">
              Resubmitted {resubmissionCount} time{resubmissionCount > 1 ? "s" : ""}
            </Badge>
          )}
          {resubmissionCount >= maxResubmissions && (
            <Badge variant="secondary" className="bg-gray-200">
              Maximum attempts reached
            </Badge>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 pt-2">
          {canResubmit && (
            <Button onClick={onRequestReReview} size="sm">
              <RefreshCcw className="h-4 w-4 mr-2" />
              Request Re-Review
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onContactSupport}>
            <HelpCircle className="h-4 w-4 mr-2" />
            Contact Support
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}