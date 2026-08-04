import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AlertCircle, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface CaseCost {
  id: string;
  vendor: string;
  cost_type: string;
  description: string;
  amount: number;
  billable_to_client: boolean;
  billable_to_debtor: boolean;
  billable_category: string;
  state_statute_reference: string;
  incurred_at: string;
}

interface CostsAdvancedLedgerProps {
  caseId: string;
}

export default function CostsAdvancedLedger({ caseId }: CostsAdvancedLedgerProps) {
  const [costs, setCosts] = useState<CaseCost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCosts();
  }, [caseId]);

  const fetchCosts = async () => {
    try {
      const { data, error } = await supabase
        .from("case_costs")
        .select("*")
        .eq("case_id", caseId)
        .eq("billable_to_client", true)
        .order("incurred_at", { ascending: false });

      if (error) throw error;
      setCosts(data || []);
    } catch (error: any) {
      console.error("Error fetching costs:", error);
      toast.error("Failed to load costs");
    } finally {
      setLoading(false);
    }
  };

  const recoverableCosts = costs.filter(cost => cost.billable_to_debtor);
  const nonRecoverableCosts = costs.filter(cost => !cost.billable_to_debtor);

  const totalRecoverable = recoverableCosts.reduce((sum, cost) => sum + Number(cost.amount), 0);
  const totalNonRecoverable = nonRecoverableCosts.reduce((sum, cost) => sum + Number(cost.amount), 0);
  const totalCosts = totalRecoverable + totalNonRecoverable;

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Loading costs...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Costs Advanced</CardTitle>
        <p className="text-sm text-muted-foreground">
          Cost breakdown showing recoverable vs non-recoverable amounts
        </p>
      </CardHeader>
      <CardContent>
        {costs.length === 0 ? (
          <p className="text-muted-foreground text-sm">No costs have been recorded yet.</p>
        ) : (
          <>
            <Alert className="mb-4">
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Recoverable costs</strong> (court fees, service fees) can be added to the judgment and collected from the debtor.
                <strong> Non-recoverable costs</strong> (skiptracing, databases) are recovered only from your share of collections.
              </AlertDescription>
            </Alert>

            {/* Recoverable Costs Section */}
            {recoverableCosts.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold mb-2 text-green-600">
                  Recoverable from Debtor (Added to Judgment)
                </h3>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Statute</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recoverableCosts.map((cost) => (
                        <TableRow key={cost.id}>
                          <TableCell className="text-sm">
                            {new Date(cost.incurred_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="border-green-600 text-green-600">
                              {cost.vendor}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            <div>
                              <p className="font-medium">{cost.cost_type}</p>
                              <p className="text-muted-foreground text-xs">{cost.description}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {cost.state_statute_reference || "N/A"}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ${Number(cost.amount).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="mt-2 text-right">
                  <p className="text-sm text-muted-foreground">Subtotal Recoverable</p>
                  <p className="text-lg font-bold text-green-600">${totalRecoverable.toFixed(2)}</p>
                </div>
              </div>
            )}

            {/* Non-Recoverable Costs Section */}
            {nonRecoverableCosts.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold mb-2 text-orange-600">
                  Non-Recoverable (Deducted from Your Share)
                </h3>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {nonRecoverableCosts.map((cost) => (
                        <TableRow key={cost.id}>
                          <TableCell className="text-sm">
                            {new Date(cost.incurred_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="border-orange-600 text-orange-600">
                              {cost.vendor}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            <div>
                              <p className="font-medium">{cost.cost_type}</p>
                              <p className="text-muted-foreground text-xs">{cost.description}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ${Number(cost.amount).toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="mt-2 text-right">
                  <p className="text-sm text-muted-foreground">Subtotal Non-Recoverable</p>
                  <p className="text-lg font-bold text-orange-600">${totalNonRecoverable.toFixed(2)}</p>
                </div>
              </div>
            )}

            <div className="pt-4 border-t flex justify-between items-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4" />
                <span>Recoverable costs added to judgment, non-recoverable deducted from collections</span>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Costs Advanced</p>
                <p className="text-2xl font-bold">${totalCosts.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  ${totalRecoverable.toFixed(2)} from debtor + ${totalNonRecoverable.toFixed(2)} from your share
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
