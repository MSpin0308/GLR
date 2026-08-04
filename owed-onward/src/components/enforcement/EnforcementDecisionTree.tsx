import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Gavel, 
  ChevronDown, 
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Grid3X3,
  List
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { 
  enforcementGroups, 
  getGroupedCategories,
  EnforcementGroup,
  EnforcementCategoryId
} from "@/config/enforcementCategories";
import { useEnforcementReadiness, CategoryReadiness } from "@/hooks/useEnforcementReadiness";
import { EnforcementCategoryCard } from "./EnforcementCategoryCard";
import { DecisionTreeFlowchart } from "./DecisionTreeFlowchart";

interface EnforcementDecisionTreeProps {
  caseId: string;
  judgmentState: string;
  caseData?: {
    employer_name?: string | null;
    known_bank_name?: string | null;
    debtor_business_name?: string | null;
    vehicle_make?: string | null;
    vehicle_vin?: string | null;
  };
  onPathSelected?: (path: string) => void;
}

type ViewMode = "grid" | "list";

export function EnforcementDecisionTree({
  caseId,
  judgmentState,
  caseData,
  onPathSelected
}: EnforcementDecisionTreeProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [expandedGroups, setExpandedGroups] = useState<Set<EnforcementGroup>>(
    new Set(["collection", "discovery"])
  );

  const { readiness, summary, verifiedAssets } = useEnforcementReadiness(caseId, caseData);
  const groupedCategories = getGroupedCategories();

  // Determine what intel we have
  const hasEmployment = useMemo(() => {
    return verifiedAssets?.some(a => a.asset_type === "employment") || !!caseData?.employer_name;
  }, [verifiedAssets, caseData]);

  const hasBankAccount = useMemo(() => {
    return verifiedAssets?.some(a => a.asset_type === "bank_account") || !!caseData?.known_bank_name;
  }, [verifiedAssets, caseData]);

  const hasProperty = useMemo(() => {
    return verifiedAssets?.some(a => a.asset_type === "real_property");
  }, [verifiedAssets]);

  const hasVehicle = useMemo(() => {
    return verifiedAssets?.some(a => a.asset_type === "vehicle") || !!caseData?.vehicle_make;
  }, [verifiedAssets, caseData]);

  const hasBusiness = useMemo(() => {
    return verifiedAssets?.some(a => a.asset_type === "business") || !!caseData?.debtor_business_name;
  }, [verifiedAssets, caseData]);

  const hasAnyVerifiedIntel = summary.ready > 0;

  const toggleGroup = (group: EnforcementGroup) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(group)) {
        next.delete(group);
      } else {
        next.add(group);
      }
      return next;
    });
  };

  const getReadinessForCategory = (categoryId: EnforcementCategoryId): CategoryReadiness | undefined => {
    return readiness.find(r => r.category.id === categoryId);
  };

  const handleStartPath = async (categoryId: string) => {
    setLoading(categoryId);

    try {
      // Define route mappings for known categories
      const routeMap: Record<string, string> = {
        wage_garnishment: `/admin/enforcement/${caseId}/wage-garnishment`,
        bank_levy: `/admin/enforcement/${caseId}/bank-levy`,
        real_estate_lien: `/admin/enforcement/${caseId}/property-lien`,
        property_lien: `/admin/enforcement/${caseId}/property-lien`,
        vehicle_levy: `/admin/enforcement/${caseId}/vehicle-seizure`,
        vehicle_seizure: `/admin/enforcement/${caseId}/vehicle-seizure`,
        debtor_exam: `/admin/discovery/${caseId}`,
        debtor_interrogatories: `/admin/discovery/${caseId}`,
        post_judgment_discovery: `/admin/discovery/${caseId}`,
        subpoena: `/admin/discovery/${caseId}`,
        asset_location_notice: `/admin/discovery/${caseId}`
      };

      const route = routeMap[categoryId];

      if (route) {
        navigate(route);
      } else {
        // For other categories, create an enforcement action record
        const { error } = await supabase
          .from("enforcement_actions")
          .insert({
            case_id: caseId,
            action_type: categoryId,
            status: "pending"
          });

        if (error) throw error;
        toast.success(`Started ${categoryId.replace(/_/g, " ")} workflow`);
        onPathSelected?.(categoryId);
      }
    } catch (error: any) {
      console.error("Error starting path:", error);
      toast.error(error.message || "Failed to start enforcement path");
    } finally {
      setLoading(null);
    }
  };

  const handleSelectFromTree = (categoryId: string) => {
    // Scroll to the category if in grid view, or just start it
    handleStartPath(categoryId);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5" />
              Enforcement Decision Tree
            </CardTitle>
            <CardDescription>
              31 enforcement categories organized by type. Green paths are ready to start.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Quick Status Summary */}
        <div className="flex flex-wrap gap-3">
          <Badge variant="default" className="bg-green-600 text-white">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            {summary.ready} Ready
          </Badge>
          <Badge variant="secondary">
            <AlertCircle className="h-3 w-3 mr-1" />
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

        {/* Warning if no verified intel */}
        {!hasAnyVerifiedIntel && (
          <Alert className="border-yellow-500 bg-yellow-50">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="ml-2">
              <p className="text-sm font-medium text-yellow-800">No Verified Intelligence Found</p>
              <p className="text-xs text-yellow-700">
                Run searches in the Intelligence tab first, then verify the results. 
                Discovery paths are available without verified assets.
              </p>
            </AlertDescription>
          </Alert>
        )}

        {/* Decision Tree Flowchart */}
        <DecisionTreeFlowchart
          judgmentState={judgmentState}
          summary={summary}
          hasEmployment={hasEmployment}
          hasBankAccount={hasBankAccount}
          hasProperty={hasProperty}
          hasVehicle={hasVehicle}
          hasBusiness={hasBusiness}
          onSelectCategory={handleSelectFromTree}
        />

        {/* Category Groups */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid grid-cols-4 lg:grid-cols-7 w-full">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="collection">Collection</TabsTrigger>
            <TabsTrigger value="liens">Liens</TabsTrigger>
            <TabsTrigger value="discovery">Discovery</TabsTrigger>
            <TabsTrigger value="court_orders">Court Orders</TabsTrigger>
            <TabsTrigger value="administrative">Admin</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4 space-y-4">
            {(Object.keys(groupedCategories) as EnforcementGroup[]).map((group) => (
              <Collapsible
                key={group}
                open={expandedGroups.has(group)}
                onOpenChange={() => toggleGroup(group)}
              >
                <CollapsibleTrigger asChild>
                  <Button
                    variant="ghost"
                    className="w-full justify-between p-4 h-auto"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{enforcementGroups[group].label}</span>
                      <Badge variant="outline">{groupedCategories[group].length}</Badge>
                    </div>
                    {expandedGroups.has(group) ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2">
                  {viewMode === "grid" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {groupedCategories[group].map((category) => {
                        const categoryReadiness = getReadinessForCategory(category.id);
                        if (!categoryReadiness) return null;
                        return (
                          <EnforcementCategoryCard
                            key={category.id}
                            readiness={categoryReadiness}
                            onStart={handleStartPath}
                            loading={loading === category.id}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {groupedCategories[group].map((category) => {
                        const categoryReadiness = getReadinessForCategory(category.id);
                        if (!categoryReadiness) return null;
                        return (
                          <EnforcementCategoryCard
                            key={category.id}
                            readiness={categoryReadiness}
                            onStart={handleStartPath}
                            loading={loading === category.id}
                            compact
                          />
                        );
                      })}
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            ))}
          </TabsContent>

          {/* Individual group tabs */}
          {(Object.keys(groupedCategories) as EnforcementGroup[]).map((group) => (
            <TabsContent key={group} value={group} className="mt-4">
              <div className="mb-4">
                <h3 className="font-semibold">{enforcementGroups[group].label}</h3>
                <p className="text-sm text-muted-foreground">
                  {enforcementGroups[group].description}
                </p>
              </div>
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupedCategories[group].map((category) => {
                    const categoryReadiness = getReadinessForCategory(category.id);
                    if (!categoryReadiness) return null;
                    return (
                      <EnforcementCategoryCard
                        key={category.id}
                        readiness={categoryReadiness}
                        onStart={handleStartPath}
                        loading={loading === category.id}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {groupedCategories[group].map((category) => {
                    const categoryReadiness = getReadinessForCategory(category.id);
                    if (!categoryReadiness) return null;
                    return (
                      <EnforcementCategoryCard
                        key={category.id}
                        readiness={categoryReadiness}
                        onStart={handleStartPath}
                        loading={loading === category.id}
                        compact
                      />
                    );
                  })}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
