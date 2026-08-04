import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Phone, Globe, MapPin, CheckCircle2, XCircle, Clock } from "lucide-react";

interface EmploymentSectionProps {
  leads: any[];
}

export function EmploymentSection({ leads }: EmploymentSectionProps) {
  const employmentLeads = leads?.filter(l => l.lead_type === "employment") || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Employment History ({employmentLeads.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {employmentLeads.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            No employment records found yet. Run employment searches to discover employers.
          </div>
        ) : (
          <div className="space-y-3">
            {employmentLeads.map((lead) => {
              const employer = lead.data?.employer || lead.data?.company_name;
              const isCurrent = lead.data?.is_current;
              
              return (
                <div key={lead.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="font-medium flex items-center gap-2">
                        {employer}
                        {isCurrent && <Badge variant="default" className="text-xs">Current</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Source: {lead.source}
                      </div>
                    </div>
                    {lead.status === 'verified' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                    ) : lead.status === 'rejected' ? (
                      <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                    ) : (
                      <Clock className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                    )}
                  </div>

                  {/* Employer Contact Information */}
                  {(lead.data?.employer_address || lead.data?.employer_phone || lead.data?.employer_website) && (
                    <div className="space-y-1 text-sm">
                      {lead.data?.employer_address && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {lead.data.employer_address}
                        </div>
                      )}
                      {lead.data?.employer_phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {lead.data.employer_phone}
                        </div>
                      )}
                      {lead.data?.employer_website && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Globe className="h-3 w-3" />
                          <a 
                            href={lead.data.employer_website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            {lead.data.employer_website}
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Income Estimate */}
                  {lead.data?.estimated_income && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Est. Income: </span>
                      <span className="font-medium">{lead.data.estimated_income}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      Confidence: {Math.round((lead.confidence_score || 0) * 100)}%
                    </Badge>
                    {lead.created_at && (
                      <span className="text-xs text-muted-foreground">
                        Found: {new Date(lead.created_at).toLocaleDateString()}
                      </span>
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
