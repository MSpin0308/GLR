import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Clock, Search, Building2, MapPin, User, 
  CreditCard, Globe, FileText, CheckCircle2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface ResearchTimelineCardProps {
  caseId: string;
}

interface TimelineItem {
  type: 'research' | 'lead_found';
  date: string;
  source: string;
  description: string;
  cost?: number | null;
  performedBy?: string;
  leadType?: string;
  confidence?: number;
  status?: string;
  data?: any;
}

const sourceIcons: Record<string, any> = {
  'osint_employment': Building2,
  'osint_address': MapPin,
  'osint_social': Globe,
  'tlo_manual': Search,
  'work_number_manual': Building2,
  'manual_entry': FileText,
  'court_sheriff_lookup': FileText,
  'default': Search,
};

const sourceLabels: Record<string, string> = {
  'osint_employment': 'Employment Search',
  'osint_address': 'Address Search',
  'osint_social': 'Social Media Search',
  'tlo_manual': 'TLO Entry',
  'work_number_manual': 'Work Number Entry',
  'manual_entry': 'Manual Entry',
  'court_sheriff_lookup': 'Court/Sheriff Lookup',
};

export function ResearchTimelineCard({ caseId }: ResearchTimelineCardProps) {
  const { data: researchLog, isLoading } = useQuery({
    queryKey: ["research-timeline", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_research_log")
        .select("*, profiles:performed_by(full_name)")
        .eq("case_id", caseId)
        .order("performed_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const { data: leads } = useQuery({
    queryKey: ["intelligence-timeline", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const timelineItems: TimelineItem[] = [
    ...(researchLog || []).map((log: any): TimelineItem => ({
      type: 'research',
      date: log.performed_at,
      source: log.source,
      description: `${sourceLabels[log.source] || log.source}${log.results_summary ? `: ${log.results_summary}` : ''}`,
      cost: log.cost_cents ? log.cost_cents / 100 : null,
      performedBy: log.profiles?.full_name || 'System',
      data: log,
    })),
    ...(leads || []).map((lead: any): TimelineItem => ({
      type: 'lead_found',
      date: lead.created_at,
      source: lead.source,
      description: `Lead found: ${lead.lead_type}`,
      leadType: lead.lead_type,
      confidence: lead.confidence_score,
      status: lead.status,
      data: lead,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Research Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Research Timeline
          {timelineItems.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {timelineItems.length} entries
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {timelineItems.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No research activity yet. Run searches from the Automated Checks tab to get started.
          </p>
        ) : (
          <ScrollArea className="h-[400px] pr-4">
            <div className="relative">
              <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
              
              <div className="space-y-4">
                {timelineItems.map((item, index) => {
                  const IconComponent = item.type === 'lead_found' 
                    ? (item.leadType === 'employment' ? Building2 : 
                       item.leadType === 'address' ? MapPin :
                       item.leadType === 'bank' ? CreditCard :
                       item.leadType === 'social_profile' ? Globe : User)
                    : sourceIcons[item.source] || sourceIcons.default;

                  return (
                    <div key={index} className="relative pl-8">
                      <div className={`absolute left-0 w-6 h-6 rounded-full flex items-center justify-center ${
                        item.type === 'lead_found' 
                          ? item.status === 'verified' 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-blue-100 text-blue-600'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        <IconComponent className="h-3 w-3" />
                      </div>

                      <div className="bg-muted/50 rounded-lg p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <p className="text-sm font-medium">
                              {item.type === 'lead_found' ? (
                                <>
                                  <span className="capitalize">{item.leadType?.replace('_', ' ')}</span>
                                  {' '}lead found
                                </>
                              ) : (
                                sourceLabels[item.source] || item.source
                              )}
                            </p>
                            {item.type === 'lead_found' && item.data?.data && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {(item.data.data as any)?.employer_name || 
                                 (item.data.data as any)?.address || 
                                 (item.data.data as any)?.bank_name ||
                                 (item.data.data as any)?.platform ||
                                 'Details available'}
                              </p>
                            )}
                            {item.type === 'research' && item.data?.results_summary && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {item.data.results_summary}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(item.date), { addSuffix: true })}
                            </p>
                            {item.type === 'lead_found' && item.confidence != null && (
                              <Badge 
                                variant={item.confidence >= 0.85 ? "default" : "secondary"}
                                className="text-xs mt-1"
                              >
                                {Math.round(item.confidence * 100)}%
                              </Badge>
                            )}
                            {item.type === 'lead_found' && item.status === 'verified' && (
                              <Badge variant="outline" className="text-xs mt-1 ml-1 text-green-600 border-green-600">
                                <CheckCircle2 className="h-2 w-2 mr-1" />
                                Verified
                              </Badge>
                            )}
                            {item.cost != null && item.cost > 0 && (
                              <Badge variant="outline" className="text-xs mt-1 ml-1">
                                ${item.cost.toFixed(2)}
                              </Badge>
                            )}
                          </div>
                        </div>
                        {item.type === 'research' && item.performedBy && (
                          <p className="text-xs text-muted-foreground mt-2">
                            by {item.performedBy}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}