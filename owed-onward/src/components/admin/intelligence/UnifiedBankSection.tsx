import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Landmark, CheckCircle2, Circle, Plus, Search, Loader2 } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";
import { AssetEntryCard } from "./AssetEntryCard";

interface UnifiedBankSectionProps {
  assets: any[];
  leads: any[];
  onAddManual: () => void;
  onSearch?: (searchType: string, functionName: string) => void;
  searchLoading?: string | null;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  onRevertToPending?: (id: string) => void;
  onEditAsset?: (asset: any) => void;
  onDeleteAsset?: (id: string) => void;
  onToggleVerified?: (id: string, verified: boolean) => void;
  onToggleExempt?: (id: string, exempt: boolean) => void;
}

const BANK_CHECKLIST = [
  { key: "bank_name", label: "Bank name mentions" },
  { key: "direct_deposit", label: "Direct deposit info" },
  { key: "branch_checkins", label: "Branch check-ins" },
  { key: "payroll_processor", label: "Payroll processor" },
  { key: "business_loans", label: "Business loans" },
  { key: "credit_union", label: "Credit union" },
];

export function UnifiedBankSection({ 
  assets,
  leads,
  onAddManual,
  onSearch,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending,
  onEditAsset,
  onDeleteAsset,
  onToggleVerified,
  onToggleExempt
}: UnifiedBankSectionProps) {
  const bankAssets = assets?.filter(a => a.asset_type === 'bank_account') || [];
  const bankLeads = leads?.filter(l => l.lead_type === 'bank') || [];

  // Check which types we have
  const foundTypes = new Set<string>();
  bankLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.bank_name) foundTypes.add("bank_name");
    if (data.direct_deposit) foundTypes.add("direct_deposit");
    if (data.source_type) foundTypes.add(data.source_type);
  });
  bankAssets.forEach(asset => {
    if (asset.bank_name) foundTypes.add("bank_name");
  });

  const totalCount = bankAssets.length + bankLeads.length;
  const needsReviewCount = bankLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-primary" />
          Bank & Financial
          {totalCount > 0 && (
            <Badge variant="secondary">{totalCount}</Badge>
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
              onClick={() => onSearch("Bank", "osint-bank-search")}
              disabled={searchLoading === "osint-bank-search"}
            >
              {searchLoading === "osint-bank-search" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Search Bank
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm"
            onClick={onAddManual}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Bank Account
          </Button>
        </div>

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Looking for:</p>
          {BANK_CHECKLIST.map((item) => {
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

        {/* Show found bank info */}
        {(bankAssets.length > 0 || bankLeads.length > 0) && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {bankAssets.map((asset) => (
              <AssetEntryCard 
                key={asset.id} 
                asset={asset}
                onEdit={onEditAsset}
                onDelete={onDeleteAsset}
                onToggleVerified={onToggleVerified}
                onToggleExempt={onToggleExempt}
              />
            ))}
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
                onVerify={onVerify}
                onReject={onReject}
                onRevertToPending={onRevertToPending}
              />
            ))}
          </div>
        )}

        <div className="p-2 bg-muted/50 rounded-lg">
          <p className="text-xs text-muted-foreground">
            Bank clues come from employment searches, social media, and manual entry. No account numbers shown.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
