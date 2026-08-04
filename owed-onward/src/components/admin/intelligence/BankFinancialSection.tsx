import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Landmark, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface BankFinancialSectionProps {
  bankLeads: any[];
}

const BANK_CHECKLIST = [
  { key: "bank_name", label: "Bank name mentions" },
  { key: "direct_deposit", label: "Direct deposit information" },
  { key: "branch_checkins", label: "Bank branch check-ins (social media)" },
  { key: "payroll_processor", label: "Employer payroll processor" },
  { key: "business_loans", label: "Business loan affiliations" },
  { key: "credit_union", label: "Credit union memberships" },
  { key: "investment_accounts", label: "Investment/brokerage accounts" },
];

export function BankFinancialSection({ bankLeads }: BankFinancialSectionProps) {
  // Check which types of bank info we have
  const foundTypes = new Set<string>();
  bankLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.bank_name) foundTypes.add("bank_name");
    if (data.direct_deposit) foundTypes.add("direct_deposit");
    if (data.source_type) foundTypes.add(data.source_type);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-primary" />
          Bank & Financial Clues
          {bankLeads.length > 0 && (
            <Badge variant="secondary">{bankLeads.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Looking for:</p>
          {BANK_CHECKLIST.map((item) => {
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

        {/* Show found bank clues */}
        {bankLeads.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Clues:</p>
            {bankLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: 'bank',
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

        <div className="mt-4 p-3 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <strong>Note:</strong> Bank clues include mentions of bank names, branches visited, direct deposit info from employment, 
            and business loan affiliations from public filings. No account numbers or balances are shown.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
