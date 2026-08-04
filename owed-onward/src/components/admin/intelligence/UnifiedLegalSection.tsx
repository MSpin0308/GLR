import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Scale, CheckCircle2, Circle, Plus, Search, Loader2 } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface UnifiedLegalSectionProps {
  leads: any[];
  onAddManual: () => void;
  onSearch?: (searchType: string, functionName: string) => void;
  searchLoading?: string | null;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  onRevertToPending?: (id: string) => void;
}

const LEGAL_CHECKLIST = [
  { key: "civil_suits", label: "Civil suits" },
  { key: "divorce", label: "Divorce filings" },
  { key: "prior_garnishments", label: "Prior garnishments" },
  { key: "bankruptcy", label: "Bankruptcy" },
  { key: "tax_liens", label: "Tax liens" },
  { key: "evictions", label: "Evictions" },
];

export function UnifiedLegalSection({ 
  leads,
  onAddManual,
  onSearch,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending
}: UnifiedLegalSectionProps) {
  const legalLeads = leads?.filter(l => l.lead_type === 'legal_history' || l.lead_type === 'bankruptcy') || [];

  // Check which types we found
  const foundTypes = new Set<string>();
  legalLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.case_type) {
      const caseType = data.case_type.toLowerCase();
      if (caseType.includes('civil')) foundTypes.add('civil_suits');
      if (caseType.includes('divorce')) foundTypes.add('divorce');
      if (caseType.includes('bankruptcy')) foundTypes.add('bankruptcy');
      if (caseType.includes('garnishment')) foundTypes.add('prior_garnishments');
      if (caseType.includes('tax')) foundTypes.add('tax_liens');
      if (caseType.includes('eviction')) foundTypes.add('evictions');
    }
    if (lead.lead_type === 'bankruptcy') foundTypes.add('bankruptcy');
  });

  const needsReviewCount = legalLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          Legal History
          {legalLeads.length > 0 && (
            <Badge variant="secondary">{legalLeads.length}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500">{needsReviewCount} review</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Action Buttons */}
        <div className="flex gap-2">
          {onSearch && (
            <Button 
              variant="outline" 
              size="sm"
              className="flex-1"
              onClick={() => onSearch("Legal Records", "osint-legal-search")}
              disabled={searchLoading === "osint-legal-search"}
            >
              {searchLoading === "osint-legal-search" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Search Legal
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm"
            onClick={onAddManual}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Legal Record
          </Button>
        </div>

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Record types:</p>
          <div className="grid grid-cols-2 gap-1">
            {LEGAL_CHECKLIST.map((item) => {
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

        {/* Show found records */}
        {legalLeads.length > 0 && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {legalLeads.map((lead) => (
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
                onVerify={onVerify}
                onReject={onReject}
                onRevertToPending={onRevertToPending}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
