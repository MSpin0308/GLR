import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Search, Loader2, Brain, CheckCircle2, ChevronDown, FileText, Building2, MapPin, Rocket, Camera, Users, Home, Briefcase, Car, Landmark, Share2, Scale, Fingerprint, TrendingUp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { ManualLexisNexisEntryForm } from "@/components/admin/intelligence/ManualLexisNexisEntryForm";
import { ManualWorkNumberEntryForm } from "@/components/admin/intelligence/ManualWorkNumberEntryForm";
import { AddIntelligenceDialog } from "@/components/admin/intelligence/AddIntelligenceDialog";
import { ResearchTimelineCard } from "@/components/admin/ResearchTimelineCard";
import { PhotoAnalysisCard } from "@/components/admin/PhotoAnalysisCard";
import { IdentitySection } from "@/components/admin/intelligence/IdentitySection";
import { IntelligenceTimeline } from "@/components/admin/intelligence/IntelligenceTimeline";
import { GenerateReportButton } from "@/components/admin/intelligence/GenerateReportButton";
import { AIPredictionsSection } from "@/components/admin/intelligence/AIPredictionsSection";
import { ManualTracersEntryForm } from "@/components/admin/intelligence/ManualTracersEntryForm";
import { TracersSearchHistory } from "@/components/admin/intelligence/TracersSearchHistory";
import { BusinessIntelSection } from "@/components/admin/intelligence/BusinessIntelSection";
import { BestCurrentInfoPanel } from "@/components/admin/BestCurrentInfoPanel";
import { UnifiedAddressesSection } from "@/components/admin/intelligence/UnifiedAddressesSection";
import { UnifiedEmploymentSection } from "@/components/admin/intelligence/UnifiedEmploymentSection";
import { UnifiedPropertySection } from "@/components/admin/intelligence/UnifiedPropertySection";
import { UnifiedVehicleSection } from "@/components/admin/intelligence/UnifiedVehicleSection";
import { UnifiedBankSection } from "@/components/admin/intelligence/UnifiedBankSection";
import { UnifiedSocialSection } from "@/components/admin/intelligence/UnifiedSocialSection";
import { UnifiedLegalSection } from "@/components/admin/intelligence/UnifiedLegalSection";
import { UnifiedRelationshipsSection } from "@/components/admin/intelligence/UnifiedRelationshipsSection";
import { VerifyLeadDialog } from "@/components/admin/intelligence/VerifyLeadDialog";
import { RejectLeadDialog } from "@/components/admin/intelligence/RejectLeadDialog";
import { CandidatesOverview } from "@/components/admin/intelligence/CandidatesOverview";
import { TierRecommendation } from "@/components/admin/intelligence/TierRecommendation";
import { FieldConfidenceCard } from "@/components/admin/intelligence/FieldConfidenceCard";
import { RelationshipGraphCard } from "@/components/admin/intelligence/RelationshipGraphCard";
import { CollapsibleSection } from "@/components/admin/intelligence/CollapsibleSection";
import { EditAssetDialog } from "@/components/admin/intelligence/EditAssetDialog";
import { GapAnalysisPanel } from "@/components/admin/intelligence/GapAnalysisPanel";

interface CaseIntelligenceTabProps {
  caseId: string;
  caseData: any;
}

export function CaseIntelligenceTab({ caseId, caseData }: CaseIntelligenceTabProps) {
  const queryClient = useQueryClient();
  const [tracersDialogOpen, setTracersDialogOpen] = useState(false);
  const [tloDialogOpen, setTloDialogOpen] = useState(false);
  const [workNumberDialogOpen, setWorkNumberDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addDialogType, setAddDialogType] = useState<"address" | "employment" | "bank" | "property" | "vehicle" | "social_profile" | "legal_history" | "family" | "business">("address");
  const [photoAnalysisOpen, setPhotoAnalysisOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState<string | null>(null);
  
  // Verification dialog state
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  
  // Asset edit dialog state
  const [editAssetDialogOpen, setEditAssetDialogOpen] = useState(false);
  const [assetToEdit, setAssetToEdit] = useState<any>(null);
  
  const openAddDialog = (type: typeof addDialogType) => {
    setAddDialogType(type);
    setAddDialogOpen(true);
  };

  const handleVerifyClick = (lead: any) => {
    setSelectedLead(lead);
    setVerifyDialogOpen(true);
  };

  const handleRejectClick = (lead: any) => {
    setSelectedLead(lead);
    setRejectDialogOpen(true);
  };

  // Revert lead to pending status
  const handleRevertToPending = async (leadId: string) => {
    try {
      const { error } = await supabase
        .from("debtor_intelligence_leads")
        .update({
          status: 'pending',
          verification_method: null,
          reviewed_by: null,
          reviewed_at: null,
          review_notes: null,
          rejection_reason: null
        })
        .eq("id", leadId);
      
      if (error) throw error;
      
      toast.success("Lead reverted to pending status");
      refetchLeads();
    } catch (error: any) {
      toast.error(`Failed to revert lead: ${error.message}`);
    }
  };

  // Asset management functions
  const handleToggleAssetVerified = async (assetId: string, verified: boolean) => {
    try {
      const { error } = await supabase
        .from("debtor_assets")
        .update({ verified })
        .eq("id", assetId);
      
      if (error) throw error;
      
      toast.success(verified ? "Asset marked as verified" : "Asset marked as unverified");
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
    } catch (error: any) {
      toast.error(`Failed to update asset: ${error.message}`);
    }
  };

  const handleToggleAssetExempt = async (assetId: string, exempt: boolean) => {
    try {
      const { error } = await supabase
        .from("debtor_assets")
        .update({ exempt })
        .eq("id", assetId);
      
      if (error) throw error;
      
      toast.success(exempt ? "Asset marked as exempt" : "Exemption removed");
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
    } catch (error: any) {
      toast.error(`Failed to update asset: ${error.message}`);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm("Are you sure you want to delete this asset?")) return;
    
    try {
      const { error } = await supabase
        .from("debtor_assets")
        .delete()
        .eq("id", assetId);
      
      if (error) throw error;
      
      toast.success("Asset deleted");
      queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
    } catch (error: any) {
      toast.error(`Failed to delete asset: ${error.message}`);
    }
  };

  const handleEditAsset = (asset: any) => {
    setAssetToEdit(asset);
    setEditAssetDialogOpen(true);
  };

  const handleEditAssetSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["debtor-assets", caseId] });
  };

  // Get current user
  const { data: currentUser } = useQuery({
    queryKey: ["current-user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  // Fetch intelligence leads
  const { data: leads, refetch: refetchLeads } = useQuery({
    queryKey: ["intelligence-leads", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch debtor profile
  const { data: profileData } = useQuery({
    queryKey: ["debtor-profile", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_profiles")
        .select("*")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch verification score
  const { data: verificationScore } = useQuery({
    queryKey: ["verification-score", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("*")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch assets
  const { data: assets } = useQuery({
    queryKey: ["debtor-assets", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_assets")
        .select("*")
        .eq("case_id", caseId);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const runOsintSearch = async (searchType: string, functionName: string) => {
    setSearchLoading(functionName);
    try {
      toast.info(`Starting ${searchType} search...`, { duration: 2000 });
      
      const body: any = { 
        case_id: caseId,
        user_id: currentUser?.id || null
      };

      // Add specific parameters based on function type
      if (functionName === 'osint-sec-edgar-search') {
        body.company_name = caseData?.debtor_name;
      } else if (functionName === 'osint-nonprofit-search') {
        body.organization_name = caseData?.debtor_name;
      } else if (functionName === 'osint-state-sos-search') {
        body.business_name = caseData?.debtor_name;
        body.state = caseData?.judgment_state;
      } else if (functionName === 'verify-business-location') {
        body.business_name = caseData?.debtor_name;
        if (caseData?.debtor_address_line1 && caseData?.debtor_city && caseData?.debtor_state) {
          body.address = `${caseData.debtor_address_line1}, ${caseData.debtor_city}, ${caseData.debtor_state}`;
        }
      } else if (functionName === 'osint-property-search') {
        body.address = caseData?.debtor_address_line1;
        body.city = caseData?.debtor_city;
        body.state = caseData?.debtor_state;
        body.zip = caseData?.debtor_zip_code;
      } else if (functionName === 'osint-county-assessor') {
        body.county = caseData?.debtor_county || caseData?.judgment_county;
        body.state = caseData?.debtor_state || caseData?.judgment_state;
        body.address = caseData?.debtor_address_line1 
          ? `${caseData.debtor_address_line1}, ${caseData.debtor_city || ''}, ${caseData.debtor_state || ''}`.trim()
          : null;
      }
      
      const { data, error } = await supabase.functions.invoke(functionName, { body });
      
      if (error) throw new Error(error.message || `${searchType} search failed`);
      if (data?.error) throw new Error(data.error);
      
      const leadsFound = data?.leads_found || data?.profiles_found || data?.analyzed || data?.saved_count || 0;
      
      if (leadsFound > 0) {
        toast.success(`${searchType} complete! Found ${leadsFound} leads.`, { duration: 4000 });
      } else {
        toast.info(`${searchType} complete. No new leads found.`, { duration: 3000 });
      }
      
      refetchLeads();
      
      // Auto-calculate verification score
      if (leadsFound > 0) {
        setTimeout(async () => {
          try {
            await supabase.functions.invoke('calculate-verification-score', {
              body: { case_id: caseId }
            });
          } catch (err) {
            console.error('Auto score calculation failed:', err);
          }
        }, 1000);
      }
    } catch (error: any) {
      console.error(`${searchType} error:`, error);
      toast.error(`${searchType} search failed: ${error.message}`, { duration: 6000 });
    } finally {
      setSearchLoading(null);
    }
  };

  // Run full AI PI investigation (proper orchestration)
  const runFullInvestigation = async () => {
    setSearchLoading('run-full-investigation');
    try {
      toast.info("Starting AI PI full investigation pipeline...", { duration: 3000 });
      
      const { data, error } = await supabase.functions.invoke('run-full-investigation', {
        body: { 
          case_id: caseId,
          user_id: currentUser?.id || null,
          mode: 'full'
        }
      });
      
      if (error) throw error;
      
      const phasesCompleted = data?.phases_completed || 0;
      const totalLeads = data?.total_leads_found || 0;
      const tierRec = data?.tier_recommendation || 'tier_1';
      const primaryCount = data?.primary_candidates || 0;
      
      if (tierRec === 'tier_2') {
        toast.warning(`Investigation complete: ${phasesCompleted} phases, ${totalLeads} leads found. Tier 2 recommended - no PRIMARY candidate found.`, { duration: 6000 });
      } else if (primaryCount > 0) {
        toast.success(`Investigation complete! ${phasesCompleted} phases, ${totalLeads} leads. ${primaryCount} PRIMARY candidate(s) identified.`, { duration: 5000 });
      } else {
        toast.info(`Investigation complete: ${phasesCompleted} phases, ${totalLeads} leads found.`, { duration: 4000 });
      }
      
      refetchLeads();
    } catch (error: any) {
      console.error('Full investigation error:', error);
      toast.error(`Investigation failed: ${error.message}`, { duration: 6000 });
    } finally {
      setSearchLoading(null);
    }
  };

  // Run all searches sequentially (legacy method)
  const runAllSearches = async () => {
    const searches = [
      { name: "Address Validation", func: "validate-address" },
      { name: "Employment", func: "osint-employment-search" },
      { name: "Property", func: "osint-property-search" },
      { name: "County Assessor", func: "osint-county-assessor" },
      { name: "Social Media", func: "osint-social-search" },
      { name: "Vehicle", func: "osint-vehicle-search" },
      { name: "Bank", func: "osint-bank-search" },
      { name: "Legal Records", func: "osint-legal-search" },
      { name: "Relationships", func: "osint-relationships-search" },
    ];

    toast.info("Starting comprehensive intelligence search...", { duration: 3000 });

    for (const search of searches) {
      try {
        await runOsintSearch(search.name, search.func);
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error running ${search.name}:`, error);
      }
    }

    toast.info("Running final analysis...", { duration: 2000 });
    await runOsintSearch("Cross-Check", "intelligence-analyzer");
    
    toast.success("All searches completed!", { duration: 4000 });
  };

  // Calculate stats for each lead type
  const getLeadStats = (leadType: string) => {
    const typeLeads = leads?.filter(l => l.lead_type === leadType) || [];
    return {
      total: typeLeads.length,
      pending: typeLeads.filter(l => l.status === 'pending' || l.status === 'suggested').length,
      verified: typeLeads.filter(l => l.status === 'verified').length,
    };
  };

  const addressStats = getLeadStats('address');
  const employmentStats = getLeadStats('employment');
  const propertyStats = getLeadStats('property');
  const vehicleStats = getLeadStats('vehicle');
  const bankStats = getLeadStats('bank');
  const socialStats = getLeadStats('social_profile');
  const legalStats = getLeadStats('legal_history');
  const relationshipStats = getLeadStats('family');
  const businessStats = getLeadStats('business');

  const hasVerifiedEmployer = employmentStats.verified > 0;
  const hasVerifiedAddress = addressStats.verified > 0;
  const totalLeads = leads?.length || 0;
  const totalAssets = assets?.length || 0;
  
  // Count leads needing review
  const needsReviewCount = leads?.filter(l => 
    l.status === 'pending' || l.status === 'suggested'
  ).length || 0;

  return (
    <div className="space-y-3">
      {/* Compact Quick Actions Toolbar with Tooltips */}
      <TooltipProvider delayDuration={300}>
        <div className="flex items-center gap-2 flex-wrap p-2 bg-muted/30 rounded-lg border">
          {/* TIER 1 Actions */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="default" 
                size="sm"
                onClick={runFullInvestigation}
                disabled={searchLoading !== null}
              >
                {searchLoading === 'run-full-investigation' ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4 mr-1.5" />
                )}
                AI PI
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Run Full AI Investigation</p>
              <p className="text-xs text-muted-foreground">Generates aliases, searches all OSINT sources, scores candidates automatically</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                onClick={runAllSearches}
                disabled={searchLoading !== null}
              >
                {searchLoading !== null && searchLoading !== 'run-full-investigation' ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Search className="h-4 w-4 mr-1.5" />
                )}
                Manual
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Run Manual Searches</p>
              <p className="text-xs text-muted-foreground">Execute OSINT searches sequentially (legacy mode)</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => runOsintSearch("Cross-Check", "intelligence-analyzer")}
                disabled={searchLoading !== null || !leads?.length}
              >
                <Brain className="h-4 w-4 mr-1.5" />
                Analyze
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Cross-Check Analysis</p>
              <p className="text-xs text-muted-foreground">Recalculate composite confidence score</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={() => setPhotoAnalysisOpen(true)}>
                <Camera className="h-4 w-4 mr-1.5" />
                Photos
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Photo Analysis</p>
              <p className="text-xs text-muted-foreground">Analyze uploaded debtor photos</p>
            </TooltipContent>
          </Tooltip>

          <span className="text-muted-foreground text-xs px-1">|</span>

          {/* TIER 2 */}
          <span className="text-[10px] text-muted-foreground uppercase font-medium">T2:</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => setTracersDialogOpen(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 dark:text-amber-400"
              >
                Tracers
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Enter Tracers.com Results</p>
              <p className="text-xs text-muted-foreground">Address history, phones, employers, relatives</p>
            </TooltipContent>
          </Tooltip>

          <span className="text-muted-foreground text-xs px-1">|</span>

          {/* TIER 3 */}
          <span className="text-[10px] text-muted-foreground uppercase font-medium">T3:</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => setTloDialogOpen(true)}
                className="bg-red-100 hover:bg-red-200 text-red-800 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-400"
              >
                LexisNexis
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Enter LexisNexis/Accurint Data</p>
              <p className="text-xs text-muted-foreground">Premium identity, addresses, employers</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => setWorkNumberDialogOpen(true)}
                className="bg-red-100 hover:bg-red-200 text-red-800 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:text-red-400"
              >
                Work#
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p className="font-medium">Enter Work Number Data</p>
              <p className="text-xs text-muted-foreground">Employment verification & income</p>
            </TooltipContent>
          </Tooltip>

          <div className="flex-1" />
          
          {/* Status Strip with Tooltips */}
          <div className="flex items-center gap-2 text-sm">
            {/* Tier Recommendation Badge - Integrated */}
            <TierRecommendation 
              caseId={caseId} 
              onOpenTracersForm={() => setTracersDialogOpen(true)}
              variant="badge"
            />

            {/* Confidence Score */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md cursor-help ${
                  (verificationScore?.composite_score || 0) >= 80 ? 'bg-green-500/10 border border-green-500/30' :
                  (verificationScore?.composite_score || 0) >= 60 ? 'bg-amber-500/10 border border-amber-500/30' :
                  'bg-red-500/10 border border-red-500/30'
                }`}>
                  <span className={`font-bold ${
                    (verificationScore?.composite_score || 0) >= 80 ? 'text-green-600 dark:text-green-400' :
                    (verificationScore?.composite_score || 0) >= 60 ? 'text-amber-600 dark:text-amber-400' :
                    'text-red-600 dark:text-red-400'
                  }`}>
                    {verificationScore?.composite_score || 0}%
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs">
                <p className="font-medium">Composite Confidence Score</p>
                <p className="text-xs text-muted-foreground">
                  Green (80%+) = ready • Yellow (60-79%) = review • Red (&lt;60%) = needs Tier 2/3
                </p>
              </TooltipContent>
            </Tooltip>
            
            {/* Leads Count */}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-1 cursor-help">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="font-medium">{totalLeads}</span>
                  {needsReviewCount > 0 && (
                    <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] h-5 px-1.5">{needsReviewCount}</Badge>
                  )}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="font-medium">{totalLeads} Intelligence Leads</p>
                {needsReviewCount > 0 && (
                  <p className="text-xs text-amber-400">{needsReviewCount} leads need verification</p>
                )}
              </TooltipContent>
            </Tooltip>

            {/* Assets Count */}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-1 cursor-help">
                  <span className="font-medium">{totalAssets}</span>
                  <span className="text-muted-foreground text-xs">assets</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="font-medium">{totalAssets} Confirmed Assets</p>
              </TooltipContent>
            </Tooltip>

            {/* Employer Verification */}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-0.5 cursor-help">
                  <Building2 className={`h-3.5 w-3.5 ${hasVerifiedEmployer ? 'text-green-500' : 'text-muted-foreground'}`} />
                  {hasVerifiedEmployer && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="font-medium">{hasVerifiedEmployer ? '✓ Employer Verified' : 'No Verified Employer'}</p>
              </TooltipContent>
            </Tooltip>

            {/* Address Verification */}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-0.5 cursor-help">
                  <MapPin className={`h-3.5 w-3.5 ${hasVerifiedAddress ? 'text-green-500' : 'text-muted-foreground'}`} />
                  {hasVerifiedAddress && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p className="font-medium">{hasVerifiedAddress ? '✓ Address Verified' : 'No Verified Address'}</p>
              </TooltipContent>
            </Tooltip>

            {/* Enforcement Ready Badge */}
            {(hasVerifiedEmployer || hasVerifiedAddress) && (
              <Badge variant="outline" className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30 text-xs">
                ✓ Ready
              </Badge>
            )}
          </div>
          
          {/* Generate Report - Compact */}
          <GenerateReportButton 
            caseData={caseData}
            leads={leads || []}
            assets={assets || []} 
            verificationScore={verificationScore || {
              composite_score: 0,
              confidence_level: 'pending',
              tier_recommendation: 'tier_1'
            }}
          />
        </div>
      </TooltipProvider>

      {/* CORE: Candidates Overview (Always Expanded - Priority) */}
      <CandidatesOverview 
        caseId={caseId} 
        caseData={caseData}
        compositeScore={verificationScore?.composite_score}
        onOpenTracersForm={() => setTracersDialogOpen(true)}
      />

      {/* Enforcement Ready Data - Collapsible */}
      <CollapsibleSection
        title="Enforcement-Ready Data"
        icon={CheckCircle2}
        defaultOpen={hasVerifiedEmployer || hasVerifiedAddress}
        itemCount={(hasVerifiedEmployer ? 1 : 0) + (hasVerifiedAddress ? 1 : 0)}
        tooltip="Consolidated best-known data ready for enforcement actions. Uses only verified current information. This is what will be used for garnishments, levies, and liens."
        customBadge={
          (hasVerifiedEmployer || hasVerifiedAddress) ? (
            <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30 text-[10px]">
              Ready
            </Badge>
          ) : undefined
        }
      >
        <BestCurrentInfoPanel caseId={caseId} />
      </CollapsibleSection>

      {/* Intelligence Gap Analysis — Shows what data is missing and how to fill it */}
      <GapAnalysisPanel caseId={caseId} caseData={caseData} leads={leads || []} assets={assets || []} />

      {/* Tracers Search History - Collapsible */}
      <CollapsibleSection
        title="Tracers Search History"
        icon={Search}
        defaultOpen={false}
        tooltip="History of Tier 2 skip-trace searches. Compare results over time to see what changed."
      >
        <TracersSearchHistory caseId={caseId} />
      </CollapsibleSection>

      {/* Row: Field Confidence & Relationship Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <CollapsibleSection
          title="Field Confidence"
          icon={TrendingUp}
          defaultOpen={false}
          tooltip="Confidence scores for each data category (identity, employment, address, etc.). Shows which areas are well-verified vs need more investigation."
          customBadge={
            verificationScore?.composite_score ? (
              <Badge variant="secondary" className="text-[10px]">
                {verificationScore.composite_score}%
              </Badge>
            ) : undefined
          }
        >
          <FieldConfidenceCard caseId={caseId} />
        </CollapsibleSection>
        
        <CollapsibleSection
          title="Relationships"
          icon={Share2}
          defaultOpen={false}
          itemCount={relationshipStats.total}
          pendingCount={relationshipStats.pending}
          tooltip="Relationship/household graph showing connections to spouse, relatives, roommates, co-owners. Helps identify hidden assets under related parties."
        >
          <RelationshipGraphCard caseId={caseId} />
        </CollapsibleSection>
      </div>

      {/* Identity & AI Predictions - Collapsible */}
      <CollapsibleSection
        title="Identity Signals & AI Predictions"
        icon={Fingerprint}
        defaultOpen={false}
        tooltip="Identity confirmation signals (SSN, DOB, DL matches) and AI-generated predictions for enforcement viability, skip risk, and asset probability."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <IdentitySection caseData={caseData} profileData={profileData} />
          <AIPredictionsSection caseId={caseId} />
        </div>
      </CollapsibleSection>

      {/* DATA GRID: Research Categories - All Collapsible */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <CollapsibleSection
          title="Addresses"
          icon={Home}
          defaultOpen={addressStats.pending > 0}
          itemCount={addressStats.total}
          pendingCount={addressStats.pending}
          verifiedCount={addressStats.verified}
          tooltip="Current and historical addresses. Verify current address before enforcement. Includes rent/own status and landlord info when available."
        >
          <UnifiedAddressesSection 
            leads={leads || []} 
            onRefresh={refetchLeads}
            onSearch={runOsintSearch}
            onAddManual={() => openAddDialog("address")}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            searchLoading={searchLoading}
          />
        </CollapsibleSection>
        
        <CollapsibleSection
          title="Employment"
          icon={Briefcase}
          defaultOpen={employmentStats.pending > 0}
          itemCount={employmentStats.total}
          pendingCount={employmentStats.pending}
          verifiedCount={employmentStats.verified}
          tooltip="Current and past employers. CRITICAL for wage garnishment. Includes employer address, phone, and HR contact when available."
        >
          <UnifiedEmploymentSection 
            leads={leads || []}
            onSearch={runOsintSearch}
            onAddManual={() => openAddDialog("employment")}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            searchLoading={searchLoading}
          />
        </CollapsibleSection>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <CollapsibleSection
          title="Property"
          icon={Home}
          defaultOpen={propertyStats.pending > 0}
          itemCount={propertyStats.total + (assets?.filter(a => a.asset_type === 'real_property').length || 0)}
          pendingCount={propertyStats.pending}
          verifiedCount={propertyStats.verified}
          tooltip="Real property ownership including houses, land, commercial property. Used for property liens. Shows estimated equity when available."
        >
          <UnifiedPropertySection 
            assets={assets || []}
            leads={leads || []}
            onSearch={runOsintSearch}
            onAddManual={() => openAddDialog("property")}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
            onEditAsset={handleEditAsset}
            onDeleteAsset={handleDeleteAsset}
            onToggleVerified={handleToggleAssetVerified}
            onToggleExempt={handleToggleAssetExempt}
          />
        </CollapsibleSection>
        
        <CollapsibleSection
          title="Vehicles"
          icon={Car}
          defaultOpen={vehicleStats.pending > 0}
          itemCount={vehicleStats.total + (assets?.filter(a => a.asset_type === 'vehicle').length || 0)}
          pendingCount={vehicleStats.pending}
          verifiedCount={vehicleStats.verified}
          tooltip="Registered vehicles including cars, trucks, motorcycles, recreational vehicles. Used for vehicle liens and seizure. Shows VIN, plates, and estimated value."
        >
          <UnifiedVehicleSection 
            assets={assets || []}
            leads={leads || []}
            onAddManual={() => openAddDialog("vehicle")}
            onPhotoAnalysis={() => setPhotoAnalysisOpen(true)}
            onSearch={runOsintSearch}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
            onEditAsset={handleEditAsset}
            onDeleteAsset={handleDeleteAsset}
            onToggleVerified={handleToggleAssetVerified}
            onToggleExempt={handleToggleAssetExempt}
          />
        </CollapsibleSection>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <CollapsibleSection
          title="Bank Accounts"
          icon={Landmark}
          defaultOpen={bankStats.pending > 0}
          itemCount={bankStats.total + (assets?.filter(a => a.asset_type === 'bank_account').length || 0)}
          pendingCount={bankStats.pending}
          verifiedCount={bankStats.verified}
          tooltip="Known bank accounts and financial institutions. CRITICAL for bank levies. Includes bank name, branch, and account type clues."
        >
          <UnifiedBankSection 
            assets={assets || []}
            leads={leads || []}
            onAddManual={() => openAddDialog("bank")}
            onSearch={runOsintSearch}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
            onEditAsset={handleEditAsset}
            onDeleteAsset={handleDeleteAsset}
            onToggleVerified={handleToggleAssetVerified}
            onToggleExempt={handleToggleAssetExempt}
          />
        </CollapsibleSection>
        
        <CollapsibleSection
          title="Social Profiles"
          icon={Users}
          defaultOpen={socialStats.pending > 0}
          itemCount={socialStats.total}
          pendingCount={socialStats.pending}
          verifiedCount={socialStats.verified}
          tooltip="Social media accounts (Facebook, LinkedIn, Instagram). Can reveal employment, location clues, and lifestyle indicators."
        >
          <UnifiedSocialSection 
            leads={leads || []}
            onSearch={runOsintSearch}
            onAddManual={() => openAddDialog("social_profile")}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
          />
        </CollapsibleSection>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <CollapsibleSection
          title="Legal History"
          icon={Scale}
          defaultOpen={legalStats.pending > 0}
          itemCount={legalStats.total}
          pendingCount={legalStats.pending}
          verifiedCount={legalStats.verified}
          hasWarning={leads?.some(l => l.lead_type === 'legal_history' && (l.data as any)?.bankruptcy)}
          warningText="Bankruptcy"
          tooltip="Other judgments, bankruptcies, criminal records, court cases. CRITICAL: Bankruptcy stops all enforcement. Shows chapter, case number, discharge status."
        >
          <UnifiedLegalSection 
            leads={leads || []}
            onAddManual={() => openAddDialog("legal_history")}
            onSearch={runOsintSearch}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
          />
        </CollapsibleSection>
        
        <CollapsibleSection
          title="Relatives & Associates"
          icon={Users}
          defaultOpen={relationshipStats.pending > 0}
          itemCount={relationshipStats.total}
          pendingCount={relationshipStats.pending}
          verifiedCount={relationshipStats.verified}
          tooltip="Spouse, ex-spouse, relatives, roommates, business associates. Can help locate debtor and identify assets held under related parties' names."
        >
          <UnifiedRelationshipsSection 
            leads={leads || []}
            onAddManual={() => openAddDialog("family")}
            onSearch={runOsintSearch}
            searchLoading={searchLoading}
            onVerify={handleVerifyClick}
            onReject={handleRejectClick}
            onRevertToPending={handleRevertToPending}
          />
        </CollapsibleSection>
      </div>

      {/* Business Intel - Full Width Collapsible */}
      <CollapsibleSection
        title="Business Intelligence"
        icon={Building2}
        defaultOpen={businessStats.total > 0}
        itemCount={businessStats.total}
        pendingCount={businessStats.pending}
        tooltip="Business ownership, corporate registrations, officer roles, registered agent info. Used for business levies and piercing corporate veil when applicable."
      >
        <BusinessIntelSection 
          leads={leads || []}
          caseData={caseData}
          onSearch={runOsintSearch}
          onAddManual={() => openAddDialog("business")}
          searchLoading={searchLoading}
        />
      </CollapsibleSection>

      {/* Activity Log - Collapsible */}
      <CollapsibleSection
        title="Activity Log & Timeline"
        icon={FileText}
        defaultOpen={false}
        tooltip="Audit log of all research activities, searches run, and intelligence timeline. Shows who did what and when for this case."
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <IntelligenceTimeline caseId={caseId} />
          <ResearchTimelineCard caseId={caseId} />
        </div>
      </CollapsibleSection>

      {/* Dialogs */}
      <ManualTracersEntryForm
        caseId={caseId}
        open={tracersDialogOpen}
        onOpenChange={setTracersDialogOpen}
      />

      <ManualLexisNexisEntryForm
        caseId={caseId}
        open={tloDialogOpen}
        onOpenChange={setTloDialogOpen}
      />

      <ManualWorkNumberEntryForm
        caseId={caseId}
        open={workNumberDialogOpen}
        onOpenChange={setWorkNumberDialogOpen}
      />

      <AddIntelligenceDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        caseId={caseId}
        defaultLeadType={addDialogType}
        lockType={true}
        onSuccess={() => { refetchLeads(); }}
      />

      <Dialog open={photoAnalysisOpen} onOpenChange={setPhotoAnalysisOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Photo Analysis</DialogTitle>
          </DialogHeader>
          <PhotoAnalysisCard caseId={caseId} />
        </DialogContent>
      </Dialog>

      {/* Verification Dialogs */}
      <VerifyLeadDialog
        open={verifyDialogOpen}
        onOpenChange={setVerifyDialogOpen}
        lead={selectedLead}
        onSuccess={() => refetchLeads()}
      />

      <RejectLeadDialog
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        lead={selectedLead}
        onSuccess={() => refetchLeads()}
      />

      {/* Asset Edit Dialog */}
      <EditAssetDialog
        open={editAssetDialogOpen}
        onOpenChange={setEditAssetDialogOpen}
        asset={assetToEdit}
        onSuccess={handleEditAssetSuccess}
      />
    </div>
  );
}
