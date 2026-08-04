import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, Users, ExternalLink } from "lucide-react";

interface CorporateStructureSectionProps {
  leads: any[];
}

export function CorporateStructureSection({ leads }: CorporateStructureSectionProps) {
  const corporateLeads = leads?.filter(l => 
    l.lead_type === "corporate_officer" || 
    l.lead_type === "registered_agent" ||
    l.lead_type === "business"
  ) || [];

  const officers = corporateLeads.filter(l => l.lead_type === "corporate_officer");
  const agents = corporateLeads.filter(l => l.lead_type === "registered_agent");
  const businessInfo = corporateLeads.filter(l => l.lead_type === "business");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Corporate Structure
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Business Information */}
        {businessInfo.length > 0 && (
          <div>
            <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Business Information
            </h4>
            <div className="space-y-2">
              {businessInfo.map((lead) => (
                <div key={lead.id} className="p-2 bg-muted/30 rounded text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {lead.data?.company_name && (
                        <div className="font-medium">{lead.data.company_name}</div>
                      )}
                      {lead.data?.ein && (
                        <div className="text-muted-foreground">EIN: {lead.data.ein}</div>
                      )}
                      {lead.data?.status && (
                        <Badge variant="outline" className="text-xs mt-1">
                          {lead.data.status}
                        </Badge>
                      )}
                    </div>
                    {lead.external_source_link && (
                      <a
                        href={lead.external_source_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Officers & Directors */}
        {officers.length > 0 && (
          <div>
            <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Officers & Directors ({officers.length})
            </h4>
            <div className="space-y-2">
              {officers.map((lead) => (
                <div key={lead.id} className="p-2 bg-muted/30 rounded text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {lead.data?.name && (
                        <div className="font-medium">{lead.data.name}</div>
                      )}
                      {lead.data?.title && (
                        <div className="text-muted-foreground">{lead.data.title}</div>
                      )}
                      {lead.data?.compensation && (
                        <div className="text-xs text-muted-foreground">
                          Compensation: ${lead.data.compensation.toLocaleString()}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground mt-1">
                        Source: {lead.source}
                      </div>
                    </div>
                    {lead.external_source_link && (
                      <a
                        href={lead.external_source_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Registered Agent */}
        {agents.length > 0 && (
          <div>
            <h4 className="font-medium text-sm mb-2">Registered Agent</h4>
            <div className="space-y-2">
              {agents.map((lead) => (
                <div key={lead.id} className="p-2 bg-muted/30 rounded text-sm">
                  {lead.data?.name && <div className="font-medium">{lead.data.name}</div>}
                  {lead.data?.address && (
                    <div className="text-muted-foreground">{lead.data.address}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    Source: {lead.source}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {corporateLeads.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            No corporate structure information found. Run SEC EDGAR or State SOS searches for business debtors.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
