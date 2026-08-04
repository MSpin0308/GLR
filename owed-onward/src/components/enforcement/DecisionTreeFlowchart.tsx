import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  ChevronDown, 
  ChevronRight, 
  CheckCircle2, 
  XCircle,
  Lightbulb,
  ArrowDown,
  ArrowRight
} from "lucide-react";
import { useState } from "react";
import { ReadinessSummary } from "@/hooks/useEnforcementReadiness";
import { cn } from "@/lib/utils";

interface DecisionNode {
  id: string;
  question: string;
  yesAction?: string;
  noAction?: string;
  yesLeadsTo?: string;
  noLeadsTo?: string;
}

interface DecisionTreeFlowchartProps {
  judgmentState: string;
  summary: ReadinessSummary;
  hasEmployment: boolean;
  hasBankAccount: boolean;
  hasProperty: boolean;
  hasVehicle: boolean;
  hasBusiness: boolean;
  onSelectCategory: (categoryId: string) => void;
}

const decisionNodes: DecisionNode[] = [
  {
    id: "start",
    question: "Is the judgment docketed/transcribed?",
    noAction: "judgment_docketing",
    yesLeadsTo: "foreign"
  },
  {
    id: "foreign",
    question: "Is this a foreign (out-of-state) judgment?",
    yesAction: "foreign_judgment",
    noLeadsTo: "assets_known"
  },
  {
    id: "assets_known",
    question: "Do you have verified debtor asset information?",
    noLeadsTo: "discovery_path",
    yesLeadsTo: "asset_type"
  },
  {
    id: "discovery_path",
    question: "Start with discovery to locate assets",
    yesAction: "debtor_exam",
    noAction: "debtor_interrogatories"
  },
  {
    id: "asset_type",
    question: "What type of asset are you targeting?",
    yesAction: "wage_garnishment", // wages
    noAction: "bank_levy" // bank
  }
];

export function DecisionTreeFlowchart({
  judgmentState,
  summary,
  hasEmployment,
  hasBankAccount,
  hasProperty,
  hasVehicle,
  hasBusiness,
  onSelectCategory
}: DecisionTreeFlowchartProps) {
  const [expanded, setExpanded] = useState(true);

  // Determine current position in decision tree based on available data
  const getCurrentRecommendation = () => {
    // Priority 1: If we have employment, recommend wage garnishment
    if (hasEmployment) {
      return { action: "wage_garnishment", label: "Wage Garnishment", reason: "Verified employer available" };
    }
    // Priority 2: If we have bank info, recommend bank levy
    if (hasBankAccount) {
      return { action: "bank_levy", label: "Bank Levy", reason: "Verified bank account available" };
    }
    // Priority 3: If we have property, recommend lien
    if (hasProperty) {
      return { action: "real_estate_lien", label: "Real Estate Lien", reason: "Verified property available" };
    }
    // Priority 4: If we have vehicle, recommend vehicle levy
    if (hasVehicle) {
      return { action: "vehicle_levy", label: "Vehicle Levy", reason: "Verified vehicle available" };
    }
    // Priority 5: If we have business, recommend business enforcement
    if (hasBusiness) {
      return { action: "till_tap", label: "Till Tap / Business Levy", reason: "Verified business available" };
    }
    // Default: Start with discovery
    return { action: "debtor_exam", label: "Debtor Examination", reason: "No verified assets - start with discovery" };
  };

  const recommendation = getCurrentRecommendation();

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            Decision Tree - {judgmentState}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      
      {expanded && (
        <CardContent className="pt-0 space-y-4">
          {/* Quick Status */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="default" className="bg-green-600">
              {summary.ready} Ready
            </Badge>
            <Badge variant="secondary">
              {summary.needsIntel} Need Intel
            </Badge>
            <Badge variant="outline">
              {summary.available} Available
            </Badge>
            {summary.blocked > 0 && (
              <Badge variant="destructive">
                {summary.blocked} Blocked
              </Badge>
            )}
          </div>

          {/* Visual Decision Flow */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            {/* Step 1 */}
            <DecisionStep
              question="Do we have verified assets?"
              answer={summary.ready > 0}
              yesLabel={`Yes - ${summary.ready} ready paths`}
              noLabel="No - Start with discovery"
            />

            {summary.ready > 0 ? (
              <>
                <ArrowDown className="h-4 w-4 mx-auto text-green-600" />
                
                {/* Asset Availability */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                  <AssetIndicator label="Employment" available={hasEmployment} />
                  <AssetIndicator label="Bank" available={hasBankAccount} />
                  <AssetIndicator label="Property" available={hasProperty} />
                  <AssetIndicator label="Vehicle" available={hasVehicle} />
                  <AssetIndicator label="Business" available={hasBusiness} />
                </div>
              </>
            ) : (
              <>
                <ArrowDown className="h-4 w-4 mx-auto text-yellow-600" />
                <div className="text-center text-sm text-muted-foreground">
                  Run discovery to locate debtor assets
                </div>
              </>
            )}
          </div>

          {/* Recommendation */}
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Recommended Next Step</p>
                <p className="font-semibold">{recommendation.label}</p>
                <p className="text-sm text-muted-foreground">{recommendation.reason}</p>
              </div>
              <Button 
                size="sm" 
                onClick={() => onSelectCategory(recommendation.action)}
              >
                Start
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

function DecisionStep({ 
  question, 
  answer, 
  yesLabel, 
  noLabel 
}: { 
  question: string; 
  answer: boolean; 
  yesLabel: string; 
  noLabel: string; 
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 bg-background rounded-lg p-3 border">
        <p className="text-sm font-medium">{question}</p>
        <div className="flex gap-4 mt-2">
          <div className={cn(
            "flex items-center gap-1 text-xs",
            answer ? "text-green-600 font-medium" : "text-muted-foreground"
          )}>
            <CheckCircle2 className="h-3 w-3" />
            {yesLabel}
          </div>
          <div className={cn(
            "flex items-center gap-1 text-xs",
            !answer ? "text-yellow-600 font-medium" : "text-muted-foreground"
          )}>
            <XCircle className="h-3 w-3" />
            {noLabel}
          </div>
        </div>
      </div>
    </div>
  );
}

function AssetIndicator({ label, available }: { label: string; available: boolean }) {
  return (
    <div className={cn(
      "flex items-center gap-1 p-2 rounded border text-center justify-center",
      available 
        ? "bg-green-50 border-green-200 text-green-700" 
        : "bg-muted border-transparent text-muted-foreground"
    )}>
      {available ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <XCircle className="h-3 w-3" />
      )}
      {label}
    </div>
  );
}
