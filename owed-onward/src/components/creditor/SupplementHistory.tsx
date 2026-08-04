import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, XCircle, Clock, ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface Supplement {
  id: string;
  supplement_type: string;
  title: string;
  description: string | null;
  data: any;
  status: string;
  submitted_at: string;
  reviewed_at: string | null;
  admin_notes: string | null;
}

interface SupplementHistoryProps {
  caseId: string;
  refreshTrigger?: number;
}

const TYPE_LABELS: Record<string, string> = {
  address_change: "Address Change",
  employment_info: "Employment Info",
  new_asset_info: "Asset Info",
  contact_update: "Contact Update",
  debtor_info_update: "Debtor Info",
  other: "Other",
};

export function SupplementHistory({ caseId, refreshTrigger }: SupplementHistoryProps) {
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchSupplements();
  }, [caseId, refreshTrigger]);

  const fetchSupplements = async () => {
    try {
      const { data, error } = await supabase
        .from("case_supplements")
        .select("*")
        .eq("case_id", caseId)
        .order("submitted_at", { ascending: false });

      if (error) throw error;
      setSupplements(data || []);
    } catch (error) {
      console.error("Error fetching supplements:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null;
  }

  if (supplements.length === 0) {
    return null;
  }

  const pendingCount = supplements.filter((s) => s.status === "pending").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="text-yellow-700 border-yellow-300 bg-yellow-50">
            <Clock className="h-3 w-3 mr-1" />
            Pending Review
          </Badge>
        );
      case "approved":
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                Submitted Updates
                {pendingCount > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {pendingCount} pending
                  </Badge>
                )}
              </CardTitle>
              <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-4">
            {supplements.map((supplement) => (
              <div
                key={supplement.id}
                className={`p-4 rounded-lg border ${
                  supplement.status === "rejected"
                    ? "border-red-200 bg-red-50/50"
                    : supplement.status === "approved"
                    ? "border-green-200 bg-green-50/50"
                    : "border-yellow-200 bg-yellow-50/50"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-medium">{supplement.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {TYPE_LABELS[supplement.supplement_type] || supplement.supplement_type}
                    </p>
                  </div>
                  {getStatusBadge(supplement.status)}
                </div>

                {supplement.description && (
                  <p className="text-sm text-muted-foreground mb-2">{supplement.description}</p>
                )}

                {supplement.data && Object.keys(supplement.data).length > 0 && (
                  <div className="text-sm bg-background/50 p-2 rounded mt-2">
                    {Object.entries(supplement.data).map(([key, value]) => (
                      <p key={key}>
                        <span className="text-muted-foreground capitalize">
                          {key.replace(/_/g, " ")}:
                        </span>{" "}
                        {String(value)}
                      </p>
                    ))}
                  </div>
                )}

                <p className="text-xs text-muted-foreground mt-2">
                  Submitted {new Date(supplement.submitted_at).toLocaleDateString()}
                </p>

                {supplement.status === "rejected" && supplement.admin_notes && (
                  <div className="mt-2 p-2 bg-red-100 rounded text-sm">
                    <p className="font-medium text-red-800">Rejection Reason:</p>
                    <p className="text-red-700">{supplement.admin_notes}</p>
                  </div>
                )}

                {supplement.reviewed_at && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Reviewed {new Date(supplement.reviewed_at).toLocaleDateString()}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
