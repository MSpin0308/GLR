import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { 
  Ban, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight, 
  XCircle, 
  FileWarning,
  User,
  Building,
  Calendar,
  DollarSign,
  FileText,
  Skull,
  Scale
} from "lucide-react";
import { getRejectionLabel } from "./RejectCaseDialog";

interface MatchedCase {
  case_id: string;
  case_number: string;
  organization_name: string | null;
  rejection_category: string | null;
  rejection_notes: string | null;
  rejection_date: string | null;
  is_final_rejection: boolean;
  final_rejection_reason: string | null;
}

interface MatchedCaseDetails {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_ssn_last4: string | null;
  debtor_address_line1: string | null;
  debtor_city: string | null;
  debtor_state: string | null;
  debtor_zip_code: string | null;
  debtor_phone: string | null;
  debtor_email: string | null;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  rejection_category: string | null;
  rejection_notes: string | null;
  rejection_date: string | null;
  is_final_rejection: boolean | null;
  final_rejection_reason: string | null;
  organizations: {
    name: string;
    contact_email: string;
  } | null;
}

interface MatchedCaseComparisonSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matchedCases: MatchedCase[];
  currentCaseId?: string;
  onAutoReject?: (category: string, notes: string) => void;
}

export function MatchedCaseComparisonSheet({
  open,
  onOpenChange,
  matchedCases,
  currentCaseId,
  onAutoReject,
}: MatchedCaseComparisonSheetProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [caseDetails, setCaseDetails] = useState<MatchedCaseDetails | null>(null);
  const [loading, setLoading] = useState(false);

  const currentMatch = matchedCases[currentIndex];

  useEffect(() => {
    if (open && currentMatch) {
      fetchCaseDetails(currentMatch.case_id);
    }
  }, [open, currentMatch]);

  const fetchCaseDetails = async (caseId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("cases")
        .select(`
          id, case_number, debtor_name, debtor_ssn_last4,
          debtor_address_line1, debtor_city, debtor_state, debtor_zip_code,
          debtor_phone, debtor_email,
          original_judgment_amount, judgment_date, judgment_state,
          rejection_category, rejection_notes, rejection_date,
          is_final_rejection, final_rejection_reason,
          organizations(name, contact_email)
        `)
        .eq("id", caseId)
        .single();

      if (error) throw error;
      setCaseDetails(data as MatchedCaseDetails);
    } catch (error) {
      console.error("Error fetching case details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < matchedCases.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleAutoReject = () => {
    if (currentMatch && onAutoReject) {
      const notes = `Auto-rejected based on matched rejected case ${currentMatch.case_number}. Original rejection: ${currentMatch.rejection_notes || "No notes"}`;
      onAutoReject(currentMatch.rejection_category || "other", notes);
      onOpenChange(false);
    }
  };

  const isCritical = currentMatch?.is_final_rejection || 
    currentMatch?.rejection_category === "bankruptcy_filing" ||
    currentMatch?.rejection_category === "debtor_deceased";

  const getCriticalIcon = () => {
    if (currentMatch?.rejection_category === "debtor_deceased") {
      return <Skull className="h-5 w-5" />;
    }
    if (currentMatch?.rejection_category === "bankruptcy_filing") {
      return <Scale className="h-5 w-5" />;
    }
    if (currentMatch?.is_final_rejection) {
      return <Ban className="h-5 w-5" />;
    }
    return <AlertTriangle className="h-5 w-5" />;
  };

  if (!currentMatch) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[500px] sm:w-[600px] p-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className={`p-6 ${isCritical ? "bg-destructive/10 border-b border-destructive/20" : "bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800"}`}>
            <SheetHeader>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${isCritical ? "bg-destructive/20 text-destructive" : "bg-amber-500/20 text-amber-600"}`}>
                  {getCriticalIcon()}
                </div>
                <div className="flex-1">
                  <SheetTitle className={isCritical ? "text-destructive" : "text-amber-800 dark:text-amber-400"}>
                    {isCritical ? "Critical Match Found" : "Previous Rejection Match"}
                  </SheetTitle>
                  <SheetDescription className={isCritical ? "text-destructive/80" : "text-amber-700 dark:text-amber-300"}>
                    This debtor was previously rejected
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            {/* Navigation for multiple matches */}
            {matchedCases.length > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-current/10">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                  className={isCritical ? "text-destructive hover:text-destructive" : "text-amber-700"}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <span className="text-sm font-medium">
                  {currentIndex + 1} of {matchedCases.length} matches
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleNext}
                  disabled={currentIndex === matchedCases.length - 1}
                  className={isCritical ? "text-destructive hover:text-destructive" : "text-amber-700"}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </div>

          {/* Content */}
          <ScrollArea className="flex-1 p-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : caseDetails ? (
              <div className="space-y-6">
                {/* Rejection Info Card */}
                <Card className={isCritical ? "border-destructive/50 bg-destructive/5" : "border-amber-500/50 bg-amber-50/50 dark:bg-amber-950/20"}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <FileWarning className="h-5 w-5" />
                        Rejection Details
                      </CardTitle>
                      {caseDetails.is_final_rejection && (
                        <Badge variant="destructive" className="flex items-center gap-1">
                          <Ban className="h-3 w-3" />
                          Final Rejection
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Rejection Reason</p>
                      <Badge variant="outline" className={isCritical ? "border-destructive text-destructive mt-1" : "border-amber-500 text-amber-700 mt-1"}>
                        {getRejectionLabel(caseDetails.rejection_category || "unknown")}
                      </Badge>
                    </div>
                    {caseDetails.rejection_notes && (
                      <div>
                        <p className="text-xs text-muted-foreground">Notes</p>
                        <p className="text-sm mt-1">{caseDetails.rejection_notes}</p>
                      </div>
                    )}
                    {caseDetails.rejection_date && (
                      <div>
                        <p className="text-xs text-muted-foreground">Rejected On</p>
                        <p className="text-sm mt-1">{format(new Date(caseDetails.rejection_date), "MMMM d, yyyy 'at' h:mm a")}</p>
                      </div>
                    )}
                    {caseDetails.final_rejection_reason && (
                      <div>
                        <p className="text-xs text-muted-foreground">Final Rejection Reason</p>
                        <p className="text-sm mt-1 font-medium text-destructive">{caseDetails.final_rejection_reason}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Case Info */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Case Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Case Number</p>
                        <p className="font-mono font-medium">{caseDetails.case_number}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Judgment Amount</p>
                        <p className="font-medium">${caseDetails.original_judgment_amount.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Judgment Date</p>
                        <p className="text-sm">{format(new Date(caseDetails.judgment_date), "MMM d, yyyy")}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Judgment State</p>
                        <p className="text-sm">{caseDetails.judgment_state}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Debtor Info */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Debtor Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Name</p>
                      <p className="font-medium">{caseDetails.debtor_name}</p>
                    </div>
                    {caseDetails.debtor_ssn_last4 && (
                      <div>
                        <p className="text-xs text-muted-foreground">SSN (Last 4)</p>
                        <p className="font-mono">***-**-{caseDetails.debtor_ssn_last4}</p>
                      </div>
                    )}
                    {caseDetails.debtor_address_line1 && (
                      <div>
                        <p className="text-xs text-muted-foreground">Address</p>
                        <p className="text-sm">
                          {caseDetails.debtor_address_line1}
                          {caseDetails.debtor_city && `, ${caseDetails.debtor_city}`}
                          {caseDetails.debtor_state && `, ${caseDetails.debtor_state}`}
                          {caseDetails.debtor_zip_code && ` ${caseDetails.debtor_zip_code}`}
                        </p>
                      </div>
                    )}
                    {caseDetails.debtor_phone && (
                      <div>
                        <p className="text-xs text-muted-foreground">Phone</p>
                        <p className="text-sm">{caseDetails.debtor_phone}</p>
                      </div>
                    )}
                    {caseDetails.debtor_email && (
                      <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="text-sm">{caseDetails.debtor_email}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Original Client */}
                {caseDetails.organizations && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Building className="h-5 w-5" />
                        Original Client
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Organization</p>
                        <p className="font-medium">{caseDetails?.organizations?.name || "Unknown"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Contact Email</p>
                        <p className="text-sm">{caseDetails?.organizations?.contact_email || ""}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">Failed to load case details</p>
            )}
          </ScrollArea>

          {/* Footer Actions */}
          <div className="p-4 border-t bg-background">
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              {onAutoReject && (
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleAutoReject}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Auto-Reject Case
                </Button>
              )}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
