import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  User, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  HelpCircle, 
  Target,
  Loader2,
  RefreshCw,
  UserCheck,
  Info,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Search,
  FileText,
  Scale
} from "lucide-react";
import { toast } from "sonner";
import { CourtRecordMatcher } from "./CourtRecordMatcher";

interface CandidatesOverviewProps {
  caseId: string;
  caseData: any;
  compositeScore?: number;
  onOpenTracersForm?: () => void;
}

interface CategoryScore {
  identity_score?: number;
  relationship_score?: number;
  address_score?: number;
  employment_score?: number;
  business_score?: number;
  vehicle_score?: number;
  social_contact_score?: number;
  lifestyle_score?: number;
  legal_history_score?: number;
}

interface CategoryBreakdown {
  category: string;
  score: number;
  maxScore: number;
  factors: string[];
}

interface Candidate {
  id: string;
  candidate_name: string;
  classification: 'primary' | 'secondary' | 'low' | 'pending';
  match_score: number;
  is_confirmed_debtor: boolean;
  matching_factors: string[];
  disqualifying_factors: string[];
  anchor_comparison: Record<string, any> & {
    category_scores?: CategoryScore;
    category_breakdown?: CategoryBreakdown[];
    selection_reason?: string[];
    rejection_reason?: string[];
  };
  first_seen: string;
  last_updated: string;
}

const classificationConfig = {
  primary: { 
    label: 'PRIMARY', 
    color: 'bg-green-500', 
    textColor: 'text-green-700 dark:text-green-400',
    borderColor: 'border-green-500/50',
    icon: CheckCircle2,
    description: 'High probability match (≥80)'
  },
  secondary: { 
    label: 'SECONDARY', 
    color: 'bg-amber-500', 
    textColor: 'text-amber-700 dark:text-amber-400',
    borderColor: 'border-amber-500/50',
    icon: AlertTriangle,
    description: 'Moderate match (60-79)'
  },
  low: { 
    label: 'LOW', 
    color: 'bg-red-500', 
    textColor: 'text-red-700 dark:text-red-400',
    borderColor: 'border-red-500/50',
    icon: XCircle,
    description: 'Low probability (<60)'
  },
  pending: { 
    label: 'PENDING', 
    color: 'bg-muted', 
    textColor: 'text-muted-foreground',
    borderColor: 'border-muted',
    icon: HelpCircle,
    description: 'Not yet scored'
  }
};

const categoryLabels: Record<string, string> = {
  identity: 'Identity',
  relationship: 'Relationships',
  address: 'Address',
  employment: 'Employment',
  business: 'Business',
  vehicle: 'Vehicle',
  social_contact: 'Social/Contact',
  lifestyle: 'Lifestyle',
  legal_history: 'Legal History'
};

export function CandidatesOverview({ caseId, caseData, compositeScore, onOpenTracersForm }: CandidatesOverviewProps) {
  const [isScoring, setIsScoring] = useState(false);
  const [selectedForTier2, setSelectedForTier2] = useState<Set<string>>(new Set());
  const [expandedCandidates, setExpandedCandidates] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();

  const { data: candidates, isLoading, refetch } = useQuery({
    queryKey: ["debtor-candidates", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_candidates")
        .select("*")
        .eq("case_id", caseId)
        .order("match_score", { ascending: false });
      if (error) throw error;
      return data as Candidate[];
    },
    enabled: !!caseId,
  });

  const confirmDebtorMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      await supabase
        .from("debtor_candidates")
        .update({ is_confirmed_debtor: false })
        .eq("case_id", caseId);
      
      const { error } = await supabase
        .from("debtor_candidates")
        .update({ 
          is_confirmed_debtor: true,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", candidateId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Candidate confirmed as debtor");
      queryClient.invalidateQueries({ queryKey: ["debtor-candidates", caseId] });
    },
    onError: (error) => {
      toast.error("Failed to confirm candidate: " + (error as Error).message);
    }
  });

  const rescoreAllCandidates = async () => {
    setIsScoring(true);
    try {
      const { data, error } = await supabase.functions.invoke("score-candidate", {
        body: { case_id: caseId }
      });
      
      if (error) throw error;
      
      toast.success(`Scored ${data.scored || 0} candidates using 9-category system`);
      refetch();
    } catch (error) {
      toast.error("Failed to score candidates: " + (error as Error).message);
    } finally {
      setIsScoring(false);
    }
  };

  const toggleTier2Selection = (candidateId: string) => {
    const newSet = new Set(selectedForTier2);
    if (newSet.has(candidateId)) {
      newSet.delete(candidateId);
    } else {
      newSet.add(candidateId);
    }
    setSelectedForTier2(newSet);
  };

  const toggleExpanded = (candidateId: string) => {
    const newSet = new Set(expandedCandidates);
    if (newSet.has(candidateId)) {
      newSet.delete(candidateId);
    } else {
      newSet.add(candidateId);
    }
    setExpandedCandidates(newSet);
  };

  const openTracersForCandidate = (candidate: Candidate) => {
    const name = encodeURIComponent(candidate.candidate_name);
    const state = encodeURIComponent(candidate.anchor_comparison?.state || caseData?.debtor_state || '');
    window.open(`https://www.tracersinfo.com/?name=${name}&state=${state}`, '_blank');
  };

  const openTracersForSelected = () => {
    selectedForTier2.forEach(candidateId => {
      const candidate = candidates?.find(c => c.id === candidateId);
      if (candidate) {
        openTracersForCandidate(candidate);
      }
    });
  };

  const primaryCandidates = candidates?.filter(c => c.classification === 'primary') || [];
  const secondaryCandidates = candidates?.filter(c => c.classification === 'secondary') || [];
  const lowCandidates = candidates?.filter(c => c.classification === 'low') || [];
  const confirmedCandidate = candidates?.find(c => c.is_confirmed_debtor);

  // Fetch leads to check if investigation has run
  const { data: leads } = useQuery({
    queryKey: ["intelligence-leads-check", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("id")
        .eq("case_id", caseId)
        .limit(1);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  const investigationHasRun = (leads?.length || 0) > 0 || (candidates?.length || 0) > 0;

  // Check if Tier 2 alert should show - ONLY after investigation has run AND score is low
  const showTier2Alert = investigationHasRun && compositeScore !== undefined && compositeScore < 70 && !confirmedCandidate;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Target className="h-5 w-5 text-primary" />
            Candidate Matches
            {candidates && candidates.length > 0 && (
              <Badge variant="secondary" className="ml-2">{candidates.length}</Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            {selectedForTier2.size > 0 && (
              <Button 
                variant="default" 
                size="sm" 
                onClick={openTracersForSelected}
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Search className="h-4 w-4 mr-2" />
                Run Tier 2 on Selected ({selectedForTier2.size})
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={rescoreAllCandidates}
              disabled={isScoring}
            >
              {isScoring ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Re-score All
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Integrated Tier 2 Alert (from Tier2AlertCard) */}
        {showTier2Alert && (
          <Alert className="border-amber-500/50 bg-amber-500/10">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="ml-2">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    Tier 1 Results Insufficient (Score: {compositeScore}/100)
                  </span>
                  <span className="text-muted-foreground text-sm block">
                    Consider Tier 2 skip-trace for better candidate identification
                  </span>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`https://www.tracersinfo.com/?query=${encodeURIComponent(caseData?.debtor_name || '')}&state=${caseData?.judgment_state || ''}`, '_blank')}
                    className="text-xs"
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Tracers
                  </Button>
                  {onOpenTracersForm && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onOpenTracersForm}
                      className="text-xs"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      Manual Entry
                    </Button>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Confirmed Debtor Alert */}
        {confirmedCandidate && (
          <Alert className="border-green-500/50 bg-green-500/10">
            <UserCheck className="h-4 w-4 text-green-600" />
            <AlertDescription className="ml-2">
              <span className="font-medium text-green-700 dark:text-green-400">
                Confirmed Debtor: {confirmedCandidate.candidate_name}
              </span>
              <span className="text-muted-foreground ml-2">
                (Score: {confirmedCandidate.match_score}%)
              </span>
            </AlertDescription>
          </Alert>
        )}

        {/* No Candidates Message */}
        {(!candidates || candidates.length === 0) && (
          <div className="text-center py-6 text-muted-foreground">
            <User className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No candidates found yet</p>
            <p className="text-xs mt-1">Run searches to discover potential debtor matches</p>
          </div>
        )}

        {/* Classification Summary */}
        {candidates && candidates.length > 0 && (
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <div className={`p-2 rounded-md ${primaryCandidates.length > 0 ? 'bg-green-500/10 border border-green-500/30' : 'bg-muted/50'}`}>
              <div className="font-semibold text-green-600 dark:text-green-400">{primaryCandidates.length}</div>
              <div className="text-xs text-muted-foreground">Primary</div>
            </div>
            <div className={`p-2 rounded-md ${secondaryCandidates.length > 0 ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-muted/50'}`}>
              <div className="font-semibold text-amber-600 dark:text-amber-400">{secondaryCandidates.length}</div>
              <div className="text-xs text-muted-foreground">Secondary</div>
            </div>
            <div className={`p-2 rounded-md ${lowCandidates.length > 0 ? 'bg-red-500/10 border border-red-500/30' : 'bg-muted/50'}`}>
              <div className="font-semibold text-red-600 dark:text-red-400">{lowCandidates.length}</div>
              <div className="text-xs text-muted-foreground">Low</div>
            </div>
          </div>
        )}

        {/* Candidate List */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {candidates?.map((candidate) => {
            const config = classificationConfig[candidate.classification];
            const Icon = config.icon;
            const isExpanded = expandedCandidates.has(candidate.id);
            const categoryScores = candidate.anchor_comparison?.category_scores;
            const categoryBreakdown = candidate.anchor_comparison?.category_breakdown;
            
            return (
              <div
                key={candidate.id}
                className={`p-3 rounded-lg border ${candidate.is_confirmed_debtor ? 'border-green-500 bg-green-500/5' : config.borderColor} transition-colors`}
              >
                <div className="flex items-start gap-3">
                  {/* Tier 2 Selection Checkbox */}
                  {!candidate.is_confirmed_debtor && (
                    <Checkbox
                      checked={selectedForTier2.has(candidate.id)}
                      onCheckedChange={() => toggleTier2Selection(candidate.id)}
                      className="mt-1"
                    />
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 ${config.textColor}`} />
                      <span className="font-medium truncate">{candidate.candidate_name}</span>
                      {candidate.is_confirmed_debtor && (
                        <Badge variant="default" className="bg-green-600 text-xs">Confirmed</Badge>
                      )}
                    </div>
                    
                    {/* Score Bar */}
                    <div className="mt-2 flex items-center gap-2">
                      <Progress value={candidate.match_score} className="h-2 flex-1" />
                      <span className={`text-sm font-semibold min-w-[3rem] text-right ${config.textColor}`}>
                        {candidate.match_score}%
                      </span>
                    </div>
                    
                    {/* Classification Badge + Location */}
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <Badge variant="outline" className={`text-xs ${config.textColor}`}>
                        {config.label}
                      </Badge>
                      {candidate.anchor_comparison?.city && (
                        <Badge variant="secondary" className="text-xs">
                          {candidate.anchor_comparison.city}, {candidate.anchor_comparison.state}
                        </Badge>
                      )}
                      {candidate.anchor_comparison?.ssn_match && (
                        <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-700">SSN Match</Badge>
                      )}
                    </div>
                    
                    {/* Why Selected / Why Not Selected */}
                    {candidate.anchor_comparison?.selection_reason && candidate.anchor_comparison.selection_reason.length > 0 && (
                      <div className="mt-2 p-2 bg-green-500/10 rounded text-xs">
                        <p className="font-medium text-green-700 dark:text-green-400 mb-1">Why selected:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                          {candidate.anchor_comparison.selection_reason.slice(0, 3).map((reason: string, idx: number) => (
                            <li key={idx}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {candidate.anchor_comparison?.rejection_reason && candidate.anchor_comparison.rejection_reason.length > 0 && (
                      <div className="mt-2 p-2 bg-red-500/10 rounded text-xs">
                        <p className="font-medium text-red-700 dark:text-red-400 mb-1">Concerns:</p>
                        <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                          {candidate.anchor_comparison.rejection_reason.slice(0, 2).map((reason: string, idx: number) => (
                            <li key={idx}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 9-Category Breakdown (Expandable) */}
                    {categoryScores && (
                      <Collapsible open={isExpanded} onOpenChange={() => toggleExpanded(candidate.id)}>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm" className="mt-2 p-1 h-auto text-xs text-muted-foreground">
                            {isExpanded ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
                            {isExpanded ? 'Hide' : 'Show'} 9-Category Breakdown
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2">
                          <div className="grid grid-cols-3 gap-1 text-xs">
                            {Object.entries(categoryScores).map(([key, value]) => {
                              const categoryKey = key.replace('_score', '');
                              const score = value as number;
                              const bgColor = score >= 70 ? 'bg-green-500/20' : score >= 40 ? 'bg-amber-500/20' : 'bg-red-500/20';
                              const textColor = score >= 70 ? 'text-green-700' : score >= 40 ? 'text-amber-700' : 'text-red-700';
                              
                              return (
                                <div key={key} className={`p-1.5 rounded ${bgColor}`}>
                                  <div className={`font-medium ${textColor}`}>{score}</div>
                                  <div className="text-muted-foreground truncate">{categoryLabels[categoryKey] || categoryKey}</div>
                                </div>
                              );
                            })}
                          </div>
                          
                          {/* Detailed factors */}
                          {categoryBreakdown && (
                            <div className="mt-2 space-y-1 text-xs">
                              {categoryBreakdown.filter(cb => cb.factors.length > 0 && !cb.factors[0].startsWith('○')).map((cb, idx) => (
                                <div key={idx} className="flex items-start gap-2">
                                  <span className="font-medium text-muted-foreground w-20 shrink-0">
                                    {categoryLabels[cb.category] || cb.category}:
                                  </span>
                                  <span className="text-muted-foreground">
                                    {cb.factors.slice(0, 2).join(', ')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                    
                    {/* Action Buttons */}
                    <div className="mt-3 flex items-center gap-2">
                      {!candidate.is_confirmed_debtor && (candidate.classification === 'primary' || candidate.classification === 'secondary') && (
                        <Button 
                          size="sm" 
                          variant="default"
                          onClick={() => confirmDebtorMutation.mutate(candidate.id)}
                          disabled={confirmDebtorMutation.isPending}
                          className="text-xs h-7"
                        >
                          {confirmDebtorMutation.isPending ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <UserCheck className="h-3 w-3 mr-1" />
                          )}
                          Confirm as Debtor
                        </Button>
                      )}
                      {!candidate.is_confirmed_debtor && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => openTracersForCandidate(candidate)}
                          className="text-xs h-7"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          Tier 2
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
