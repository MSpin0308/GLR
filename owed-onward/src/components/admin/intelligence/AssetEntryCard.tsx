import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Car, Home, Building, Anchor, DollarSign, 
  CheckCircle2, AlertTriangle, MoreVertical, Trash2, Edit2,
  XCircle, Clock, Shield, ShieldOff
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from "date-fns";

interface AssetEntryCardProps {
  asset: {
    id: string;
    asset_type: string;
    description: string;
    estimated_value?: number | null;
    verified?: boolean;
    exempt?: boolean;
    exemption_reason?: string | null;
    bank_name?: string | null;
    employer_name?: string | null;
    property_address?: string | null;
    created_at: string;
  };
  onEdit?: (asset: any) => void;
  onDelete?: (id: string) => void;
  onToggleVerified?: (id: string, verified: boolean) => void;
  onToggleExempt?: (id: string, exempt: boolean) => void;
}

const assetTypeConfig: Record<string, { icon: any; label: string; color: string }> = {
  bank_account: { icon: DollarSign, label: "Bank Account", color: "text-green-500" },
  employment: { icon: Building, label: "Employment", color: "text-blue-500" },
  real_property: { icon: Home, label: "Real Property", color: "text-amber-500" },
  real_estate: { icon: Home, label: "Real Property", color: "text-amber-500" },
  vehicle: { icon: Car, label: "Vehicle", color: "text-purple-500" },
  car: { icon: Car, label: "Vehicle", color: "text-purple-500" },
  truck: { icon: Car, label: "Truck", color: "text-purple-500" },
  boat: { icon: Anchor, label: "Boat/Watercraft", color: "text-cyan-500" },
  other: { icon: DollarSign, label: "Other Asset", color: "text-muted-foreground" },
};

export function AssetEntryCard({ asset, onEdit, onDelete, onToggleVerified, onToggleExempt }: AssetEntryCardProps) {
  const config = assetTypeConfig[asset.asset_type] || assetTypeConfig.other;
  const Icon = config.icon;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  const hasAnyAction = onEdit || onDelete || onToggleVerified || onToggleExempt;

  return (
    <Card className={`p-3 ${asset.exempt ? 'border-amber-500/50 bg-amber-500/5' : asset.verified ? 'border-green-500/50 bg-green-500/5' : 'border-border/50'}`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-md bg-muted ${config.color}`}>
          <Icon className="h-4 w-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm truncate">{asset.description}</p>
          </div>
          
          {asset.property_address && (
            <p className="text-xs text-muted-foreground truncate">{asset.property_address}</p>
          )}
          
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {asset.verified ? (
              <Badge variant="default" className="text-xs bg-green-600 hover:bg-green-700">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                <Clock className="h-3 w-3 mr-1" /> Unverified
              </Badge>
            )}
            
            {asset.exempt && (
              <Badge variant="outline" className="text-xs text-amber-600 border-amber-500/50">
                <AlertTriangle className="h-3 w-3 mr-1" /> Exempt
              </Badge>
            )}
            
            {asset.estimated_value && (
              <Badge variant="outline" className="text-xs">
                {formatCurrency(asset.estimated_value)}
              </Badge>
            )}
            
            <span className="text-xs text-muted-foreground">
              {format(new Date(asset.created_at), "MMM d, yyyy")}
            </span>
          </div>
          
          {asset.exemption_reason && (
            <p className="text-xs text-amber-600 mt-1">{asset.exemption_reason}</p>
          )}
        </div>

        {hasAnyAction && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-popover">
              {/* Toggle Verified */}
              {onToggleVerified && (
                asset.verified ? (
                  <DropdownMenuItem onClick={() => onToggleVerified(asset.id, false)}>
                    <XCircle className="h-4 w-4 mr-2" /> Mark Unverified
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => onToggleVerified(asset.id, true)} className="text-green-600">
                    <CheckCircle2 className="h-4 w-4 mr-2" /> Mark Verified
                  </DropdownMenuItem>
                )
              )}
              
              {/* Toggle Exempt */}
              {onToggleExempt && (
                asset.exempt ? (
                  <DropdownMenuItem onClick={() => onToggleExempt(asset.id, false)}>
                    <ShieldOff className="h-4 w-4 mr-2" /> Remove Exemption
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => onToggleExempt(asset.id, true)} className="text-amber-600">
                    <Shield className="h-4 w-4 mr-2" /> Mark as Exempt
                  </DropdownMenuItem>
                )
              )}
              
              {(onToggleVerified || onToggleExempt) && (onEdit || onDelete) && (
                <DropdownMenuSeparator />
              )}
              
              {onEdit && (
                <DropdownMenuItem onClick={() => onEdit(asset)}>
                  <Edit2 className="h-4 w-4 mr-2" /> Edit
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem onClick={() => onDelete(asset.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4 mr-2" /> Delete
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </Card>
  );
}
