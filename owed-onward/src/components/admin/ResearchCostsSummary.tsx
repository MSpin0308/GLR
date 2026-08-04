import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface ResearchCostsSummaryProps {
  caseId: string;
}

export function ResearchCostsSummary({ caseId }: ResearchCostsSummaryProps) {
  const { data: researchLog } = useQuery({
    queryKey: ['research-costs', caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('debtor_research_log')
        .select('*')
        .eq('case_id', caseId);

      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const totalCost = researchLog?.reduce((sum, log) => sum + (log.cost_dollars || 0), 0) || 0;
  const totalBilled = researchLog?.reduce((sum, log) => sum + (log.billed_amount || 0), 0) || 0;
  const profit = totalBilled - totalCost;
  const profitMargin = totalBilled > 0 ? (profit / totalBilled) * 100 : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Research & Skiptracing Costs
        </CardTitle>
        <CardDescription>
          Billable costs tracked automatically
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold text-destructive">
              ${totalCost.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Billed</p>
            <p className="text-2xl font-bold text-primary">
              ${totalBilled.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Profit</p>
            <p className={`text-2xl font-bold flex items-center gap-1 ${
              profit >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {profit >= 0 ? (
                <TrendingUp className="h-5 w-5" />
              ) : (
                <TrendingDown className="h-5 w-5" />
              )}
              ${Math.abs(profit).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Profit Margin:</span>
            <span className={`font-medium ${
              profitMargin >= 50 ? 'text-green-600' : profitMargin >= 30 ? 'text-yellow-600' : 'text-red-600'
            }`}>
              {profitMargin.toFixed(1)}%
            </span>
          </div>
        </div>

        {researchLog && researchLog.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm font-medium mb-2">Recent Searches:</p>
            <div className="space-y-1">
              {researchLog.slice(0, 5).map((log) => (
                <div key={log.id} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{log.research_type}</span>
                  <span className="font-medium">
                    ${log.cost_dollars.toFixed(2)} → ${log.billed_amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-4">
          These costs are automatically tracked and included in commission calculations. 
          Costs billable to debtor will be recovered from collections.
        </p>
      </CardContent>
    </Card>
  );
}
