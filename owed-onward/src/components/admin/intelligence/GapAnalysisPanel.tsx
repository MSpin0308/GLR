import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Search, ChevronDown, Target, Zap, DollarSign, Gavel, RefreshCw, Loader2, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface GapAnalysisPanelProps {
  caseId: string;
  caseData: any;
  leads: any[];
  assets: any[];
}

function mapToKnownFields(caseData: any, leads: any[], assets: any[]): Record<string, any> {
  const fields: Record<string, any> = {};
  
  if (caseData.debtor_name || caseData.debtor_first_name) fields.full_legal_name = caseData.debtor_name || `${caseData.debtor_first_name} ${caseData.debtor_last_name}`;
  if (caseData.debtor_dob) fields.date_of_birth = caseData.debtor_dob;
  if (caseData.court_case_number) fields.judgment_case_number = caseData.court_case_number;
  if (caseData.court_name) fields.court_name = caseData.court_name;
  if (caseData.judgment_date) fields.judgment_date = caseData.judgment_date;
  if (caseData.original_judgment_amount) fields.judgment_amount = caseData.original_judgment_amount;
  fields.current_balance = caseData.current_balance_owed || caseData.original_judgment_amount;
  fields.judgment_status = caseData.status || "active";
  if (caseData.has_bankruptcy_filing !== undefined) fields.bankruptcy_history = caseData.has_bankruptcy_filing ? "yes" : "no";
  if (caseData.is_military_service_member !== undefined) fields.military_status = caseData.is_military_service_member ? "active" : "none";
  if (caseData.debtor_address_line1) fields.current_address = caseData.debtor_address_line1;
  if (caseData.debtor_county) fields.county_of_residence = caseData.debtor_county;
  if (caseData.debtor_state) fields.state_of_residence = caseData.debtor_state;

  const dp = caseData.debtor_profile || {};
  if (dp.employer_name) fields.employer_name = dp.employer_name;
  if (dp.employer_address) fields.employer_address = dp.employer_address;
  if (dp.known_bank_name || dp.direct_deposit_bank) fields.bank_name = dp.known_bank_name || dp.direct_deposit_bank;
  if (dp.debtor_business_name) fields.business_legal_name = dp.debtor_business_name;
  if (dp.vehicle_description) fields.vehicles = dp.vehicle_description;
  if (dp.known_property_address) fields.property_address = dp.known_property_address;

  for (const lead of leads) {
    if (lead.status !== "verified" && lead.status !== "confirmed") continue;
    const cat = (lead.lead_type || lead.category || "").toLowerCase();
    const d = lead.data_json || {};
    if (cat === "employment" && d.employer_name) { fields.employer_name = d.employer_name; if (d.address) fields.employer_address = d.address; }
    if ((cat === "bank" || cat === "bank_account") && d.bank_name) fields.bank_name = d.bank_name;
    if ((cat === "property" || cat === "real_property") && d.address) fields.property_address = d.address;
    if (cat === "vehicle" && d.description) fields.vehicles = d.description;
    if (cat === "address" && d.address) fields.current_address = d.address;
    if (cat === "business" && d.business_name) fields.business_legal_name = d.business_name;
  }

  for (const asset of assets) {
    if (!asset.verified) continue;
    if (asset.asset_type === "employment" && asset.employer_name) fields.employer_name = asset.employer_name;
    if ((asset.asset_type === "bank_account" || asset.asset_type === "bank") && asset.bank_name) fields.bank_name = asset.bank_name;
    if ((asset.asset_type === "real_property" || asset.asset_type === "property") && (asset.property_address || asset.description)) fields.property_address = asset.property_address || asset.description;
    if (asset.asset_type === "vehicle" && asset.description) fields.vehicles = asset.description;
  }

  return fields;
}

export function GapAnalysisPanel({ caseId, caseData, leads, assets }: GapAnalysisPanelProps) {
  const [gapData, setGapData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const fetchGapAnalysis = async () => {
    setLoading(true);
    try {
      const fields = mapToKnownFields(caseData, leads, assets);
      const res = await fetch(`${BRIDGE_URL}/api/glrs/intelligence/gap-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (res.ok) setGapData(await res.json());
    } catch (e) { toast.error("Failed to load gap analysis"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGapAnalysis(); }, [caseId]);

  if (!gapData) return null;

  const { total_missing, osint_fillable, third_party_fillable, court_discovery_needed, recommendations, unlock_paths } = gapData;
  const completeness = total_missing === 0 ? 100 : Math.max(0, 100 - (total_missing * 3));

  return (
    <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50/50 to-transparent" data-testid="gap-analysis-panel">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-indigo-600" />
            <CardTitle className="text-base">Intelligence Gap Analysis</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={total_missing === 0 ? "default" : total_missing <= 5 ? "secondary" : "destructive"} className="text-xs">
              {total_missing} gaps
            </Badge>
            <Button variant="ghost" size="sm" onClick={fetchGapAnalysis} disabled={loading}>
              {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            </Button>
          </div>
        </div>
        <CardDescription className="text-xs">
          What data is missing and the most cost-effective way to fill each gap
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Unlock Paths */}
        {unlock_paths && (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-1.5">
            {Object.entries(unlock_paths).map(([pathId, info]: [string, any]) => (
              <div key={pathId} className={`p-1.5 rounded text-center text-[10px] border transition-colors ${
                info.unlocked 
                  ? 'bg-green-50 border-green-300 text-green-700' 
                  : 'bg-gray-50 border-gray-200 text-gray-500'
              }`} data-testid={`unlock-path-${pathId}`}>
                {info.unlocked ? <Unlock className="h-3 w-3 mx-auto mb-0.5" /> : <Lock className="h-3 w-3 mx-auto mb-0.5" />}
                <div className="font-semibold capitalize">{pathId.replace('_', ' ')}</div>
                {!info.unlocked && info.missing_labels?.length > 0 && (
                  <div className="text-[9px] mt-0.5 text-gray-400 truncate" title={info.missing_labels.join(", ")}>
                    Need: {info.missing_labels[0]}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Source Summary */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 rounded-lg bg-blue-50 border border-blue-200" data-testid="gap-osint-count">
            <Search className="h-4 w-4 mx-auto text-blue-600 mb-1" />
            <div className="text-lg font-bold text-blue-700">{osint_fillable}</div>
            <div className="text-[10px] text-blue-600">OSINT Can Fill</div>
            <div className="text-[9px] text-blue-500">Free</div>
          </div>
          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200" data-testid="gap-thirdparty-count">
            <DollarSign className="h-4 w-4 mx-auto text-amber-600 mb-1" />
            <div className="text-lg font-bold text-amber-700">{third_party_fillable}</div>
            <div className="text-[10px] text-amber-600">Third-Party</div>
            <div className="text-[9px] text-amber-500">$5-30/search</div>
          </div>
          <div className="p-2 rounded-lg bg-purple-50 border border-purple-200" data-testid="gap-court-count">
            <Gavel className="h-4 w-4 mx-auto text-purple-600 mb-1" />
            <div className="text-lg font-bold text-purple-700">{court_discovery_needed}</div>
            <div className="text-[10px] text-purple-600">Court Discovery</div>
            <div className="text-[9px] text-purple-500">Filing fees</div>
          </div>
        </div>

        {/* Expandable Recommendations */}
        <Collapsible open={expanded} onOpenChange={setExpanded}>
          <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground w-full justify-center">
            {expanded ? "Hide" : "Show"} detailed recommendations
            <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 space-y-3">
            {recommendations?.map((rec: any, i: number) => (
              <div key={i} className="p-3 rounded-lg border bg-background">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">Priority {rec.priority}</Badge>
                    <span className="font-medium text-sm">{rec.source}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{rec.cost}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{rec.description}</p>
                <div className="text-xs">
                  <span className="font-medium">{rec.fields_fillable} fields fillable</span>
                  {rec.fields && typeof rec.fields === 'object' && !Array.isArray(rec.fields) && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.keys(rec.fields).slice(0, 6).map((field: string) => (
                        <Badge key={field} variant="secondary" className="text-[9px]">
                          {field.replace(/_/g, ' ')}
                        </Badge>
                      ))}
                      {Object.keys(rec.fields).length > 6 && (
                        <Badge variant="secondary" className="text-[9px]">+{Object.keys(rec.fields).length - 6} more</Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
