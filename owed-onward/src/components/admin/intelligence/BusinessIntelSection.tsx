import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, FileText, Scale, MapPin, Loader2, Plus, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface BusinessIntelSectionProps {
  leads: any[];
  caseData: any;
  onSearch: (searchType: string, functionName: string) => Promise<void>;
  onAddManual: () => void;
  searchLoading: string | null;
}

const BUSINESS_CHECKLIST = [
  { key: "sec_filing", label: "SEC Filings (public company)" },
  { key: "nonprofit_990", label: "Nonprofit 990 data" },
  { key: "state_registration", label: "State SOS registration" },
  { key: "registered_agent", label: "Registered agent info" },
  { key: "corporate_officer", label: "Corporate officers/directors" },
  { key: "business_location", label: "Business locations verified" },
  { key: "ucc_filing", label: "UCC filings" },
  { key: "affiliated_business", label: "Affiliated businesses" },
];

export function BusinessIntelSection({ 
  leads, 
  caseData, 
  onSearch, 
  onAddManual,
  searchLoading 
}: BusinessIntelSectionProps) {
  const businessLeadTypes = ['sec_filing', 'nonprofit_990', 'state_registration', 'registered_agent', 'corporate_officer', 'business_location', 'ucc_filing', 'affiliated_business', 'business'];
  const businessLeads = leads?.filter(l => businessLeadTypes.includes(l.lead_type)) || [];

  // Check which types we have
  const foundTypes = new Set<string>();
  businessLeads.forEach(lead => {
    foundTypes.add(lead.lead_type);
  });

  const isBusinessCase = caseData?.judgment_against_business;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            Business Intelligence
            {businessLeads.length > 0 && (
              <Badge variant="secondary">{businessLeads.length}</Badge>
            )}
          </CardTitle>
          {!isBusinessCase && (
            <Badge variant="outline" className="text-xs">Individual Case</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("SEC EDGAR", "osint-sec-edgar-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-sec-edgar-search" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            <span className="text-xs">SEC EDGAR</span>
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("Nonprofit", "osint-nonprofit-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-nonprofit-search" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Building2 className="h-4 w-4" />
            )}
            <span className="text-xs">Nonprofit</span>
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("State SOS", "osint-state-sos-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-state-sos-search" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Scale className="h-4 w-4" />
            )}
            <span className="text-xs">State SOS</span>
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("Verify Location", "verify-business-location")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "verify-business-location" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MapPin className="h-4 w-4" />
            )}
            <span className="text-xs">Verify Location</span>
          </Button>
        </div>

        {/* Add Manual Button */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full"
          onClick={onAddManual}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Business Info Manually
        </Button>

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Data to gather:</p>
          <div className="grid grid-cols-2 gap-1">
            {BUSINESS_CHECKLIST.map((item) => {
              const found = foundTypes.has(item.key);
              return (
                <div key={item.key} className="flex items-center gap-1.5">
                  {found ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={`text-xs ${found ? '' : 'text-muted-foreground/70'}`}>
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Show found business intel */}
        {businessLeads.length > 0 && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {businessLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: lead.lead_type,
                  data: lead.data || {},
                  source: lead.source,
                  confidence_score: lead.confidence_score,
                  status: lead.status,
                  created_at: lead.created_at
                }}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
