import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Landmark, 
  Home,
  Target,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Signal,
  SignalHigh,
  SignalLow,
  SignalMedium
} from "lucide-react";

interface BestCurrentInfoPanelProps {
  caseId: string;
  compact?: boolean;
}

interface LatestSnapshot {
  case_id: string;
  debtor_master_id: string | null;
  best_phone: any;
  best_email: any;
  best_address: any;
  best_employment: any;
  best_property: any;
  best_banking: any;
  contactability_score: number;
}

const getContactabilityColor = (score: number) => {
  if (score >= 70) return "text-green-600 dark:text-green-400";
  if (score >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
};

const getContactabilityIcon = (score: number) => {
  if (score >= 70) return SignalHigh;
  if (score >= 40) return SignalMedium;
  return SignalLow;
};

const getContactabilityLabel = (score: number) => {
  if (score >= 70) return "High";
  if (score >= 40) return "Moderate";
  return "Low";
};

export function BestCurrentInfoPanel({ caseId, compact = false }: BestCurrentInfoPanelProps) {
  const { data: snapshot, isLoading, error } = useQuery({
    queryKey: ["debtor-latest-snapshot", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_case_latest_snapshot_jsonb", { p_case_id: caseId });
      
      if (error) throw error;
      return data?.[0] as LatestSnapshot | null;
    },
    enabled: !!caseId,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-6 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-4">
          <div className="text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Failed to load snapshot data
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasAnyData = snapshot?.best_employment || snapshot?.best_address || 
                     snapshot?.best_phone || snapshot?.best_email || 
                     snapshot?.best_banking || snapshot?.best_property;

  const contactabilityScore = snapshot?.contactability_score || 0;
  const ContactabilityIcon = getContactabilityIcon(contactabilityScore);

  return (
    <Card className={compact ? "" : "border-primary/30"}>
      <CardHeader className={compact ? "pb-2 pt-3" : "pb-3"}>
        <div className="flex items-center justify-between">
          <CardTitle className={`flex items-center gap-2 ${compact ? "text-sm" : "text-base"}`}>
            <Target className="h-4 w-4 text-primary" />
            Best Current Info
            <Badge variant="outline" className="ml-1 text-[10px]">Enforcement Ready</Badge>
          </CardTitle>
          {/* Contactability Score */}
          <div className="flex items-center gap-2">
            <ContactabilityIcon className={`h-4 w-4 ${getContactabilityColor(contactabilityScore)}`} />
            <div className="text-right">
              <div className={`text-sm font-semibold ${getContactabilityColor(contactabilityScore)}`}>
                {contactabilityScore}%
              </div>
              <div className="text-[10px] text-muted-foreground">
                {getContactabilityLabel(contactabilityScore)} Contactability
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className={compact ? "pt-0 space-y-2" : "space-y-3"}>
        {!hasAnyData ? (
          <div className="text-center py-4 text-muted-foreground">
            <Signal className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No verified information available yet</p>
            <p className="text-xs mt-1">Run searches and verify leads to populate this panel</p>
          </div>
        ) : (
          <div className="grid gap-2">
            {/* Best Employment - for Wage Garnishment */}
            <InfoRow
              icon={Building2}
              label="Employer"
              sublabel="Wage Garnishment"
              value={snapshot?.best_employment?.employer_name}
              secondary={snapshot?.best_employment?.job_title}
              extra={snapshot?.best_employment?.employer_phone}
              status={snapshot?.best_employment?.is_current ? "current" : "historical"}
              compact={compact}
            />

            {/* Best Address - for Service of Process */}
            <InfoRow
              icon={MapPin}
              label="Address"
              sublabel="Service of Process"
              value={formatAddress(snapshot?.best_address)}
              status={snapshot?.best_address?.is_current ? "current" : "historical"}
              compact={compact}
            />

            {/* Best Phone */}
            <InfoRow
              icon={Phone}
              label="Phone"
              sublabel="Contact"
              value={snapshot?.best_phone?.phone_number}
              secondary={snapshot?.best_phone?.phone_type}
              badges={[
                snapshot?.best_phone?.phone_type === "MOBILE" && "Mobile",
                snapshot?.best_phone?.is_connected && "Connected"
              ].filter(Boolean) as string[]}
              status={snapshot?.best_phone?.is_current ? "current" : "historical"}
              compact={compact}
            />

            {/* Best Email */}
            <InfoRow
              icon={Mail}
              label="Email"
              sublabel="Digital Contact"
              value={snapshot?.best_email?.email}
              status={snapshot?.best_email?.is_current ? "current" : "historical"}
              compact={compact}
            />

            {/* Best Banking - for Bank Levy */}
            <InfoRow
              icon={Landmark}
              label="Bank"
              sublabel="Bank Levy"
              value={snapshot?.best_banking?.bank_name}
              secondary={snapshot?.best_banking?.account_type}
              badges={[
                snapshot?.best_banking?.relationship === "CONFIRMED" && "Confirmed",
                snapshot?.best_banking?.relationship === "LIKELY" && "Likely"
              ].filter(Boolean) as string[]}
              compact={compact}
            />

            {/* Best Property - for Liens */}
            <InfoRow
              icon={Home}
              label="Property"
              sublabel="Lien Target"
              value={snapshot?.best_property?.property_address}
              secondary={snapshot?.best_property?.equity_estimate 
                ? `Est. Equity: $${Number(snapshot.best_property.equity_estimate).toLocaleString()}`
                : snapshot?.best_property?.market_value 
                  ? `Value: $${Number(snapshot.best_property.market_value).toLocaleString()}`
                  : null
              }
              badges={[
                snapshot?.best_property?.ownership_type === "OWNER" && "Owner"
              ].filter(Boolean) as string[]}
              compact={compact}
            />
          </div>
        )}

        {/* Contactability Progress Bar */}
        {hasAnyData && (
          <div className="pt-2 border-t">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-muted-foreground">Overall Contactability</span>
              <span className={`font-medium ${getContactabilityColor(contactabilityScore)}`}>
                {contactabilityScore}/100
              </span>
            </div>
            <Progress 
              value={contactabilityScore} 
              className="h-2"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Helper component for each info row
interface InfoRowProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sublabel?: string;
  value?: string | null;
  secondary?: string | null;
  extra?: string | null;
  badges?: string[];
  status?: "current" | "historical";
  compact?: boolean;
}

function InfoRow({ 
  icon: Icon, 
  label, 
  sublabel, 
  value, 
  secondary, 
  extra,
  badges = [], 
  status,
  compact 
}: InfoRowProps) {
  if (!value) {
    return (
      <div className={`flex items-center gap-3 p-2 rounded-md bg-muted/30 ${compact ? "py-1.5" : ""}`}>
        <Icon className="h-4 w-4 text-muted-foreground/50" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground/70">{label}</span>
            {sublabel && (
              <span className="text-[10px] text-muted-foreground/50">({sublabel})</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground/50 italic">Not available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-3 p-2 rounded-md bg-muted/30 ${compact ? "py-1.5" : ""} ${status === "current" ? "border-l-2 border-l-green-500" : ""}`}>
      <Icon className="h-4 w-4 text-primary mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          {sublabel && (
            <span className="text-[10px] text-muted-foreground/70">({sublabel})</span>
          )}
          {status === "current" && (
            <Badge variant="outline" className="h-4 px-1 text-[9px] bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30">
              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
              Current
            </Badge>
          )}
          {badges.map((badge, i) => (
            <Badge key={i} variant="secondary" className="h-4 px-1 text-[9px]">
              {badge}
            </Badge>
          ))}
        </div>
        <p className={`font-medium truncate ${compact ? "text-xs" : "text-sm"}`}>{value}</p>
        {secondary && (
          <p className="text-xs text-muted-foreground truncate">{secondary}</p>
        )}
        {extra && (
          <p className="text-xs text-muted-foreground truncate">{extra}</p>
        )}
      </div>
    </div>
  );
}

// Helper to format address from JSONB
function formatAddress(addressData: any): string | null {
  if (!addressData) return null;
  
  const parts = [
    addressData.address_line1 || addressData.street,
    addressData.city,
    addressData.state,
    addressData.zip_code || addressData.zip
  ].filter(Boolean);
  
  if (parts.length === 0) return null;
  
  // Format as "Street, City, ST ZIP"
  if (parts.length >= 3) {
    return `${parts[0]}, ${parts[1]}, ${parts[2]}${parts[3] ? ' ' + parts[3] : ''}`;
  }
  
  return parts.join(', ');
}
