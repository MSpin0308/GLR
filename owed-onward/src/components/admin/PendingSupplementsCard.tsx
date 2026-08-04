import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { AlertCircle, CheckCircle, XCircle, ChevronDown, Inbox } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SupplementReviewDialog } from "./SupplementReviewDialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface Supplement {
  id: string;
  supplement_type: string;
  title: string;
  description: string | null;
  data: any;
  status: string;
  submitted_at: string;
  submitted_by: string | null;
}

interface PendingSupplementsCardProps {
  caseId: string;
  onSupplementReviewed?: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  address_change: "Address Change",
  employment_info: "Employment Info",
  new_asset_info: "Asset Info",
  contact_update: "Contact Update",
  debtor_info_update: "Debtor Info",
  other: "Other",
};

export function PendingSupplementsCard({ caseId, onSupplementReviewed }: PendingSupplementsCardProps) {
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [reviewDialog, setReviewDialog] = useState<{
    open: boolean;
    supplement: Supplement | null;
    action: "approve" | "reject";
  }>({ open: false, supplement: null, action: "approve" });

  useEffect(() => {
    fetchPendingSupplements();
  }, [caseId]);

  const fetchPendingSupplements = async () => {
    try {
      const { data, error } = await supabase
        .from("case_supplements")
        .select("*")
        .eq("case_id", caseId)
        .eq("status", "pending")
        .order("submitted_at", { ascending: true });

      if (error) throw error;
      setSupplements(data || []);
    } catch (error) {
      console.error("Error fetching supplements:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewComplete = () => {
    fetchPendingSupplements();
    setReviewDialog({ open: false, supplement: null, action: "approve" });
    onSupplementReviewed?.();
  };

  if (loading) {
    return null;
  }

  // Always show card - with empty state if no pending supplements
  const hasPending = supplements.length > 0;

  return (
    <>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <Alert className={hasPending ? "border-blue-500 bg-blue-50" : "border-muted bg-muted/30"}>
          <CollapsibleTrigger asChild>
            <div className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                {hasPending ? (
                  <AlertCircle className="h-5 w-5 text-blue-600" />
                ) : (
                  <Inbox className="h-5 w-5 text-muted-foreground" />
                )}
                <AlertTitle className={`font-bold m-0 ${hasPending ? 'text-blue-800' : 'text-muted-foreground'}`}>
                  {hasPending 
                    ? `${supplements.length} Pending Update${supplements.length > 1 ? "s" : ""} from Creditor`
                    : "No Pending Updates from Creditor"
                  }
                </AlertTitle>
              </div>
              <ChevronDown
                className={`h-5 w-5 ${hasPending ? 'text-blue-600' : 'text-muted-foreground'} transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <AlertDescription className="mt-4">
              {hasPending ? (
                <div className="space-y-4">
                  {supplements.map((supplement) => (
                    <Card key={supplement.id} className="bg-white">
                      <CardHeader className="py-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-base">{supplement.title}</CardTitle>
                            <Badge variant="outline" className="mt-1">
                              {TYPE_LABELS[supplement.supplement_type] || supplement.supplement_type}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(supplement.submitted_at).toLocaleDateString()}
                          </p>
                        </div>
                      </CardHeader>
                      <CardContent className="py-3">
                        {supplement.description && (
                          <p className="text-sm text-muted-foreground mb-3">{supplement.description}</p>
                        )}

                        {supplement.data && Object.keys(supplement.data).length > 0 && (
                          <div className="text-sm bg-muted/50 p-3 rounded mb-3">
                            <p className="font-medium mb-2">Submitted Data:</p>
                            {Object.entries(supplement.data).map(([key, value]) => (
                              <p key={key}>
                                <span className="text-muted-foreground capitalize">
                                  {key.replace(/_/g, " ")}:
                                </span>{" "}
                                <span className="font-medium">{String(value)}</span>
                              </p>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              setReviewDialog({ open: true, supplement, action: "approve" })
                            }
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive border-destructive hover:bg-destructive/10"
                            onClick={() =>
                              setReviewDialog({ open: true, supplement, action: "reject" })
                            }
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  When creditors submit additional information through their portal, pending updates will appear here for your review.
                </p>
              )}
            </AlertDescription>
          </CollapsibleContent>
        </Alert>
      </Collapsible>

      {reviewDialog.supplement && (
        <SupplementReviewDialog
          open={reviewDialog.open}
          onOpenChange={(open) =>
            setReviewDialog((prev) => ({ ...prev, open }))
          }
          supplement={reviewDialog.supplement}
          caseId={caseId}
          action={reviewDialog.action}
          onComplete={handleReviewComplete}
        />
      )}
    </>
  );
}
