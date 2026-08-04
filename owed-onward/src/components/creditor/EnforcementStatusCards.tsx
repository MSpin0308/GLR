import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Building2, Landmark, Home } from "lucide-react";
import { toast } from "sonner";

interface EnforcementAction {
  id: string;
  action_type: string;
  status: string;
  filed_at: string | null;
  court_filing_date: string | null;
  next_action_date: string | null;
  renewal_due_date: string | null;
  amount_collected: number | null;
  metadata: any;
}

interface EnforcementStatusCardsProps {
  caseId: string;
}

const actionTypeConfig: Record<string, { label: string; icon: any; color: string }> = {
  wage_garnishment: { label: "Wage Garnishment", icon: Building2, color: "text-blue-600" },
  bank_levy: { label: "Bank Levy", icon: Landmark, color: "text-green-600" },
  property_lien: { label: "Property Lien", icon: Home, color: "text-purple-600" },
  debtor_exam: { label: "Debtor Examination", icon: AlertCircle, color: "text-orange-600" },
};

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-yellow-500" },
  filed: { label: "Filed", color: "bg-blue-500" },
  served: { label: "Served", color: "bg-indigo-500" },
  active: { label: "Active", color: "bg-green-500" },
  satisfied: { label: "Satisfied", color: "bg-emerald-500" },
  released: { label: "Released", color: "bg-gray-500" },
  failed: { label: "Failed", color: "bg-red-500" },
};

export default function EnforcementStatusCards({ caseId }: EnforcementStatusCardsProps) {
  const [enforcements, setEnforcements] = useState<EnforcementAction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEnforcements();
  }, [caseId]);

  const fetchEnforcements = async () => {
    try {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select("*")
        .eq("case_id", caseId)
        .neq("status", "draft")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setEnforcements(data || []);
    } catch (error: any) {
      console.error("Error fetching enforcements:", error);
      toast.error("Failed to load enforcement actions");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Loading enforcement actions...</p>
        </CardContent>
      </Card>
    );
  }

  if (enforcements.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Enforcement Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No enforcement actions have been filed yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Enforcement Actions</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {enforcements.map((enforcement) => {
          const typeConfig = actionTypeConfig[enforcement.action_type] || {
            label: enforcement.action_type,
            icon: AlertCircle,
            color: "text-gray-600",
          };
          const statusInfo = statusConfig[enforcement.status] || {
            label: enforcement.status,
            color: "bg-gray-500",
          };
          const Icon = typeConfig.icon;

          return (
            <Card key={enforcement.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-5 w-5 ${typeConfig.color}`} />
                    <CardTitle className="text-base">{typeConfig.label}</CardTitle>
                  </div>
                  <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {enforcement.filed_at && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Filed:</span>
                    <span className="font-medium">
                      {new Date(enforcement.filed_at).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {enforcement.court_filing_date && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Court Filing:</span>
                    <span className="font-medium">
                      {new Date(enforcement.court_filing_date).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {enforcement.amount_collected && enforcement.amount_collected > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Collected:</span>
                    <span className="font-semibold text-green-600">
                      ${enforcement.amount_collected.toLocaleString()}
                    </span>
                  </div>
                )}
                {enforcement.renewal_due_date && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Renewal Due:</span>
                    <span className="font-medium">
                      {new Date(enforcement.renewal_due_date).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {enforcement.next_action_date && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Next Action:</span>
                    <span className="font-medium">
                      {new Date(enforcement.next_action_date).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {enforcement.metadata && enforcement.metadata.employer_name && (
                  <div className="mt-2 pt-2 border-t">
                    <p className="text-muted-foreground text-xs">
                      Employer: {enforcement.metadata.employer_name}
                    </p>
                  </div>
                )}
                {enforcement.metadata && enforcement.metadata.bank_name && (
                  <div className="mt-2 pt-2 border-t">
                    <p className="text-muted-foreground text-xs">
                      Bank: {enforcement.metadata.bank_name}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
