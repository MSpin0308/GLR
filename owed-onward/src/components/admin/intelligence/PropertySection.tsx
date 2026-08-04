import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Home, CheckCircle2, Circle } from "lucide-react";
import { AssetEntryCard } from "./AssetEntryCard";

interface PropertySectionProps {
  properties: any[];
}

const PROPERTY_CHECKLIST = [
  { key: "ownership_status", label: "Current ownership status (owner vs tenant)" },
  { key: "assessed_value", label: "Assessed value" },
  { key: "market_value", label: "Market value estimate" },
  { key: "mortgage", label: "Mortgage information" },
  { key: "equity", label: "Equity calculation" },
  { key: "sales_history", label: "Sales history and transaction dates" },
  { key: "parcel_id", label: "Parcel IDs and legal descriptions" },
  { key: "multi_property", label: "Multi-property detection (potential landlord)" },
  { key: "homestead", label: "Homestead exemption status" },
];

export function PropertySection({ properties }: PropertySectionProps) {
  const realEstateAssets = properties.filter(a => a.asset_type === 'real_estate');

  // Check which property info we have
  const foundTypes = new Set<string>();
  realEstateAssets.forEach(asset => {
    if (asset.ownership_verified) foundTypes.add('ownership_status');
    if (asset.assessed_value) foundTypes.add('assessed_value');
    if (asset.estimated_value) foundTypes.add('market_value');
    if (asset.mortgage_balance !== undefined) foundTypes.add('mortgage');
    if (asset.equity_estimate) foundTypes.add('equity');
    if (asset.parcel_id) foundTypes.add('parcel_id');
    if (asset.homestead_exempt !== undefined) foundTypes.add('homestead');
  });

  // If we have multiple properties, mark multi_property
  if (realEstateAssets.length > 1) {
    foundTypes.add('multi_property');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Home className="h-5 w-5 text-primary" />
          Property Intelligence
          {realEstateAssets.length > 0 && (
            <Badge variant="secondary">{realEstateAssets.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Property data to gather:</p>
          {PROPERTY_CHECKLIST.map((item) => {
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

        {/* Show found properties */}
        {realEstateAssets.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Properties:</p>
            {realEstateAssets.map((asset) => (
              <AssetEntryCard
                key={asset.id}
                asset={asset}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
