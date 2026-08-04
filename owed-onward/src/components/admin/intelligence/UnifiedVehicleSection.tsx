import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, CheckCircle2, Circle, Plus, Camera, Search, Loader2 } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";
import { AssetEntryCard } from "./AssetEntryCard";

interface UnifiedVehicleSectionProps {
  assets: any[];
  leads: any[];
  onAddManual: () => void;
  onPhotoAnalysis: () => void;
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

const VEHICLE_CHECKLIST = [
  { key: "social_media", label: "Vehicles on social media" },
  { key: "license_plates", label: "License plates" },
  { key: "vin_numbers", label: "VIN numbers" },
  { key: "recreational", label: "Recreational vehicles" },
  { key: "dmv_records", label: "DMV records" },
];

export function UnifiedVehicleSection({ 
  assets,
  leads,
  onAddManual,
  onPhotoAnalysis,
  onSearch,
  searchLoading,
  onVerify,
  onReject,
  onRevertToPending,
  onEditAsset,
  onDeleteAsset,
  onToggleVerified,
  onToggleExempt
}: UnifiedVehicleSectionProps) {
  const vehicleAssets = assets?.filter(a => 
    ['vehicle', 'car', 'truck', 'motorcycle', 'boat', 'atv', 'recreational_vehicle'].includes(a.asset_type)
  ) || [];
  const vehicleLeads = leads?.filter(l => l.lead_type === 'vehicle') || [];

  // Check which types we have
  const foundTypes = new Set<string>();
  vehicleLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.source_type) foundTypes.add(data.source_type);
    if (data.vin) foundTypes.add("vin_numbers");
    if (data.license_plate) foundTypes.add("license_plates");
  });
  vehicleAssets.forEach(asset => {
    if (asset.vin) foundTypes.add("vin_numbers");
  });

  const totalCount = vehicleAssets.length + vehicleLeads.length;
  const needsReviewCount = vehicleLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Car className="h-5 w-5 text-primary" />
          Vehicle Clues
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
              onClick={() => onSearch("Vehicle", "osint-vehicle-search")}
              disabled={searchLoading === "osint-vehicle-search"}
            >
              {searchLoading === "osint-vehicle-search" ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Search Vehicles
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm"
            onClick={onPhotoAnalysis}
          >
            <Camera className="h-4 w-4 mr-2" />
            Photo Analysis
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

        {/* Checklist */}
        <div className="space-y-1.5 pt-2 border-t">
          <p className="text-xs text-muted-foreground font-medium mb-2">Looking for:</p>
          {VEHICLE_CHECKLIST.map((item) => {
            const found = foundTypes.has(item.key) || totalCount > 0;
            return (
              <div key={item.key} className="flex items-center gap-1.5">
                {found && totalCount > 0 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                )}
                <span className={`text-xs ${found && totalCount > 0 ? '' : 'text-muted-foreground/70'}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Show found vehicles */}
        {(vehicleAssets.length > 0 || vehicleLeads.length > 0) && (
          <div className="pt-3 border-t space-y-2 max-h-60 overflow-y-auto">
            <p className="text-xs text-muted-foreground font-medium">Found:</p>
            {vehicleAssets.map((asset) => (
              <AssetEntryCard 
                key={asset.id} 
                asset={asset}
                onEdit={onEditAsset}
                onDelete={onDeleteAsset}
                onToggleVerified={onToggleVerified}
                onToggleExempt={onToggleExempt}
              />
            ))}
            {vehicleLeads.map((lead) => (
              <IntelligenceEntryCard
                key={lead.id}
                entry={{
                  id: lead.id,
                  lead_type: 'vehicle',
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
