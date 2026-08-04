import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CheckCircle, AlertTriangle, XCircle, ChevronDown, Zap, Search, Gavel, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const BRIDGE_URL = import.meta.env.VITE_AGENT_BRIDGE_URL || window.location.origin;

interface EnforcementReadinessProps {
  caseId: string;
  caseData: any; // Full case record from Supabase
  intelligenceLeads?: any[]; // debtor_intelligence_leads
}

function mapCaseToReadinessFields(caseData: any, leads: any[]): Record<string, any> {
  const fields: Record<string, any> = {};

  // Core ID
  if (caseData.debtor_name || caseData.debtor_first_name) fields.full_legal_name = caseData.debtor_name || `${caseData.debtor_first_name} ${caseData.debtor_last_name}`;
  if (caseData.debtor_dob) fields.date_of_birth = caseData.debtor_dob;
  if (caseData.debtor_ssn_full) fields.ssn_full = true;
  if (caseData.court_case_number) fields.judgment_case_number = caseData.court_case_number;
  if (caseData.court_name) fields.court_name = caseData.court_name;
  if (caseData.judgment_date) fields.judgment_date = caseData.judgment_date;
  if (caseData.original_judgment_amount) fields.judgment_amount = caseData.original_judgment_amount;
  fields.current_balance = caseData.current_balance_owed || caseData.original_judgment_amount;
  fields.judgment_status = caseData.status || "active";
  fields.bankruptcy_history = caseData.has_bankruptcy_filing === true ? "yes" : (caseData.has_bankruptcy_filing === false ? "no" : "");
  // Military / SCRA check
  if (caseData.is_military_service_member !== undefined && caseData.is_military_service_member !== null) {
    fields.military_status = caseData.is_military_service_member ? "active" : "none";
  }

  // Address
  if (caseData.debtor_address_line1) fields.current_address = caseData.debtor_address_line1;
  if (caseData.debtor_county) fields.county_of_residence = caseData.debtor_county;
  if (caseData.debtor_state) fields.state_of_residence = caseData.debtor_state;

  // Employment
  if (caseData.employer_name) fields.employer_name = caseData.employer_name;
  if (caseData.employer_address) fields.employer_address = caseData.employer_address;
  if (caseData.employer_phone) fields.employer_phone = caseData.employer_phone;

  // Banking
  if (caseData.known_bank_name) fields.bank_name = caseData.known_bank_name;

  // Vehicles
  if (caseData.vehicle_description || caseData.vehicle_license_plate) fields.vehicles = true;

  // Business
  if (caseData.judgment_against_business) fields.business_legal_name = caseData.debtor_name;
  
  // Business details from debtor_profile
  const dp = caseData.debtor_profile;
  if (dp) {
    if (dp.debtor_business_name) fields.business_legal_name = dp.debtor_business_name;
    if (dp.debtor_business_address) fields.business_address = dp.debtor_business_address;
    if (dp.debtor_business_phone) fields.business_phone = dp.debtor_business_phone;
    if (dp.debtor_business_ein) fields.ein = dp.debtor_business_ein;
    if (dp.debtor_registered_agent_name) fields.registered_agent = dp.debtor_registered_agent_name;
    if (dp.known_bank_name) fields.bank_name = fields.bank_name || dp.known_bank_name;
    if (dp.direct_deposit_bank) fields.bank_name = fields.bank_name || dp.direct_deposit_bank;
    if (dp.vehicle_description) fields.vehicles = fields.vehicles || dp.vehicle_description;
    if (dp.recreational_vehicles) fields.boats_rvs = dp.recreational_vehicles;
  }

  // From intelligence leads (verified data takes priority)
  for (const lead of leads) {
    const cat = lead.category?.toLowerCase() || "";
    const status = lead.status;
    if (status !== "verified" && status !== "confirmed") continue;

    if ((cat === "employment") && lead.data_json?.employer_name) { fields.employer_name = lead.data_json.employer_name; if (lead.data_json?.address) fields.employer_address = lead.data_json.address; }
    if ((cat === "bank" || cat === "bank_account") && lead.data_json?.bank_name) fields.bank_name = lead.data_json.bank_name;
    if ((cat === "property" || cat === "real_property") && lead.data_json?.address) fields.property_address = lead.data_json.address;
    if (cat === "vehicle" && lead.data_json?.description) fields.vehicles = lead.data_json.description;
    if (cat === "address" && lead.data_json?.address) fields.current_address = lead.data_json.address;
    if (cat === "business" && lead.data_json?.business_name) fields.business_legal_name = lead.data_json.business_name;
  }

  return fields;
}

export function EnforcementReadinessCard({ caseId, caseData, intelligenceLeads = [] }: EnforcementReadinessProps) {
  const [readiness, setReadiness] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const calculateReadiness = async () => {
    setLoading(true);
    try {
      const fields = mapCaseToReadinessFields(caseData, intelligenceLeads);
      const res = await fetch(`${BRIDGE_URL}/api/glrs/enforcement-readiness`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields)
      });
      setReadiness(await res.json());
    } catch (e) { toast.error("Failed to calculate readiness"); }
    finally { setLoading(false); }
  };

  useEffect(() => { calculateReadiness(); }, [caseId]);

  if (!readiness) return null;

  const score = readiness.enforcement_readiness_score || 0;
  const { available_count, conditional_count, blocked_count } = readiness.summary || {};

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">Enforcement Readiness</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={score >= 70 ? "default" : score >= 40 ? "secondary" : "destructive"} className="text-lg px-3">
              {score}%
            </Badge>
            <Button variant="ghost" size="sm" onClick={calculateReadiness} disabled={loading}>
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>
        <Progress value={score} className="mt-2" />
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Unlock Paths */}
        {readiness.unlock_paths && (
          <div className="grid grid-cols-3 gap-2 mb-2">
            {Object.entries(readiness.unlock_paths).slice(0, 6).map(([pathId, info]: [string, any]) => (
              <div key={pathId} className={`p-1.5 rounded text-center text-[10px] border ${info.unlocked ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <div className="font-semibold capitalize">{pathId.replace('_', ' ')}</div>
                <div>{info.unlocked ? 'Unlocked' : `Need ${info.missing?.length || 0} field${(info.missing?.length || 0) !== 1 ? 's' : ''}`}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-2 rounded-lg bg-green-50 border border-green-200">
            <div className="text-lg font-bold text-green-700">{available_count}</div>
            <div className="text-xs text-green-600">Available Now</div>
          </div>
          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
            <div className="text-lg font-bold text-amber-700">{conditional_count}</div>
            <div className="text-xs text-amber-600">Need More Info</div>
          </div>
          <div className="p-2 rounded-lg bg-red-50 border border-red-200">
            <div className="text-lg font-bold text-red-700">{blocked_count}</div>
            <div className="text-xs text-red-600">Blocked</div>
          </div>
        </div>

        <Collapsible open={showDetails} onOpenChange={setShowDetails}>
          <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground w-full justify-center">
            {showDetails ? "Hide" : "Show"} details <ChevronDown className={`h-3 w-3 transition-transform ${showDetails ? "rotate-180" : ""}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 space-y-3">
            {/* Available Now */}
            {readiness.available?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-green-700 mb-1 flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Available Now</h4>
                <div className="flex flex-wrap gap-1">
                  {readiness.available.map((a: any) => (
                    <Badge key={a.method} variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">{a.name}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Conditional */}
            {readiness.conditional?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> Need More Information</h4>
                {readiness.conditional.slice(0, 5).map((c: any) => (
                  <div key={c.method} className="text-xs py-1 flex justify-between">
                    <span>{c.name}</span>
                    <span className="text-muted-foreground">Missing: {c.missing_labels?.slice(0, 2).join(", ")}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Blocked with Discovery Recommendations */}
            {readiness.blocked?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-red-700 mb-1 flex items-center gap-1"><XCircle className="h-3 w-3" /> Blocked — Use Discovery to Unlock</h4>
                {readiness.blocked.slice(0, 3).map((b: any) => (
                  <div key={b.method} className="text-xs py-1">
                    <div className="flex justify-between">
                      <span className="font-medium">{b.name}</span>
                      <span className="text-red-600">Need: {b.missing_labels?.slice(0, 2).join(", ")}</span>
                    </div>
                    {b.recommended_discovery?.length > 0 && (
                      <div className="text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Search className="h-3 w-3" /> Try: {b.recommended_discovery.join(", ")}
                      </div>
                    )}
                    {b.recommended_services?.length > 0 && (
                      <div className="text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Gavel className="h-3 w-3" /> Or: {b.recommended_services.map((s: any) => s.name).join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
