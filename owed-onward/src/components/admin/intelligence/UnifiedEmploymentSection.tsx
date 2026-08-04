import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, Phone, Globe, MapPin, CheckCircle2, XCircle, Clock, Loader2, Plus, Sparkles } from "lucide-react";

interface UnifiedEmploymentSectionProps {
  leads: any[];
  onSearch: (searchType: string, functionName: string) => Promise<void>;
  onAddManual: () => void;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  searchLoading: string | null;
}

export function UnifiedEmploymentSection({ 
  leads, 
  onSearch,
  onAddManual,
  onVerify,
  onReject,
  searchLoading 
}: UnifiedEmploymentSectionProps) {
  const employmentLeads = leads?.filter(l => l.lead_type === "employment") || [];
  const needsReviewCount = employmentLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />;
      case 'suggested':
        return <Sparkles className="h-4 w-4 text-blue-500 flex-shrink-0" />;
      default:
        return <Clock className="h-4 w-4 text-amber-500 flex-shrink-0" />;
    }
  };

  const getStatusBgClass = (status: string) => {
    switch (status) {
      case 'verified': return 'bg-green-500/10 border-green-500/30';
      case 'rejected': return 'bg-muted/30 opacity-60';
      case 'suggested': return 'bg-blue-500/10 border-blue-500/30';
      default: return 'bg-amber-500/10 border-amber-500/30';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          Employment History
          {employmentLeads.length > 0 && (
            <Badge variant="secondary">{employmentLeads.length}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500 hover:bg-amber-600">
              {needsReviewCount} to review
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Button */}
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="flex-1"
            onClick={() => onSearch("Employment", "osint-employment-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-employment-search" ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Building2 className="h-4 w-4 mr-2" />
            )}
            Search Employment
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={onAddManual}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add
          </Button>
        </div>

        {/* Employment List */}
        {employmentLeads.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground text-sm">
            No employment records found yet. Run employment searches to discover employers.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {employmentLeads.map((lead) => {
              const employer = lead.data?.employer || lead.data?.company_name || lead.data?.employer_name;
              const isCurrent = lead.data?.is_current;
              const needsReview = lead.status === 'pending' || lead.status === 'suggested';
              const isRejected = lead.status === 'rejected';
              
              return (
                <div 
                  key={lead.id} 
                  className={`p-2.5 rounded-lg border space-y-1.5 ${getStatusBgClass(lead.status)}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className={`font-medium text-sm flex items-center gap-2 ${isRejected ? 'line-through text-muted-foreground' : ''}`}>
                        {employer}
                        {isCurrent && <Badge variant="default" className="text-xs">Current</Badge>}
                        {lead.status === 'suggested' && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/30">
                            AI Suggested
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {lead.source}
                        {lead.data?.job_title && ` • ${lead.data.job_title}`}
                      </div>
                    </div>
                    {getStatusIcon(lead.status)}
                  </div>

                  {/* Employer Contact Information */}
                  {(lead.data?.employer_address || lead.data?.employer_phone || lead.data?.employer_website) && (
                    <div className="space-y-0.5 text-xs">
                      {lead.data?.employer_address && (
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {lead.data.employer_address}
                        </div>
                      )}
                      {lead.data?.employer_phone && (
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {lead.data.employer_phone}
                        </div>
                      )}
                      {lead.data?.employer_website && (
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Globe className="h-3 w-3" />
                          <a 
                            href={lead.data.employer_website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            Website
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Income Estimate */}
                  {lead.data?.estimated_income && (
                    <div className="text-xs">
                      <span className="text-muted-foreground">Est. Income: </span>
                      <span className="font-medium">{lead.data.estimated_income}</span>
                    </div>
                  )}
                  
                  {/* Rejection reason */}
                  {isRejected && lead.rejection_reason && (
                    <div className="text-xs text-destructive">
                      Rejected: {lead.rejection_reason.replace(/_/g, ' ')}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      {Math.round((lead.confidence_score || 0) * 100)}%
                    </Badge>
                    
                    {/* Verify/Reject buttons for pending items */}
                    {needsReview && (onVerify || onReject) && (
                      <>
                        {onVerify && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-6 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                            onClick={() => onVerify(lead)}
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Verify
                          </Button>
                        )}
                        {onReject && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="h-6 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30"
                            onClick={() => onReject(lead)}
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Reject
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
