import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Car, Home, Building2, ExternalLink } from "lucide-react";

interface AssetsSectionProps {
  caseId: string;
}

export function AssetsSection({ caseId }: AssetsSectionProps) {
  const { data: assets } = useQuery({
    queryKey: ["debtor-assets", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const getAssetIcon = (type: string) => {
    switch (type) {
      case "real_property": return Home;
      case "vehicle": return Car;
      case "business_asset": return Building2;
      default: return DollarSign;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Known Assets ({assets?.length || 0})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!assets || assets.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            No assets recorded yet. Assets can be promoted from verified leads or added manually.
          </div>
        ) : (
          <div className="space-y-3">
            {assets.map((asset) => {
              const Icon = getAssetIcon(asset.asset_type);
              
              return (
                <div key={asset.id} className="p-3 bg-muted/30 rounded-lg space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1">
                      <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <div className="font-medium">{asset.description}</div>
                        <div className="text-xs text-muted-foreground mt-1 capitalize">
                          {asset.asset_type.replace(/_/g, " ")}
                        </div>
                      </div>
                    </div>
                    {asset.estimated_value && (
                      <div className="text-right">
                        <div className="font-semibold text-green-600">
                          ${asset.estimated_value.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">Est. Value</div>
                      </div>
                    )}
                  </div>

                  {asset.property_address && (
                    <div className="text-sm text-muted-foreground">
                      Location: {asset.property_address}
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs capitalize">
                      {asset.verified ? "Verified" : "Pending"}
                    </Badge>
                    {asset.created_at && (
                      <span className="text-xs text-muted-foreground">
                        Added: {new Date(asset.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {asset.notes && (
                    <div className="text-sm text-muted-foreground border-l-2 border-muted pl-2 mt-2">
                      {asset.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
