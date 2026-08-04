import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Car, CheckCircle2, Circle } from "lucide-react";
import { IntelligenceEntryCard } from "./IntelligenceEntryCard";

interface VehicleCluesSectionProps {
  vehicleLeads: any[];
}

const VEHICLE_CHECKLIST = [
  { key: "social_media", label: "Vehicles posted on social media" },
  { key: "license_plates", label: "License plates (from public photos)" },
  { key: "vin_numbers", label: "VIN numbers (from repair receipts)" },
  { key: "recreational", label: "Recreational vehicles (boats, RVs, ATVs)" },
  { key: "street_view", label: "Vehicles at property address (Street View)" },
  { key: "dmv_records", label: "DMV registration records" },
];

export function VehicleCluesSection({ vehicleLeads }: VehicleCluesSectionProps) {
  // Check which types of vehicle info we have
  const foundTypes = new Set<string>();
  vehicleLeads.forEach(lead => {
    const data = lead.data || {};
    if (data.source_type) foundTypes.add(data.source_type);
    if (data.vin) foundTypes.add("vin_numbers");
    if (data.license_plate) foundTypes.add("license_plates");
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Car className="h-5 w-5 text-primary" />
          Vehicle Clues
          {vehicleLeads.length > 0 && (
            <Badge variant="secondary">{vehicleLeads.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Always show checklist */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium mb-2">Looking for:</p>
          {VEHICLE_CHECKLIST.map((item) => {
            const found = foundTypes.has(item.key) || vehicleLeads.length > 0;
            return (
              <div key={item.key} className="flex items-center gap-2">
                {found && vehicleLeads.length > 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                )}
                <span className={`text-sm ${found && vehicleLeads.length > 0 ? '' : 'text-muted-foreground/70'}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Show found vehicles */}
        {vehicleLeads.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-3">
            <p className="text-xs text-muted-foreground font-medium">Found Vehicles:</p>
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
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
