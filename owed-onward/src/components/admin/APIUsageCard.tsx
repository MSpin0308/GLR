import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Brain, Search, Zap, DollarSign, TrendingUp, Calendar, AlertCircle } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";

interface CatalogItem {
  id: string;
  name: string;
  category: string | null;
  cost_type: string | null;
  our_cost_cents: number | null;
  markup_type: string | null;
  markup_value: number | null;
}

interface UsageStats {
  service: string;
  count: number;
  ourCost: number;
  billedAmount: number;
  costType: string;
}

export function APIUsageCard() {
  // Fetch cost catalog for pricing reference
  const { data: costCatalog } = useQuery({
    queryKey: ["cost-catalog-api"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cost_catalog")
        .select("id, name, category, cost_type, our_cost_cents, markup_type, markup_value")
        .in("category", ["api_search", "skip_trace", "ai_services"]);
      
      if (error) throw error;
      return (data || []) as CatalogItem[];
    },
  });

  // Fetch research log for API usage stats
  const { data: researchLogs, isLoading: logsLoading } = useQuery({
    queryKey: ["api-usage-stats"],
    queryFn: async () => {
      const startDate = format(startOfMonth(new Date()), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');
      
      const { data, error } = await supabase
        .from("debtor_research_log")
        .select("research_type, cost_dollars, billed_amount, created_at")
        .gte("created_at", startDate)
        .lte("created_at", endDate);
      
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch last month for comparison
  const { data: lastMonthLogs } = useQuery({
    queryKey: ["api-usage-stats-last-month"],
    queryFn: async () => {
      const lastMonth = subMonths(new Date(), 1);
      const startDate = format(startOfMonth(lastMonth), 'yyyy-MM-dd');
      const endDate = format(endOfMonth(lastMonth), 'yyyy-MM-dd');
      
      const { data, error } = await supabase
        .from("debtor_research_log")
        .select("research_type, cost_dollars, billed_amount")
        .gte("created_at", startDate)
        .lte("created_at", endDate);
      
      if (error) throw error;
      return data || [];
    },
  });

  // Calculate billed amount from catalog pricing
  const calculateBilledAmount = (researchType: string, ourCost: number): number => {
    if (!costCatalog) return ourCost;
    
    const catalogItem = costCatalog.find(c => 
      c.name.toLowerCase().includes(researchType.replace(/_/g, ' ').toLowerCase()) ||
      researchType.toLowerCase().includes(c.name.toLowerCase().replace(/ /g, '_'))
    );
    
    if (!catalogItem) return ourCost;
    
    if (catalogItem.markup_type === 'fixed' && catalogItem.markup_value) {
      return catalogItem.markup_value;
    } else if (catalogItem.markup_type === 'multiplier' && catalogItem.markup_value) {
      return ourCost * catalogItem.markup_value;
    }
    
    return ourCost;
  };

  // Calculate usage stats by service
  const calculateStats = (logs: { research_type: string; cost_dollars: number; billed_amount?: number }[] | undefined): UsageStats[] => {
    if (!logs) return [];
    
    const statsMap = new Map<string, { count: number; ourCost: number; billedAmount: number; costType: string }>();
    
    logs.forEach(log => {
      const service = formatServiceName(log.research_type);
      const costType = getCostType(log.research_type);
      const billedAmount = log.billed_amount || calculateBilledAmount(log.research_type, log.cost_dollars || 0);
      
      const existing = statsMap.get(service) || { count: 0, ourCost: 0, billedAmount: 0, costType };
      statsMap.set(service, {
        count: existing.count + 1,
        ourCost: existing.ourCost + (log.cost_dollars || 0),
        billedAmount: existing.billedAmount + billedAmount,
        costType,
      });
    });
    
    return Array.from(statsMap.entries())
      .map(([service, stats]) => ({ service, ...stats }))
      .sort((a, b) => b.count - a.count);
  };

  const getCostType = (researchType: string): string => {
    // Map research types to cost types based on catalog
    if (!costCatalog) return 'internal_only';
    
    const catalogItem = costCatalog.find(c => 
      c.name.toLowerCase().includes(researchType.replace(/_/g, ' ').toLowerCase())
    );
    
    return catalogItem?.cost_type || 'internal_only';
  };

  const formatServiceName = (type: string): string => {
    const nameMap: Record<string, string> = {
      'osint_address': 'Address Search',
      'osint_employment': 'Employment Search',
      'osint_property': 'Property Search',
      'osint_vehicle': 'Vehicle Search',
      'osint_social': 'Social Media Search',
      'osint_legal': 'Legal Records Search',
      'osint_bank': 'Bank Search',
      'osint_relationships': 'Relationships Search',
      'tracers': 'Tracers.com',
      'tracers_full': 'Tracers Full Profile',
      'accurint': 'Accurint/LexisNexis',
      'manual_accurint': 'Accurint (Manual)',
      'work_number': 'Work Number',
      'manual_work_number': 'Work Number (Manual)',
      'photo_analysis': 'Photo Analysis (AI)',
      'ai_predictions': 'AI Predictions',
      'intelligence_analyzer': 'Intelligence Analyzer',
      'google_pse': 'Google PSE',
    };
    return nameMap[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getServiceIcon = (service: string) => {
    if (service.toLowerCase().includes('ai') || service.toLowerCase().includes('photo') || service.toLowerCase().includes('intelligence')) {
      return <Brain className="h-4 w-4 text-purple-500" />;
    }
    if (service.toLowerCase().includes('tracers') || service.toLowerCase().includes('accurint') || service.toLowerCase().includes('work number')) {
      return <Zap className="h-4 w-4 text-amber-500" />;
    }
    return <Search className="h-4 w-4 text-blue-500" />;
  };

  const getCostTypeBadge = (costType: string) => {
    switch (costType) {
      case 'internal_only':
        return <Badge variant="secondary" className="text-xs">INTERNAL</Badge>;
      case 'debtor_recoverable':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs">RECOVERABLE</Badge>;
      case 'client_billable':
        return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs">CLIENT-BILLABLE</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">{costType}</Badge>;
    }
  };

  const currentStats = calculateStats(researchLogs);
  const lastMonthStats = calculateStats(lastMonthLogs);
  
  const totalSearches = currentStats.reduce((sum, s) => sum + s.count, 0);
  const totalOurCost = currentStats.reduce((sum, s) => sum + s.ourCost, 0);
  const totalBilled = currentStats.reduce((sum, s) => sum + s.billedAmount, 0);
  const lastMonthTotal = lastMonthStats.reduce((sum, s) => sum + s.count, 0);
  const lastMonthCost = lastMonthStats.reduce((sum, s) => sum + s.ourCost, 0);
  
  const searchChange = lastMonthTotal > 0 ? ((totalSearches - lastMonthTotal) / lastMonthTotal * 100) : 0;
  const costChange = lastMonthCost > 0 ? ((totalOurCost - lastMonthCost) / lastMonthCost * 100) : 0;
  const netProfit = totalBilled - totalOurCost;

  // Group by cost type
  const internalServices = currentStats.filter(s => s.costType === 'internal_only');
  const recoverableServices = currentStats.filter(s => s.costType === 'debtor_recoverable');

  const internalCost = internalServices.reduce((sum, s) => sum + s.ourCost, 0);
  const internalBilled = internalServices.reduce((sum, s) => sum + s.billedAmount, 0);

  if (logsLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            API Usage Tracking
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              API Usage Tracking
            </CardTitle>
            <CardDescription className="flex items-center gap-2 mt-1">
              <Calendar className="h-3 w-3" />
              {format(new Date(), 'MMMM yyyy')} Usage
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats with 3-way breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Search className="h-4 w-4" />
              Total Searches
            </div>
            <div className="text-2xl font-bold mt-1">{totalSearches}</div>
            {searchChange !== 0 && (
              <div className={`text-xs flex items-center gap-1 mt-1 ${searchChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                <TrendingUp className={`h-3 w-3 ${searchChange < 0 ? 'rotate-180' : ''}`} />
                {Math.abs(searchChange).toFixed(0)}% vs last month
              </div>
            )}
          </div>
          
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <DollarSign className="h-4 w-4" />
              Our Cost
            </div>
            <div className="text-2xl font-bold mt-1 text-destructive">${totalOurCost.toFixed(2)}</div>
            {costChange !== 0 && (
              <div className={`text-xs flex items-center gap-1 mt-1 ${costChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
                <TrendingUp className={`h-3 w-3 ${costChange < 0 ? 'rotate-180' : ''}`} />
                {Math.abs(costChange).toFixed(0)}% vs last month
              </div>
            )}
          </div>

          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <DollarSign className="h-4 w-4" />
              Billed Amount
            </div>
            <div className="text-2xl font-bold mt-1 text-primary">${totalBilled.toFixed(2)}</div>
          </div>
          
          <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 text-sm">
              <AlertCircle className="h-4 w-4" />
              Internal Costs
            </div>
            <div className="text-2xl font-bold mt-1 text-gray-700 dark:text-gray-300">${internalCost.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Deducted from share
            </div>
          </div>
          
          <div className={`p-4 rounded-lg border ${netProfit >= 0 ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800'}`}>
            <div className={`flex items-center gap-2 text-sm ${netProfit >= 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
              <TrendingUp className={`h-4 w-4 ${netProfit < 0 ? 'rotate-180' : ''}`} />
              Net Margin
            </div>
            <div className={`text-2xl font-bold mt-1 ${netProfit >= 0 ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
              ${Math.abs(netProfit).toFixed(2)}
            </div>
          </div>
        </div>

        {/* Services by Type */}
        {currentStats.length > 0 && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold">Services by Type</h4>
            <div className="space-y-2">
              {currentStats.slice(0, 10).map((stat) => {
                const maxCount = Math.max(...currentStats.map(s => s.count));
                const percentage = maxCount > 0 ? (stat.count / maxCount) * 100 : 0;
                const margin = stat.billedAmount - stat.ourCost;
                
                return (
                  <div key={stat.service} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getServiceIcon(stat.service)}
                        <span className="text-sm">{stat.service}</span>
                        {getCostTypeBadge(stat.costType)}
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <Badge variant="outline">{stat.count}</Badge>
                        <span className="text-muted-foreground w-20 text-right">
                          ${stat.ourCost.toFixed(2)}
                        </span>
                        <span className="text-primary w-20 text-right">
                          ${stat.billedAmount.toFixed(2)}
                        </span>
                        <span className={`w-16 text-right font-medium ${margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {margin >= 0 ? '+' : ''}${margin.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-1.5" />
                  </div>
                );
              })}
            </div>
            
            {/* Column Headers */}
            <div className="flex justify-end gap-4 text-xs text-muted-foreground border-t pt-2">
              <span className="w-10 text-center">Count</span>
              <span className="w-20 text-right">Our Cost</span>
              <span className="w-20 text-right">Billed</span>
              <span className="w-16 text-right">Margin</span>
            </div>
          </div>
        )}

        {currentStats.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No API usage recorded this month</p>
            <p className="text-sm mt-1">Usage will appear here as searches are performed</p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Costs and billing amounts are pulled from the Cost Catalog. Internal costs are deducted from your share before commission split.
        </p>
      </CardContent>
    </Card>
  );
}
