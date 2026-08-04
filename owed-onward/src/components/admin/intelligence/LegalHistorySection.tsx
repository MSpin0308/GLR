import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Scale, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface LegalHistorySectionProps {
  legalLeads: any[];
}

const LEGAL_CHECKLIST = [
  { key: "civil_suits", label: "Past civil suits" },
  { key: "divorce", label: "Divorce filings" },
  { key: "restraining_orders", label: "Restraining orders" },
  { key: "traffic", label: "Traffic violations" },
  { key: "criminal", label: "Criminal cases" },
  { key: "prior_garnishments", label: "Prior garnishments" },
  { key: "bankruptcy", label: "Bankruptcy filings" },
  { key: "pacer", label: "Federal suits (PACER)" },
  { key: "tax_liens", label: "Tax liens" },
  { key: "evictions", label: "Eviction records" },
];

export function LegalHistorySection({ legalLeads }: LegalHistorySectionProps) {
  // Check which types of legal records we found
  const foundTypes = new Set<string>();
  legalLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.case_type) {
      const caseType = data.case_type.toLowerCase();
      if (caseType.includes('civil')) foundTypes.add('civil_suits');
      if (caseType.includes('divorce')) foundTypes.add('divorce');
      if (caseType.includes('bankruptcy')) foundTypes.add('bankruptcy');
      if (caseType.includes('criminal')) foundTypes.add('criminal');
      if (caseType.includes('traffic')) foundTypes.add('traffic');
      if (caseType.includes('garnishment')) foundTypes.add('prior_garnishments');
      if (caseType.includes('federal')) foundTypes.add('pacer');
      if (caseType.includes('tax')) foundTypes.add('tax_liens');
      if (caseType.includes('eviction')) foundTypes.add('evictions');
    }
    if (data.record_type) foundTypes.add(data.record_type);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          Legal History
          {legalLeads.length > 0 && (
            <Badge variant="secondary">{legalLeads.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Record types to check:</p>
          {LEGAL_CHECKLIST.map((item) => {
            const found = foundTypes.has(item.key);
            return (
              <div key={item.key} className="flex items-center gap-2">
                {found ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                )}
                <span className={`text-sm ${found ? '' : 'text-muted-foreground/70'}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Show found records */}
        {legalLeads.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Records:</p>
            {legalLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: 'legal_history',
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
