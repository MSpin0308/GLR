import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";

interface QuickVerificationSummaryProps {
  caseId: string;
}

export function QuickVerificationSummary({ caseId }: QuickVerificationSummaryProps) {
  // Fetch verification score
  const { data: scoreData } = useQuery({
    queryKey: ["verification-score", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score, confidence_level, tier_recommendation, last_calculated_at")
        .eq("case_id", caseId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (!scoreData) return null;

  const compositeScore = scoreData.composite_score || 0;
  const confidenceLevel = scoreData.confidence_level || 'pending';

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-600 dark:text-green-400";
    if (score >= 70) return "text-blue-600 dark:text-blue-400";
    if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 85) return "bg-green-500/10 border-green-500/20";
    if (score >= 70) return "bg-blue-500/10 border-blue-500/20";
    if (score >= 50) return "bg-yellow-500/10 border-yellow-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  const getIcon = (score: number) => {
    if (score >= 70) return <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />;
    if (score >= 50) return <TrendingUp className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />;
    return <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />;
  };

  return (
    <Card className={`border ${getScoreBgColor(compositeScore)}`}>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getIcon(compositeScore)}
            <div>
              <p className="text-sm font-medium">Verification Score</p>
              <p className="text-xs text-muted-foreground">
                {confidenceLevel === 'verified' && 'Fully Verified'}
                {confidenceLevel === 'high' && 'High Confidence'}
                {confidenceLevel === 'medium' && 'Medium Confidence'}
                {confidenceLevel === 'low' && 'Low Confidence'}
                {confidenceLevel === 'pending' && 'Pending Verification'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${getScoreColor(compositeScore)}`}>
              {compositeScore}
            </div>
            <p className="text-xs text-muted-foreground">out of 100</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
