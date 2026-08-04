import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DollarSign, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import CostsAdvancedLedger from "./CostsAdvancedLedger";

interface FinancialData {
  original_judgment: number;
  interest_accrued: number;
  court_fee_reimbursement: number;
  research_costs: number;
  recoverable_costs: number;
  total_owed: number;
  collected: number;
  costs_recovered: number;
  net_to_client: number;
  commission_rate: number;
}

interface FinancialSummaryProps {
  caseId: string;
}

export default function FinancialSummary({ caseId }: FinancialSummaryProps) {
  const [financial, setFinancial] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFinancials();
  }, [caseId]);

  const fetchFinancials = async () => {
    try {
      // Fetch from v_case_financials view
      const { data: viewData, error: viewError } = await supabase
        .from("v_case_financials")
        .select("*")
        .eq("case_id", caseId)
        .single();

      if (viewError) throw viewError;

      // Fetch case for original judgment and commission rate
      const { data: caseData, error: caseError } = await supabase
        .from("cases")
        .select("original_judgment_amount, commission_rate_snapshot")
        .eq("id", caseId)
        .single();

      if (caseError) throw caseError;

      // Fetch costs by category
      const { data: costsData, error: costsError } = await supabase
        .from("case_costs")
        .select("amount, cost_recovery_type")
        .eq("case_id", caseId);

      if (costsError) throw costsError;

      // Calculate costs by category
      const courtFeeReimbursement = (costsData || [])
        .filter((c) => c.cost_recovery_type === "jrs_reimbursement")
        .reduce((sum, c) => sum + Number(c.amount), 0);

      const researchCosts = (costsData || [])
        .filter((c) => c.cost_recovery_type === "client_billable")
        .reduce((sum, c) => sum + Number(c.amount), 0);

      const recoverableCosts = (costsData || [])
        .filter((c) => c.cost_recovery_type === "recoverable" || !c.cost_recovery_type)
        .reduce((sum, c) => sum + Number(c.amount), 0);

      const commissionRate = caseData.commission_rate_snapshot || 0.25;
      const collected = Number(viewData.total_collected || 0);
      const costsRecovered = Math.min(
        Number(viewData.costs_to_recover || 0),
        collected
      );
      const netAfterCosts = collected - costsRecovered;
      const commission = netAfterCosts * commissionRate;
      const netToClient = netAfterCosts - commission;

      setFinancial({
        original_judgment: Number(caseData.original_judgment_amount),
        interest_accrued: Number(viewData.balance_interest || 0),
        court_fee_reimbursement: courtFeeReimbursement,
        research_costs: researchCosts,
        recoverable_costs: recoverableCosts,
        total_owed: Number(viewData.balance_total || 0),
        collected: collected,
        costs_recovered: costsRecovered,
        net_to_client: netToClient,
        commission_rate: commissionRate * 100,
      });
    } catch (error: any) {
      console.error("Error fetching financials:", error);
      toast.error("Failed to load financial data");
    } finally {
      setLoading(false);
    }
  };

  if (loading || !financial) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Loading financial summary...</p>
        </CardContent>
      </Card>
    );
  }

  const collectionProgress = financial.total_owed > 0
    ? (financial.collected / financial.total_owed) * 100
    : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Financial Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Original Judgment</p>
            <p className="text-2xl font-bold">
              ${financial.original_judgment.toLocaleString()}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Interest Accrued</p>
            <p className="text-2xl font-bold text-orange-600">
              +${financial.interest_accrued.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t">
          <div className="flex justify-between mb-2">
            <p className="text-sm font-medium">Total Owed</p>
            <p className="text-xl font-bold">
              ${financial.total_owed.toLocaleString()}
            </p>
          </div>
          <div className="space-y-1 text-sm text-muted-foreground">
            <div className="flex justify-between">
              <span>Court Fees (JRS Reimbursement)</span>
              <span>${financial.court_fee_reimbursement.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Research Costs (Billable to Client)</span>
              <span>${financial.research_costs.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Other Recoverable Costs</span>
              <span>${financial.recoverable_costs.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Collection Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Collection Progress</span>
            <span className="font-semibold">{collectionProgress.toFixed(1)}%</span>
          </div>
          <Progress value={collectionProgress} className="h-2" />
        </div>

        {/* Collections Breakdown */}
        <div className="rounded-lg bg-muted p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span>Collected</span>
            <span className="font-semibold text-green-600">
              ${financial.collected.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Less: Costs Recovered</span>
            <span>-${financial.costs_recovered.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Less: Commission ({financial.commission_rate}%)</span>
            <span>
              -${((financial.collected - financial.costs_recovered) * (financial.commission_rate / 100)).toFixed(2)}
            </span>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="flex justify-between items-center">
              <span className="font-semibold">Net to You</span>
              <div className="text-right">
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <span className="text-xl font-bold text-green-600">
                    ${financial.net_to_client.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* View Cost Breakdown */}
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              View Cost Breakdown
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detailed Cost Breakdown</DialogTitle>
            </DialogHeader>
            <CostsAdvancedLedger caseId={caseId} />
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
