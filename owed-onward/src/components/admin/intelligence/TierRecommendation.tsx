import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface TierRecommendationProps {
  caseId: string;
  onOpenTracersForm?: () => void;
  variant?: 'badge' | 'full';
}

export function TierRecommendation({ caseId, onOpenTracersForm, variant = 'badge' }: TierRecommendationProps) {
  // Fetch verification score for tier recommendation
  const { data: verificationScore } = useQuery({
    queryKey: ["verification-score-tier", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score, tier_recommendation, confidence_level, scoring_breakdown")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch candidates to check if investigation has run
  const { data: candidates } = useQuery({
    queryKey: ["debtor-candidates-tier", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_candidates")
        .select("id, classification, is_confirmed_debtor")
        .eq("case_id", caseId);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch leads to check if investigation has run
  const { data: leads } = useQuery({
    queryKey: ["intel-leads-tier", caseId],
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

  // Only show if investigation has run
  const investigationHasRun = (leads && leads.length > 0) || (candidates && candidates.length > 0);
  if (!investigationHasRun) return null;

  const compositeScore = verificationScore?.composite_score || 0;
  const hasConfirmedDebtor = candidates?.some(c => c.is_confirmed_debtor) || false;
  const dbTierRec = verificationScore?.tier_recommendation;
  
  // Determine tier recommendation
  let tier: 'none' | 'tier_2' | 'tier_3' = 'none';
  let reason = '';

  // Use database recommendation if available
  if (dbTierRec === 'tier_3') {
    tier = 'tier_3';
    reason = `Score ${compositeScore}% - premium verification needed`;
  } else if (dbTierRec === 'tier_2') {
    tier = 'tier_2';
    reason = `Score ${compositeScore}% - skip-trace recommended`;
  } else if (hasConfirmedDebtor && compositeScore >= 80) {
    // No recommendation needed
    return null;
  } else if (compositeScore < 60) {
    tier = 'tier_2';
    reason = `Score ${compositeScore}% - identity uncertain`;
  } else if (compositeScore < 80 && !hasConfirmedDebtor) {
    tier = 'tier_2';
    reason = `Score ${compositeScore}% - needs verification`;
  }

  if (tier === 'none') return null;

  const isTier3 = tier === 'tier_3';

  // Badge variant (for toolbar)
  if (variant === 'badge') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline"
            className={`cursor-pointer ${
              isTier3 
                ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30' 
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
            }`}
            onClick={onOpenTracersForm}
          >
            <AlertTriangle className="h-3 w-3 mr-1" />
            {isTier3 ? 'Tier 3' : 'Tier 2'}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <p className="font-medium">{isTier3 ? 'Tier 3 Recommended' : 'Tier 2 Recommended'}</p>
          <p className="text-xs text-muted-foreground">{reason}</p>
          <p className="text-xs text-muted-foreground mt-1">Click to enter skip-trace data</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  // Full variant (standalone) - kept for backwards compatibility
  return (
    <div 
      className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer hover:bg-muted/50 ${
        isTier3 
          ? 'bg-red-500/5 border-red-500/30' 
          : 'bg-amber-500/5 border-amber-500/30'
      }`}
      onClick={onOpenTracersForm}
    >
      <AlertTriangle className={`h-4 w-4 ${
        isTier3 ? 'text-red-500' : 'text-amber-500'
      }`} />
      <span className="text-sm">
        <span className="font-medium">{isTier3 ? 'Tier 3' : 'Tier 2'} Recommended:</span>{' '}
        <span className="text-muted-foreground">{reason}</span>
      </span>
    </div>
  );
}
