import { useState, useEffect } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { AlertTriangle, ChevronDown, ChevronUp, Ban, Eye } from "lucide-react";
import { getRejectionLabel } from "./RejectCaseDialog";

export interface RejectionHistory {
  case_id: string;
  case_number: string;
  organization_name: string | null;
  rejection_category: string | null;
  rejection_notes: string | null;
  rejection_date: string | null;
  is_final_rejection: boolean;
  final_rejection_reason: string | null;
}

interface DebtorRejectionWarningProps {
  debtorName: string;
  ssnLast4?: string | null;
  currentCaseId?: string;
  onViewMatchedCase?: (matches: RejectionHistory[]) => void;
}

export function DebtorRejectionWarning({
  debtorName,
  ssnLast4,
  currentCaseId,
  onViewMatchedCase,
}: DebtorRejectionWarningProps) {
  const [rejectionHistory, setRejectionHistory] = useState<RejectionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    if (debtorName) {
      checkRejectionHistory();
    } else {
      setLoading(false);
    }
  }, [debtorName, ssnLast4, currentCaseId]);

  const checkRejectionHistory = async () => {
    setLoading(true);
    try {
      console.log("Checking rejection history for:", debtorName, ssnLast4);
      
      // Build params - only include p_ssn_last4 if it has a value
      const params: { p_debtor_name: string; p_ssn_last4?: string } = {
        p_debtor_name: debtorName,
      };
      if (ssnLast4) {
        params.p_ssn_last4 = ssnLast4;
      }
      
      const { data, error } = await supabase.rpc("check_debtor_rejection_history", params);

      console.log("Rejection history result:", { data, error });

      if (error) {
        console.error("Error checking rejection history:", error);
        setRejectionHistory([]);
        return;
      }

      // Filter out the current case and map the data
      const filtered = (data || [])
        .filter((r: any) => r.case_id !== currentCaseId)
        .map((r: any) => ({
          case_id: r.case_id,
          case_number: r.case_number,
          organization_name: r.organization_name,
          rejection_category: r.rejection_category,
          rejection_notes: r.rejection_notes,
          rejection_date: r.rejection_date,
          is_final_rejection: r.is_final_rejection || false,
          final_rejection_reason: r.final_rejection_reason,
        }));
      
      console.log("Filtered rejection history:", filtered);
      setRejectionHistory(filtered);
    } catch (error) {
      console.error("Error:", error);
      setRejectionHistory([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading || rejectionHistory.length === 0) {
    return null;
  }

  const hasFinalRejection = rejectionHistory.some((r) => r.is_final_rejection);
  const hasBankruptcy = rejectionHistory.some(
    (r) => r.rejection_category === "bankruptcy_filing" || r.final_rejection_reason === "bankruptcy_filed"
  );
  const hasDeceased = rejectionHistory.some(
    (r) => r.rejection_category === "debtor_deceased" || r.final_rejection_reason === "debtor_deceased"
  );

  const isCritical = hasFinalRejection || hasBankruptcy || hasDeceased;

  return (
    <Alert variant={isCritical ? "destructive" : "default"} className={
      isCritical 
        ? "border-destructive bg-destructive/10" 
        : "border-amber-500 bg-amber-50 dark:bg-amber-900/20"
    }>
      <div className="flex items-start gap-3">
        {isCritical ? (
          <Ban className="h-5 w-5 text-destructive mt-0.5" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
        )}
        <div className="flex-1">
          <AlertTitle className={isCritical ? "text-destructive" : "text-amber-800 dark:text-amber-400"}>
            {isCritical
              ? "Critical: This Debtor Has Prior Rejection Issues"
              : "Warning: Debtor Has Previous Rejections"}
          </AlertTitle>
          <AlertDescription className="mt-2">
            <p className={isCritical ? "text-destructive/80" : "text-amber-700 dark:text-amber-300"}>
              {hasFinalRejection && "This debtor has a FINAL REJECTION on record. "}
              {hasBankruptcy && "This debtor has been rejected for BANKRUPTCY. "}
              {hasDeceased && "This debtor has been marked as DECEASED. "}
              {!isCritical && `This debtor appears in ${rejectionHistory.length} previous rejected case(s).`}
            </p>

            <div className="flex items-center gap-2 mt-3">
              {onViewMatchedCase && (
                <Button
                  variant={isCritical ? "destructive" : "default"}
                  size="sm"
                  onClick={() => onViewMatchedCase(rejectionHistory)}
                  className={!isCritical ? "bg-amber-600 hover:bg-amber-700" : ""}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View Matched Case{rejectionHistory.length > 1 ? "s" : ""}
                </Button>
              )}
              <Collapsible open={isOpen} onOpenChange={setIsOpen}>
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={isCritical ? "text-destructive hover:text-destructive" : "text-amber-700 hover:text-amber-800"}
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="h-4 w-4 mr-1" />
                        Hide Details
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 mr-1" />
                        View {rejectionHistory.length} Previous Rejection(s)
                      </>
                    )}
                  </Button>
                </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-2">
                {rejectionHistory.map((rejection) => (
                  <div
                    key={rejection.case_id}
                    className={`p-3 rounded-lg border ${
                      rejection.is_final_rejection
                        ? "border-destructive/50 bg-destructive/5"
                        : "border-border bg-background"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium">
                            {rejection.case_number}
                          </span>
                          {rejection.is_final_rejection && (
                            <Badge variant="destructive" className="text-xs">
                              <Ban className="h-3 w-3 mr-1" />
                              Final Rejection
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {rejection.organization_name || "Unknown client"}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant="outline"
                          className={getCategoryBadgeClass(rejection.rejection_category)}
                        >
                          {getRejectionLabel(rejection.rejection_category || "unknown")}
                        </Badge>
                        {rejection.rejection_date && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(rejection.rejection_date), "MMM d, yyyy")}
                          </p>
                        )}
                      </div>
                    </div>
                    {rejection.rejection_notes && (
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {rejection.rejection_notes}
                      </p>
                    )}
                  </div>
                ))}
              </CollapsibleContent>
              </Collapsible>
            </div>
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}

function getCategoryBadgeClass(category: string | null): string {
  const colorMap: Record<string, string> = {
    incomplete_documentation: "border-yellow-500 text-yellow-700",
    judgment_too_old: "border-orange-500 text-orange-700",
    unsupported_state: "border-gray-500 text-gray-700",
    bankruptcy_filing: "border-red-500 text-red-700",
    debtor_deceased: "border-gray-500 text-gray-700",
    debtor_out_of_country: "border-blue-500 text-blue-700",
    low_judgment_amount: "border-amber-500 text-amber-700",
    previously_assigned: "border-purple-500 text-purple-700",
    duplicate_case: "border-indigo-500 text-indigo-700",
    insufficient_debtor_info: "border-yellow-500 text-yellow-700",
    other: "border-gray-500 text-gray-700",
  };
  return colorMap[category || ""] || "border-gray-500 text-gray-700";
}