import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { DollarSign, TrendingUp, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface CaseFinancials {
  balance_principal: number;
  balance_interest: number;
  balance_costs: number;
  balance_total: number;
  total_costs_billable: number;
  costs_to_recover: number;
  total_collected: number;
  net_to_client: number;
  net_to_jrs: number;
  gross_profit: number;
}

interface CaseCost {
  id: string;
  vendor: string;
  cost_type: string;
  cost_recovery_type: string;
  description: string;
  amount: number;
  incurred_at: string;
  billable_to_client: boolean;
  reimbursable_from_collection: boolean;
}

interface CaseFinancialsCardProps {
  caseId: string;
}

export function CaseFinancialsCard({ caseId }: CaseFinancialsCardProps) {
  const [financials, setFinancials] = useState<CaseFinancials | null>(null);
  const [costs, setCosts] = useState<CaseCost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCostBreakdown, setShowCostBreakdown] = useState(false);
  
  // Calculate cost buckets
  const jrsReimbursementCosts = costs.filter(c => c.cost_recovery_type === 'jrs_reimbursement').reduce((sum, c) => sum + c.amount, 0);
  const clientBillableCosts = costs.filter(c => c.cost_recovery_type === 'client_billable').reduce((sum, c) => sum + c.amount, 0);
  const clientBillableFees = clientBillableCosts * 1.5; // 1.5x markup
  const otherCosts = costs.filter(c => c.cost_recovery_type === 'recoverable').reduce((sum, c) => sum + c.amount, 0);

  useEffect(() => {
    fetchFinancials();
    fetchCosts();
  }, [caseId]);

  const fetchFinancials = async () => {
    try {
      const { data, error } = await supabase
        .from("v_case_financials")
        .select("*")
        .eq("case_id", caseId)
        .single();

      if (error) throw error;
      setFinancials(data);
    } catch (error) {
      console.error("Error fetching financials:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCosts = async () => {
    try {
      const { data, error } = await supabase
        .from("case_costs")
        .select("*")
        .eq("case_id", caseId)
        .order("incurred_at", { ascending: false });

      if (error) throw error;
      setCosts(data || []);
    } catch (error) {
      console.error("Error fetching costs:", error);
    }
  };

  if (loading || !financials) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">Loading financials...</div>
        </CardContent>
      </Card>
    );
  }

  const collectionProgress = financials.balance_total > 0
    ? Math.min(100, (financials.total_collected / financials.balance_total) * 100)
    : 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Case Financials
          </div>
          <Dialog open={showCostBreakdown} onOpenChange={setShowCostBreakdown}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <FileText className="h-4 w-4" />
                Cost Breakdown
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Cost Breakdown</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* JRS Reimbursement Costs */}
                <div>
                  <h4 className="font-semibold mb-2">Court Fees (100% Reimbursable to JRS)</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {costs.filter(c => c.cost_recovery_type === 'jrs_reimbursement').map((cost) => (
                        <TableRow key={cost.id}>
                          <TableCell className="text-sm">
                            {new Date(cost.incurred_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-sm">{cost.vendor}</TableCell>
                          <TableCell className="text-sm">{cost.cost_type}</TableCell>
                          <TableCell className="text-sm text-right">
                            {formatCurrency(cost.amount)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {costs.filter(c => c.cost_recovery_type === 'jrs_reimbursement').length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground">
                            No court fees recorded
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  <div className="flex justify-between items-center pt-2 border-t font-semibold text-sm">
                    <span>Total Court Fees:</span>
                    <span>{formatCurrency(jrsReimbursementCosts)}</span>
                  </div>
                </div>

                {/* Client Billable Costs */}
                <div>
                  <h4 className="font-semibold mb-2">Research Costs (Billed to Client at 1.5x)</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Billed (1.5x)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {costs.filter(c => c.cost_recovery_type === 'client_billable').map((cost) => (
                        <TableRow key={cost.id}>
                          <TableCell className="text-sm">
                            {new Date(cost.incurred_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-sm">{cost.cost_type}</TableCell>
                          <TableCell className="text-sm text-right">
                            {formatCurrency(cost.amount)}
                          </TableCell>
                          <TableCell className="text-sm text-right font-semibold">
                            {formatCurrency(cost.amount * 1.5)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {costs.filter(c => c.cost_recovery_type === 'client_billable').length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground">
                            No research costs recorded
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  <div className="flex justify-between items-center pt-2 border-t font-semibold text-sm">
                    <span>Total Research Fee Billed:</span>
                    <span>{formatCurrency(clientBillableFees)}</span>
                  </div>
                </div>

                {/* Other Costs */}
                {otherCosts > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2">Other Recoverable Costs</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {costs.filter(c => c.cost_recovery_type === 'recoverable').map((cost) => (
                          <TableRow key={cost.id}>
                            <TableCell className="text-sm">
                              {new Date(cost.incurred_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-sm">{cost.cost_type}</TableCell>
                            <TableCell className="text-sm">{cost.description}</TableCell>
                            <TableCell className="text-sm text-right">
                              {formatCurrency(cost.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <div className="flex justify-between items-center pt-2 border-t font-semibold text-sm">
                      <span>Total Other Costs:</span>
                      <span>{formatCurrency(otherCosts)}</span>
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Collection Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Collection Progress</span>
            <span className="font-semibold">{collectionProgress.toFixed(1)}%</span>
          </div>
          <Progress value={collectionProgress} className="h-2" />
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Total Owed</div>
            <div className="text-lg font-bold">{formatCurrency(financials.balance_total)}</div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Collected</div>
            <div className="text-lg font-bold text-green-600">
              {formatCurrency(financials.total_collected)}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Court Fees (JRS)</div>
            <div className="text-lg font-bold text-blue-600">
              {formatCurrency(jrsReimbursementCosts)}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Research Billed</div>
            <div className="text-lg font-bold text-purple-600">
              {formatCurrency(clientBillableFees)}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Other Costs</div>
            <div className="text-lg font-bold text-orange-600">
              {formatCurrency(otherCosts)}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Net to Client</div>
            <div className="text-lg font-bold text-primary">
              {formatCurrency(financials.net_to_client)}
            </div>
          </div>
        </div>

        {/* Breakdown */}
        <div className="space-y-2 pt-4 border-t">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Principal</span>
            <span>{formatCurrency(financials.balance_principal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Interest Accrued</span>
            <span>{formatCurrency(financials.balance_interest)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Court Costs</span>
            <span>{formatCurrency(financials.balance_costs)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Costs to Recover</span>
            <span className="text-orange-600">{formatCurrency(financials.costs_to_recover)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
