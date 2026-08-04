import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { 
  History, 
  ChevronDown, 
  ChevronUp, 
  DollarSign, 
  FileText, 
  ArrowUpRight, 
  ArrowDownRight,
  Minus,
  Loader2,
  Calendar
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface TraceRun {
  id: string;
  case_id: string;
  provider: string;
  search_type: string;
  status: string;
  cost_cents: number;
  leads_created_count: number;
  search_params: any;
  raw_payload: any;
  requested_at: string;
  completed_at: string | null;
}

interface SearchComparison {
  category: string;
  previous: number;
  current: number;
  change: number;
}

interface TracersSearchHistoryProps {
  caseId: string;
}

const providerLabels: Record<string, string> = {
  tracers: "Tracers.com",
  tlo: "TLO",
  accurint: "Accurint",
  work_number: "Work Number"
};

const statusColors: Record<string, string> = {
  completed: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30",
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
  failed: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
  partial: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30"
};

export function TracersSearchHistory({ caseId }: TracersSearchHistoryProps) {
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [compareToRun, setCompareToRun] = useState<string | null>(null);
  const [expandedRuns, setExpandedRuns] = useState<Set<string>>(new Set());

  const { data: traceRuns, isLoading } = useQuery({
    queryKey: ["trace-runs", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trace_runs")
        .select("*")
        .eq("case_id", caseId)
        .order("requested_at", { ascending: false });
      if (error) throw error;
      return data as TraceRun[];
    },
    enabled: !!caseId,
  });

  // Get lead counts per category for a specific trace run
  const { data: runLeadCounts } = useQuery({
    queryKey: ["trace-run-leads", caseId, selectedRun],
    queryFn: async () => {
      if (!selectedRun) return null;
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("lead_type")
        .eq("case_id", caseId)
        .eq("trace_run_id", selectedRun);
      if (error) throw error;
      
      const counts: Record<string, number> = {};
      data?.forEach(lead => {
        counts[lead.lead_type] = (counts[lead.lead_type] || 0) + 1;
      });
      return counts;
    },
    enabled: !!selectedRun,
  });

  // Get comparison data when two runs selected
  const { data: comparisonData } = useQuery({
    queryKey: ["trace-run-comparison", caseId, selectedRun, compareToRun],
    queryFn: async () => {
      if (!selectedRun || !compareToRun) return null;
      
      const [currentLeads, previousLeads] = await Promise.all([
        supabase
          .from("debtor_intelligence_leads")
          .select("lead_type")
          .eq("case_id", caseId)
          .eq("trace_run_id", selectedRun),
        supabase
          .from("debtor_intelligence_leads")
          .select("lead_type")
          .eq("case_id", caseId)
          .eq("trace_run_id", compareToRun)
      ]);

      const currentCounts: Record<string, number> = {};
      const previousCounts: Record<string, number> = {};
      
      currentLeads.data?.forEach(lead => {
        currentCounts[lead.lead_type] = (currentCounts[lead.lead_type] || 0) + 1;
      });
      
      previousLeads.data?.forEach(lead => {
        previousCounts[lead.lead_type] = (previousCounts[lead.lead_type] || 0) + 1;
      });

      const allCategories = new Set([...Object.keys(currentCounts), ...Object.keys(previousCounts)]);
      const comparison: SearchComparison[] = [];
      
      allCategories.forEach(cat => {
        comparison.push({
          category: cat,
          previous: previousCounts[cat] || 0,
          current: currentCounts[cat] || 0,
          change: (currentCounts[cat] || 0) - (previousCounts[cat] || 0)
        });
      });

      return comparison.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    },
    enabled: !!selectedRun && !!compareToRun,
  });

  const toggleExpanded = (runId: string) => {
    const newSet = new Set(expandedRuns);
    if (newSet.has(runId)) {
      newSet.delete(runId);
    } else {
      newSet.add(runId);
    }
    setExpandedRuns(newSet);
  };

  const formatCost = (cents: number) => {
    return `$${(cents / 100).toFixed(2)}`;
  };

  const totalCost = traceRuns?.reduce((sum, run) => sum + (run.cost_cents || 0), 0) || 0;
  const totalLeads = traceRuns?.reduce((sum, run) => sum + (run.leads_created_count || 0), 0) || 0;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (!traceRuns || traceRuns.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <History className="h-4 w-4" />
            Search History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No skip-trace searches recorded yet
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <History className="h-4 w-4" />
            Search History
            <Badge variant="secondary" className="ml-1">{traceRuns.length}</Badge>
          </CardTitle>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              <DollarSign className="h-3 w-3" />
              Total: {formatCost(totalCost)}
            </span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <FileText className="h-3 w-3" />
              {totalLeads} leads
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comparison Selector */}
        {traceRuns.length >= 2 && (
          <div className="grid grid-cols-2 gap-2 p-2 bg-muted/30 rounded-lg">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Compare From</label>
              <Select value={compareToRun || ""} onValueChange={setCompareToRun}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Previous search" />
                </SelectTrigger>
                <SelectContent>
                  {traceRuns.slice(1).map(run => (
                    <SelectItem key={run.id} value={run.id}>
                      {format(new Date(run.requested_at), "MMM d, yyyy")} - {providerLabels[run.provider] || run.provider}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Compare To</label>
              <Select value={selectedRun || ""} onValueChange={setSelectedRun}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Current search" />
                </SelectTrigger>
                <SelectContent>
                  {traceRuns.map(run => (
                    <SelectItem key={run.id} value={run.id}>
                      {format(new Date(run.requested_at), "MMM d, yyyy")} - {providerLabels[run.provider] || run.provider}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* Comparison Results */}
        {comparisonData && comparisonData.length > 0 && (
          <div className="p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
            <h4 className="text-xs font-medium mb-2 text-blue-700 dark:text-blue-400">Changes Between Searches</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {comparisonData.map(item => (
                <div key={item.category} className="flex items-center justify-between p-2 bg-background rounded text-xs">
                  <span className="capitalize">{item.category.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-muted-foreground">{item.previous}</span>
                    <span>→</span>
                    <span className="font-medium">{item.current}</span>
                    {item.change !== 0 && (
                      <Badge 
                        variant="outline" 
                        className={item.change > 0 
                          ? "text-green-600 border-green-500/30 h-5 px-1" 
                          : "text-red-600 border-red-500/30 h-5 px-1"
                        }
                      >
                        {item.change > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {Math.abs(item.change)}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Search Timeline */}
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {traceRuns.map((run, index) => {
            const isExpanded = expandedRuns.has(run.id);
            const isLatest = index === 0;
            
            return (
              <Collapsible key={run.id} open={isExpanded} onOpenChange={() => toggleExpanded(run.id)}>
                <div className={`border rounded-lg ${isLatest ? 'border-primary/50 bg-primary/5' : ''}`}>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-between p-3 h-auto hover:bg-transparent"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-start">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {providerLabels[run.provider] || run.provider}
                            </span>
                            {isLatest && (
                              <Badge variant="default" className="text-[10px] h-4">Latest</Badge>
                            )}
                            <Badge variant="outline" className={`text-[10px] h-4 ${statusColors[run.status]}`}>
                              {run.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(run.requested_at), "MMM d, yyyy 'at' h:mm a")}
                            <span className="opacity-60">
                              ({formatDistanceToNow(new Date(run.requested_at), { addSuffix: true })})
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right text-xs">
                          <div className="font-medium">{run.leads_created_count} leads</div>
                          <div className="text-muted-foreground">{formatCost(run.cost_cents)}</div>
                        </div>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </Button>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <div className="px-3 pb-3 pt-0 border-t">
                      <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                        <div>
                          <span className="text-muted-foreground">Search Type:</span>
                          <span className="ml-2 font-medium capitalize">{run.search_type?.replace(/_/g, ' ') || 'Full Profile'}</span>
                        </div>
                        {run.search_params?.search_date && (
                          <div>
                            <span className="text-muted-foreground">Search Date:</span>
                            <span className="ml-2 font-medium">{run.search_params.search_date}</span>
                          </div>
                        )}
                        {run.search_params?.notes && (
                          <div className="col-span-2">
                            <span className="text-muted-foreground">Notes:</span>
                            <p className="mt-1 text-muted-foreground italic">{run.search_params.notes}</p>
                          </div>
                        )}
                      </div>
                      
                      {/* Quick actions */}
                      <div className="flex gap-2 mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRun(run.id);
                          }}
                        >
                          View Leads
                        </Button>
                        {index > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRun(run.id);
                              setCompareToRun(traceRuns[index - 1]?.id || null);
                            }}
                          >
                            Compare to Previous
                          </Button>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
