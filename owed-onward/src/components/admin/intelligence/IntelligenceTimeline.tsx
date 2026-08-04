import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Search, DollarSign, Download } from "lucide-react";
import { toast } from "sonner";

interface IntelligenceTimelineProps {
  caseId: string;
}

export function IntelligenceTimeline({ caseId }: IntelligenceTimelineProps) {
  // Fetch all intelligence-related activities
  const { data: activities } = useQuery({
    queryKey: ["intelligence-timeline", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_activities")
        .select("*")
        .eq("case_id", caseId)
        .eq("activity_type", "IntelligenceSearch")
        .order("performed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch research costs from case_costs table
  const { data: costs } = useQuery({
    queryKey: ["research-costs", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_costs")
        .select("*")
        .eq("case_id", caseId)
        .eq("cost_type", "Research")
        .order("incurred_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const totalCosts = costs?.reduce((sum, cost) => sum + (cost.amount || 0), 0) || 0;

  const exportTimeline = () => {
    if (!activities || activities.length === 0) {
      toast.error("No timeline data to export");
      return;
    }

    const exportData = activities.map(activity => ({
      date: new Date(activity.performed_at).toLocaleString(),
      description: activity.description,
      outcome: activity.outcome || '',
    }));

    const csvContent = [
      ['Date', 'Description', 'Outcome'].join(','),
      ...exportData.map(row => [
        `"${row.date}"`,
        `"${row.description}"`,
        `"${row.outcome}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `intelligence-timeline-${caseId.slice(0, 8)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Timeline exported");
  };

  return (
    <Card>
      <CardHeader className="py-3">
        <CardTitle className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Intelligence Timeline
          </span>
          <div className="flex items-center gap-2">
            {totalCosts > 0 && (
              <Badge variant="outline" className="flex items-center gap-1 text-xs">
                <DollarSign className="h-3 w-3" />
                ${totalCosts.toFixed(2)}
              </Badge>
            )}
            <Button variant="ghost" size="sm" onClick={exportTimeline} className="h-7 px-2">
              <Download className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {!activities || activities.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground text-sm">
            No intelligence searches performed yet.
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {activities.map((activity) => {
              const associatedCosts = costs?.filter(c => 
                c.description?.toLowerCase().includes(activity.description.split(' ')[0].toLowerCase())
              ) || [];
              
              return (
                <div key={activity.id} className="p-2 border-l-2 border-primary/30 bg-muted/20 rounded-r text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Search className="h-3 w-3 text-muted-foreground shrink-0" />
                        <span className="font-medium text-xs truncate">{activity.description}</span>
                      </div>
                      {activity.outcome && (
                        <div className="text-xs text-muted-foreground mt-0.5 ml-4 truncate">
                          {activity.outcome}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                      {new Date(activity.performed_at).toLocaleDateString()}
                    </div>
                  </div>

                  {associatedCosts.length > 0 && (
                    <div className="ml-4 mt-1 flex items-center gap-1 flex-wrap">
                      {associatedCosts.map(cost => (
                        <Badge key={cost.id} variant="outline" className="text-xs h-5 px-1.5">
                          ${cost.amount ? cost.amount.toFixed(2) : '0.00'}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
