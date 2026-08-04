import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Home, CheckCircle2, Circle, Loader2, Plus, Building2 } from "lucide-react";
import { AssetEntryCard } from "./AssetEntryCard";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface UnifiedPropertySectionProps {
  assets: any[];
  leads: any[];
  onSearch: (searchType: string, functionName: string) => Promise<void>;
  onAddManual: () => void;
  searchLoading: string | null;
  onVerify?: (lead: any) => void;
  onReject?: (lead: any) => void;
  onRevertToPending?: (id: string) => void;
  onEditAsset?: (asset: any) => void;
  onDeleteAsset?: (id: string) => void;
  onToggleVerified?: (id: string, verified: boolean) => void;
  onToggleExempt?: (id: string, exempt: boolean) => void;
}

const PROPERTY_CHECKLIST = [
  { key: "ownership_status", label: "Ownership status" },
  { key: "assessed_value", label: "Assessed value" },
  { key: "market_value", label: "Market value" },
  { key: "mortgage", label: "Mortgage info" },
  { key: "equity", label: "Equity" },
  { key: "homestead", label: "Homestead exemption" },
];

export function UnifiedPropertySection({ 
  assets,
  leads,
  onSearch, 
  onAddManual,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending,
  onEditAsset,
  onDeleteAsset,
  onToggleVerified,
  onToggleExempt
}: UnifiedPropertySectionProps) {
  const realEstateAssets = assets?.filter(a => a.asset_type === 'real_estate' || a.asset_type === 'real_property') || [];
  const propertyLeads = leads?.filter(l => l.lead_type === 'property' || l.lead_type === 'real_estate') || [];

  // Check which property info we have
  const foundTypes = new Set<string>();
  realEstateAssets.forEach(asset => {
    if (asset.ownership_verified) foundTypes.add('ownership_status');
    if (asset.assessed_value) foundTypes.add('assessed_value');
    if (asset.estimated_value) foundTypes.add('market_value');
    if (asset.mortgage_balance !== undefined) foundTypes.add('mortgage');
    if (asset.equity_estimate) foundTypes.add('equity');
    if (asset.homestead_exempt !== undefined) foundTypes.add('homestead');
  });

  const totalCount = realEstateAssets.length + propertyLeads.length;
  const needsReviewCount = propertyLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Home className="h-5 w-5 text-primary" />
          Property Intelligence
          {totalCount > 0 && (
            <Badge variant="secondary">{totalCount}</Badge>
          )}
          {needsReviewCount > 0 && (
            <Badge variant="destructive" className="bg-amber-500">{needsReviewCount} review</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("Property Search", "osint-property-search")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-property-search" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Home className="h-4 w-4" />
            )}
            <span className="text-xs">Property Search</span>
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="h-auto py-2 flex flex-col items-center gap-1"
            onClick={() => onSearch("County Assessor", "osint-county-assessor")}
            disabled={searchLoading !== null}
          >
            {searchLoading === "osint-county-assessor" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Building2 className="h-4 w-4" />
            )}
            <span className="text-xs">County Assessor</span>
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
          Add Property Manually
        </Button>

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Data to gather:</p>
          <div className="grid grid-cols-2 gap-1">
            {PROPERTY_CHECKLIST.map((item) => {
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

        {/* Show found properties */}
        {(realEstateAssets.length > 0 || propertyLeads.length > 0) && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found Properties:</p>
            {realEstateAssets.map((asset) => (
              <AssetEntryCard 
                key={asset.id} 
                asset={asset}
                onEdit={onEditAsset}
                onDelete={onDeleteAsset}
                onToggleVerified={onToggleVerified}
                onToggleExempt={onToggleExempt}
              />
            ))}
            {propertyLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: 'property',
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
