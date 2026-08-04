import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { 
  Briefcase, 
  Building2, 
  Home, 
  Car, 
  FileSearch, 
  Gavel,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface IntelligenceSummary {
  hasEmployment: boolean;
  hasBankAccounts: boolean;
  hasRealProperty: boolean;
  hasVehicles: boolean;
  employerName?: string;
  bankName?: string;
  propertyAddress?: string;
  vehicleInfo?: string;
}

interface EnforcementPathSelectorProps {
  caseId: string;
  judgmentState: string;
  intelligenceSummary?: IntelligenceSummary;
  onPathSelected?: (path: string) => void;
}

const enforcementPaths = [
  {
    id: "wage_garnishment",
    title: "Wage Garnishment",
    description: "Garnish debtor's wages through employer",
    icon: Briefcase,
    requiresIntel: "employment",
    steps: ["Generate Writ of Garnishment", "Serve Employer", "Monitor Payments"]
  },
  {
    id: "bank_levy",
    title: "Bank Levy",
    description: "Freeze and levy bank account funds",
    icon: Building2,
    requiresIntel: "bank",
    steps: ["Generate Writ of Execution", "Serve Bank", "Process Levy"]
  },
  {
    id: "property_lien",
    title: "Property Lien",
    description: "Place lien on real property",
    icon: Home,
    requiresIntel: "property",
    steps: ["Generate Judgment Lien", "Record with County", "Monitor Sale"]
  },
  {
    id: "vehicle_seizure",
    title: "Vehicle Seizure",
    description: "Levy on titled vehicles",
    icon: Car,
    requiresIntel: "vehicle",
    steps: ["Generate Writ of Execution", "Coordinate with Sheriff", "Process Seizure"]
  },
  {
    id: "discovery",
    title: "Post-Judgment Discovery",
    description: "Discover debtor assets through legal process",
    icon: FileSearch,
    requiresIntel: null,
    steps: ["Send Interrogatories", "Schedule Debtor Exam", "Subpoena Records"]
  },
  {
    id: "turnover_order",
    title: "Turnover Order",
    description: "Court order to turn over non-exempt assets",
    icon: Gavel,
    requiresIntel: null,
    steps: ["File Motion", "Attend Hearing", "Execute Order"]
  }
];

export function EnforcementPathSelector({ 
  caseId, 
  judgmentState,
  intelligenceSummary,
  onPathSelected 
}: EnforcementPathSelectorProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const getPathStatus = (pathId: string) => {
    if (!intelligenceSummary) return "unknown";
    
    switch (pathId) {
      case "wage_garnishment":
        return intelligenceSummary.hasEmployment ? "ready" : "needs_intel";
      case "bank_levy":
        return intelligenceSummary.hasBankAccounts ? "ready" : "needs_intel";
      case "property_lien":
        return intelligenceSummary.hasRealProperty ? "ready" : "needs_intel";
      case "vehicle_seizure":
        return intelligenceSummary.hasVehicles ? "ready" : "needs_intel";
      case "discovery":
      case "turnover_order":
        return "available";
      default:
        return "unknown";
    }
  };

  const getIntelDetails = (pathId: string) => {
    if (!intelligenceSummary) return null;
    
    switch (pathId) {
      case "wage_garnishment":
        return intelligenceSummary.employerName;
      case "bank_levy":
        return intelligenceSummary.bankName;
      case "property_lien":
        return intelligenceSummary.propertyAddress;
      case "vehicle_seizure":
        return intelligenceSummary.vehicleInfo;
      default:
        return null;
    }
  };

  const handleStartPath = async (pathId: string) => {
    setLoading(pathId);
    
    try {
      switch (pathId) {
        case "wage_garnishment":
          navigate(`/admin/enforcement/${caseId}/wage-garnishment`);
          break;
        case "bank_levy":
          navigate(`/admin/enforcement/${caseId}/bank-levy`);
          break;
        case "property_lien":
          navigate(`/admin/enforcement/${caseId}/property-lien`);
          break;
        case "vehicle_seizure":
          navigate(`/admin/enforcement/${caseId}/vehicle-seizure`);
          break;
        case "discovery":
          navigate(`/admin/discovery/${caseId}`);
          break;
        case "turnover_order":
          // Create enforcement action for turnover
          const { error } = await supabase
            .from("enforcement_actions")
            .insert({
              case_id: caseId,
              action_type: "turnover_order",
              status: "pending"
            });
          
          if (error) throw error;
          toast.success("Turnover order process started");
          onPathSelected?.(pathId);
          break;
        default:
          toast.info(`${pathId} workflow - Coming soon`);
      }
    } catch (error: any) {
      console.error("Error starting path:", error);
      toast.error(error.message || "Failed to start enforcement path");
    } finally {
      setLoading(null);
    }
  };

  const hasAnyVerifiedIntel = intelligenceSummary && (
    intelligenceSummary.hasEmployment || 
    intelligenceSummary.hasBankAccounts || 
    intelligenceSummary.hasRealProperty || 
    intelligenceSummary.hasVehicles
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gavel className="h-5 w-5" />
          Enforcement Path Selector
        </CardTitle>
        <CardDescription>
          Choose an enforcement action based on available debtor intelligence.
          <span className="block mt-1 text-xs">
            <strong>How it works:</strong> Paths marked "Ready" have verified intelligence data. 
            Clicking "Start" will navigate you to the document generation workflow.
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Warning if no verified intel */}
        {!hasAnyVerifiedIntel && (
          <Alert className="border-yellow-500 bg-yellow-50">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <div className="ml-2">
              <p className="text-sm font-medium text-yellow-800">No Verified Intelligence Found</p>
              <p className="text-xs text-yellow-700">
                Run searches in the Intelligence tab first, then verify the results before starting enforcement.
                You can still use Discovery or Turnover Order without verified assets.
              </p>
            </div>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {enforcementPaths.map((path) => {
            const status = getPathStatus(path.id);
            const intelDetails = getIntelDetails(path.id);
            const Icon = path.icon;
            
            return (
              <Card 
                key={path.id}
                className={`relative overflow-hidden transition-all hover:shadow-md ${
                  status === "ready" ? "border-primary/50 bg-primary/5" : ""
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 rounded-lg bg-muted">
                      <Icon className="h-5 w-5" />
                    </div>
                    {status === "ready" && (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Ready
                      </Badge>
                    )}
                    {status === "needs_intel" && (
                      <Badge variant="secondary">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Needs Intel
                      </Badge>
                    )}
                    {status === "available" && (
                      <Badge variant="outline">
                        <Clock className="h-3 w-3 mr-1" />
                        No Intel Needed
                      </Badge>
                    )}
                  </div>
                  
                  <h3 className="font-semibold mb-1">{path.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {path.description}
                  </p>
                  
                  {intelDetails && (
                    <div className="p-2 bg-green-50 border border-green-200 rounded mb-3">
                      <p className="text-xs text-green-800 font-medium">
                        ✓ Verified: {intelDetails}
                      </p>
                    </div>
                  )}
                  
                  {status === "needs_intel" && (
                    <p className="text-xs text-muted-foreground mb-3 italic">
                      Requires verified {path.requiresIntel} data from Intelligence tab
                    </p>
                  )}
                  
                  <div className="space-y-1 mb-4">
                    <p className="text-xs font-medium text-muted-foreground">Workflow:</p>
                    {path.steps.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </span>
                        {step}
                      </div>
                    ))}
                  </div>
                  
                  <Button 
                    className="w-full"
                    variant={status === "ready" ? "default" : "outline"}
                    size="sm"
                    disabled={loading === path.id}
                    onClick={() => handleStartPath(path.id)}
                  >
                    {loading === path.id ? (
                      "Loading..."
                    ) : (
                      <>
                        {status === "ready" ? "Start Workflow" : status === "available" ? "Start Process" : "Start Anyway"}
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}