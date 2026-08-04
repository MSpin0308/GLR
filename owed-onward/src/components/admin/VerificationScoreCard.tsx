import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Shield, TrendingUp, AlertTriangle, CheckCircle2, RefreshCw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface VerificationScoreCardProps {
  caseId: string;
  isBusiness: boolean;
}

export function VerificationScoreCard({ caseId, isBusiness }: VerificationScoreCardProps) {
  const [calculating, setCalculating] = useState(false);

  // Fetch verification score
  const { data: scoreData, isLoading, refetch } = useQuery({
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
  });

  const handleCalculateScore = async () => {
    setCalculating(true);
    try {
      toast.info("Calculating verification score...", { duration: 2000 });
      
      const { data, error } = await supabase.functions.invoke('calculate-verification-score', {
        body: { case_id: caseId }
      });
      
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      toast.success(`Score calculated: ${data.composite_score}/100 (${data.confidence_level})`, {
        duration: 4000,
      });
      
      refetch();
    } catch (error: any) {
      console.error('Score calculation error:', error);
      toast.error(error.message || "Failed to calculate score");
    } finally {
      setCalculating(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-600 dark:text-green-400";
    if (score >= 70) return "text-blue-600 dark:text-blue-400";
    if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 85) return "bg-green-500";
    if (score >= 70) return "bg-blue-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getConfidenceBadgeVariant = (level: string) => {
    switch (level) {
      case 'verified': return 'default';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getTierBadgeColor = (tier: string) => {
    switch (tier) {
      case 'tier_1': return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'tier_2': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'tier_3': return 'bg-red-500/10 text-red-700 dark:text-red-400';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Verification Score
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!scoreData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Verification Score
          </CardTitle>
          <CardDescription>
            Calculate a verification score based on intelligence gathered
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleCalculateScore} disabled={calculating} className="w-full">
            {calculating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <TrendingUp className="mr-2 h-4 w-4" />
            )}
            Calculate Score
          </Button>
        </CardContent>
      </Card>
    );
  }

  const compositeScore = scoreData.composite_score || 0;
  const confidenceLevel = scoreData.confidence_level || 'pending';
  const tierRecommendation = scoreData.tier_recommendation || 'tier_1';

  return (
    <Card className="border-l-4" style={{ borderLeftColor: compositeScore >= 70 ? '#10b981' : compositeScore >= 50 ? '#f59e0b' : '#ef4444' }}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Verification Score
            <Badge variant={getConfidenceBadgeVariant(confidenceLevel)} className="ml-2">
              {confidenceLevel.toUpperCase()}
            </Badge>
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleCalculateScore}
            disabled={calculating}
          >
            {calculating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
        <CardDescription>
          Last calculated: {new Date(scoreData.last_calculated_at).toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Composite Score */}
        <div className="text-center py-4">
          <div className={`text-6xl font-bold ${getScoreColor(compositeScore)}`}>
            {compositeScore}
            <span className="text-2xl text-muted-foreground">/100</span>
          </div>
          <Progress value={compositeScore} className="mt-4 h-3" />
        </div>

        {/* Tier Recommendation */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <span className="text-sm font-medium">Tier Recommendation:</span>
          <Badge className={getTierBadgeColor(tierRecommendation)}>
            {tierRecommendation.replace('_', ' ').toUpperCase()}
          </Badge>
        </div>

        {/* Component Scores */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Component Scores:</h4>
          
          {!isBusiness && (
            <>
              <ScoreRow label="Address Verification" score={scoreData.address_score || 0} />
              <ScoreRow label="Employment Verification" score={scoreData.employment_score || 0} />
              <ScoreRow label="Asset Identification" score={scoreData.asset_score || 0} />
              <ScoreRow label="Identity Confirmation" score={scoreData.identity_score || 0} />
            </>
          )}

          {isBusiness && (
            <>
              <ScoreRow label="Corporate Structure" score={scoreData.corporate_score || 0} />
              <ScoreRow label="Address Verification" score={scoreData.address_score || 0} />
              <ScoreRow label="UCC Filings" score={scoreData.ucc_score || 0} />
              <ScoreRow label="Business Assets" score={scoreData.business_asset_score || 0} />
              <ScoreRow label="General Assets" score={scoreData.asset_score || 0} />
              <ScoreRow label="Identity Confirmation" score={scoreData.identity_score || 0} />
            </>
          )}
        </div>

        {/* Enforcement Readiness */}
        {compositeScore >= 70 ? (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-700 dark:text-green-400">Ready for Enforcement</p>
              <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                Sufficient verification to proceed with enforcement actions
              </p>
            </div>
          </div>
        ) : compositeScore >= 50 ? (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400">Partial Verification</p>
              <p className="text-xs text-yellow-600/80 dark:text-yellow-400/80 mt-1">
                Consider Tier 2 skip-trace services for better intelligence
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-700 dark:text-red-400">Low Verification</p>
              <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-1">
                Recommend Tier 3 premium services (Accurint/LexisNexis) for comprehensive intelligence
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ScoreRow({ label, score }: { label: string; score: number }) {
  const getScoreBgColor = (score: number) => {
    if (score >= 85) return "bg-green-500";
    if (score >= 70) return "bg-blue-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <Progress value={score} className="w-24 h-2" />
        <span className="text-sm font-medium w-8 text-right">{score}</span>
      </div>
    </div>
  );
}
