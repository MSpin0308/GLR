import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DollarSign, ChevronDown, TrendingUp, TrendingDown, RefreshCw, AlertCircle, CheckCircle2, CreditCard } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { QuickPaymentRecorder } from "@/components/admin/QuickPaymentRecorder";
import { getStateConfig } from "@/lib/stateConfig";

interface CaseCostsCardProps {
  caseId: string;
  stateCode: string;
}

export function CaseCostsCard({ caseId, stateCode }: CaseCostsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const stateConfig = getStateConfig(stateCode);

  // Fetch research costs
  const { data: researchLog, refetch: refetchResearch } = useQuery({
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

  // Fetch case costs with catalog reference
  const { data: caseCosts, refetch: refetchCosts } = useQuery({
    queryKey: ['case-costs', caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('case_costs')
        .select(`
          *,
          cost_catalog:cost_catalog_id (
            name,
            cost_type,
            category
          )
        `)
        .eq('case_id', caseId)
        .order('incurred_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Calculate totals by 3-way classification
  const totalResearchCost = researchLog?.reduce((sum, log) => sum + (log.cost_dollars || 0), 0) || 0;
  const totalResearchBilled = researchLog?.reduce((sum, log) => sum + (log.billed_amount || 0), 0) || 0;
  const researchProfit = totalResearchBilled - totalResearchCost;

  // Group case costs by cost_recovery_type (maps to cost_type)
  const internalCosts = caseCosts?.filter(c => 
    c.cost_recovery_type === 'internal' || 
    c.cost_recovery_type === 'internal_only' ||
    (c.cost_catalog as any)?.cost_type === 'internal_only'
  ).reduce((sum, c) => sum + c.amount, 0) || 0;

  const recoverableCosts = caseCosts?.filter(c => 
    c.cost_recovery_type === 'recoverable' || 
    c.cost_recovery_type === 'jrs_reimbursement' ||
    c.cost_recovery_type === 'debtor_recoverable' ||
    (c.cost_catalog as any)?.cost_type === 'debtor_recoverable'
  ).reduce((sum, c) => sum + c.amount, 0) || 0;

  const clientBillableCosts = caseCosts?.filter(c => 
    c.cost_recovery_type === 'client_billable' ||
    (c.cost_catalog as any)?.cost_type === 'client_billable'
  ).reduce((sum, c) => sum + c.amount, 0) || 0;

  const totalCaseCosts = (caseCosts?.reduce((sum, c) => sum + c.amount, 0) || 0);
  const totalInternalAll = internalCosts + totalResearchCost;

  const handleRefresh = () => {
    refetchResearch();
    refetchCosts();
  };

  const getCostTypeBadge = (cost: any) => {
    const costType = cost.cost_recovery_type || (cost.cost_catalog as any)?.cost_type;
    
    switch (costType) {
      case 'internal':
      case 'internal_only':
        return <Badge variant="secondary" className="text-xs">INTERNAL</Badge>;
      case 'recoverable':
      case 'jrs_reimbursement':
      case 'debtor_recoverable':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">RECOVERABLE</Badge>;
      case 'client_billable':
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs">CLIENT-BILLABLE</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{costType || 'Unknown'}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Case Costs Summary
          </div>
          <div className="flex items-center gap-2">
            <QuickPaymentRecorder caseId={caseId} onPaymentRecorded={() => { refetchResearch(); refetchCosts(); }} />
            <Button variant="ghost" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 3-Way Cost Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Internal Costs (deducted from share) */}
          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
              <AlertCircle className="h-3 w-3" />
              Internal Costs
            </div>
            <p className="text-lg font-bold text-gray-700 dark:text-gray-300">${totalInternalAll.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">Deducted from share</p>
          </div>
          
          {/* Recoverable Costs (added to judgment) */}
          <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-1 text-xs text-green-700 dark:text-green-400">
              <CheckCircle2 className="h-3 w-3" />
              Recoverable
            </div>
            <p className="text-lg font-bold text-green-700 dark:text-green-300">${recoverableCosts.toFixed(2)}</p>
            <p className="text-xs text-green-600 dark:text-green-500 mt-1">Added to judgment</p>
          </div>
          
          {/* Client-Billable Costs */}
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-1 text-xs text-blue-700 dark:text-blue-400">
              <CreditCard className="h-3 w-3" />
              Client-Billable
            </div>
            <p className="text-lg font-bold text-blue-700 dark:text-blue-300">${clientBillableCosts.toFixed(2)}</p>
            <p className="text-xs text-blue-600 dark:text-blue-500 mt-1">Charged to client</p>
          </div>
          
          {/* Research Profit */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {researchProfit >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              Research Margin
            </div>
            <p className={`text-lg font-bold ${researchProfit >= 0 ? 'text-green-600' : 'text-destructive'}`}>
              ${Math.abs(researchProfit).toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Billed - Cost</p>
          </div>
        </div>

        {/* Commission Impact Summary */}
        <div className="p-3 bg-muted/30 rounded-lg border">
          <p className="text-sm font-medium mb-2">Commission Calculation Impact</p>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Recoverable (reimbursed first)</p>
              <p className="font-medium text-green-600">+${recoverableCosts.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Internal (deducted from base)</p>
              <p className="font-medium text-destructive">-${totalInternalAll.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Net cost impact</p>
              <p className={`font-medium ${recoverableCosts - totalInternalAll >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                ${(recoverableCosts - totalInternalAll).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* Collapsible Details */}
        <Collapsible open={expanded} onOpenChange={setExpanded}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between">
              <span>View Cost Details ({(caseCosts?.length || 0) + (researchLog?.length || 0)} items)</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 pt-4">
            {/* Internal Research Costs */}
            {researchLog && researchLog.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">INTERNAL</Badge>
                  Research Costs
                </p>
                <div className="space-y-1">
                  {researchLog.slice(0, 5).map((log) => (
                    <div key={log.id} className="flex justify-between text-sm p-2 bg-gray-50 dark:bg-gray-800/50 rounded border border-gray-200 dark:border-gray-700">
                      <span className="text-muted-foreground">{log.research_type.replace(/_/g, ' ')}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-destructive">${log.cost_dollars?.toFixed(2) || '0.00'}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className="text-primary">${log.billed_amount?.toFixed(2) || '0.00'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recorded Case Costs by Type */}
            {caseCosts && caseCosts.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Recorded Costs</p>
                <div className="space-y-1">
                  {caseCosts.map((cost) => (
                    <div key={cost.id} className="flex justify-between text-sm p-2 bg-muted/30 rounded">
                      <div className="flex items-center gap-2">
                        <span>{cost.cost_type || (cost.cost_catalog as any)?.name || 'Unknown'}</span>
                        {getCostTypeBadge(cost)}
                      </div>
                      <span className="font-medium">${cost.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Filing Fees Reference */}
            {stateConfig && (
              <div>
                <p className="text-sm font-medium mb-2">{stateConfig.name} Filing Fees (Reference)</p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 bg-muted/30 rounded text-center">
                    <p className="text-xs text-muted-foreground">Garnishment</p>
                    <p className="font-bold">${stateConfig.filingFeesDetailed.writOfGarnishment}</p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded text-center">
                    <p className="text-xs text-muted-foreground">Bank Levy</p>
                    <p className="font-bold">${stateConfig.filingFeesDetailed.bankLevy}</p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded text-center">
                    <p className="text-xs text-muted-foreground">Abstract</p>
                    <p className="font-bold">${stateConfig.filingFeesDetailed.abstract}</p>
                  </div>
                </div>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
