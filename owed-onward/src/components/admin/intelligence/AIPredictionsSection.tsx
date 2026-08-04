import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, RefreshCw, ChevronDown, ChevronUp, Circle } from "lucide-react";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface AIPredictionsSectionProps {
  caseId: string;
}

// Default structure for all expected predictions - Enhancement #2: 5 separate enforcement viability scores
const DEFAULT_PREDICTIONS = {
  enforcement_viability: {
    wage_garnishment: { name: "Wage Garnishment Viability", score: null, reasoning: null, data_recency: null },
    bank_levy: { name: "Bank Levy Viability", score: null, reasoning: null, data_recency: null },
    property_lien: { name: "Property Lien Viability", score: null, reasoning: null, data_recency: null },
    personal_property_levy: { name: "Personal Property / Keeper / Till-Tap", score: null, reasoning: null, data_recency: null },
    business_levy: { name: "Business Levy / Seizure Viability", score: null, reasoning: null, data_recency: null },
  },
  probability_scores: {
    property_ownership: { name: "Property Ownership Probability", score: null, reasoning: null },
    residential_stability: { name: "Residential Stability Score", score: null, reasoning: null },
    employment_stability: { name: "Employment Stability Score", score: null, reasoning: null },
    asset_probability: { name: "Asset Probability Score", score: null, reasoning: null },
  },
  risk_flags: {
    bankruptcy_risk: { name: "Bankruptcy Red Flags", flag: null, reasoning: null },
    skip_risk: { name: "Skip Risk", flag: null, reasoning: null },
    collection_difficulty: { name: "Collection Difficulty", flag: null, reasoning: null },
  },
  ai_inferences: {
    likely_employers: { name: "Likely Additional Employers", items: null },
    likely_vehicles: { name: "Likely Vehicle Ownership", items: null },
    likely_banks: { name: "Likely Bank Affiliations", items: null },
    relative_networks: { name: "Relative/Associate Networks", items: null },
  },
};

export function AIPredictionsSection({ caseId }: AIPredictionsSectionProps) {
  const queryClient = useQueryClient();
  const [expandedPredictions, setExpandedPredictions] = useState<Record<string, boolean>>({});

  const { data: predictions, isLoading } = useQuery({
    queryKey: ["ai-predictions", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_verification_scores")
        .select("scoring_breakdown")
        .eq("case_id", caseId)
        .maybeSingle();
      
      if (error) throw error;
      const breakdown = data?.scoring_breakdown as any;
      return breakdown?.ai_predictions || null;
    },
  });

  const generatePredictionsMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("generate-debtor-predictions", {
        body: { case_id: caseId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-predictions", caseId] });
      queryClient.invalidateQueries({ queryKey: ["verification-score", caseId] });
      toast.success("AI predictions generated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to generate predictions: ${error.message}`);
    },
  });

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground/50";
    if (score >= 70) return "text-green-600 dark:text-green-400";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBg = (score: number | null) => {
    if (score === null) return "bg-muted";
    if (score >= 70) return "bg-green-500";
    if (score >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  const toggleExpanded = (key: string) => {
    setExpandedPredictions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Merge actual predictions with defaults to always show all fields
  const mergedPredictions = {
    enforcement_viability: { ...DEFAULT_PREDICTIONS.enforcement_viability, ...predictions?.enforcement_viability },
    probability_scores: { ...DEFAULT_PREDICTIONS.probability_scores, ...predictions?.probability_scores },
    risk_flags: { ...DEFAULT_PREDICTIONS.risk_flags, ...predictions?.risk_flags },
    ai_inferences: { ...DEFAULT_PREDICTIONS.ai_inferences, ...predictions?.ai_inferences },
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary animate-pulse" />
            AI Predictions & Viability Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading predictions...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            AI Predictions & Viability Scores
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() => generatePredictionsMutation.mutate()}
            disabled={generatePredictionsMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${generatePredictionsMutation.isPending ? 'animate-spin' : ''}`} />
            {generatePredictionsMutation.isPending ? "Generating..." : predictions ? "Recalculate" : "Generate"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Enforcement Viability Scores */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Enforcement Viability</h4>
          {Object.entries(mergedPredictions.enforcement_viability).map(([key, data]: [string, any]) => (
            <Collapsible key={key} open={expandedPredictions[key]}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {data.score === null ? (
                      <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                    ) : null}
                    <span className={`text-sm font-medium ${data.score === null ? 'text-muted-foreground/70' : ''}`}>
                      {data.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${getScoreColor(data.score)}`}>
                      {data.score !== null ? `${data.score}%` : "Pending"}
                    </span>
                    {data.reasoning && (
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => toggleExpanded(key)}
                        >
                          {expandedPredictions[key] ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    )}
                  </div>
                </div>
                <Progress value={data.score ?? 0} className={getScoreBg(data.score)} />
                {data.reasoning && (
                  <CollapsibleContent>
                    <p className="text-xs text-muted-foreground mt-2 p-2 bg-muted/50 rounded">
                      {data.reasoning}
                    </p>
                  </CollapsibleContent>
                )}
              </div>
            </Collapsible>
          ))}
        </div>

        {/* Probability Scores */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Probability Scores</h4>
          {Object.entries(mergedPredictions.probability_scores).map(([key, data]: [string, any]) => (
            <Collapsible key={key} open={expandedPredictions[key]}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {data.score === null ? (
                      <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                    ) : null}
                    <span className={`text-sm font-medium ${data.score === null ? 'text-muted-foreground/70' : ''}`}>
                      {data.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${getScoreColor(data.score)}`}>
                      {data.score !== null ? `${data.score}%` : "Pending"}
                    </span>
                    {data.reasoning && (
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => toggleExpanded(key)}
                        >
                          {expandedPredictions[key] ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    )}
                  </div>
                </div>
                <Progress value={data.score ?? 0} className={getScoreBg(data.score)} />
                {data.reasoning && (
                  <CollapsibleContent>
                    <p className="text-xs text-muted-foreground mt-2 p-2 bg-muted/50 rounded">
                      {data.reasoning}
                    </p>
                  </CollapsibleContent>
                )}
              </div>
            </Collapsible>
          ))}
        </div>

        {/* Risk Flags */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Risk Flags</h4>
          {Object.entries(mergedPredictions.risk_flags).map(([key, data]: [string, any]) => (
            <div key={key} className="flex items-start justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  {data.flag === null ? (
                    <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                  ) : null}
                  <p className={`text-sm font-medium ${data.flag === null ? 'text-muted-foreground/70' : ''}`}>
                    {data.name}
                  </p>
                </div>
                {data.reasoning && (
                  <p className="text-xs text-muted-foreground mt-1">{data.reasoning}</p>
                )}
              </div>
              <Badge variant={data.flag === null ? "outline" : data.flag ? "destructive" : "secondary"}>
                {data.flag === null ? "Pending" : data.flag ? "Yes" : "No"}
              </Badge>
            </div>
          ))}
        </div>

        {/* AI Inferences */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">AI Inferences</h4>
          {Object.entries(mergedPredictions.ai_inferences).map(([key, data]: [string, any]) => (
            <div key={key} className="p-3 bg-muted/50 rounded-lg space-y-1">
              <div className="flex items-center gap-2">
                {data.items === null ? (
                  <Circle className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                ) : null}
                <p className={`text-sm font-medium ${data.items === null ? 'text-muted-foreground/70' : ''}`}>
                  {data.name}
                </p>
              </div>
              {data.items !== null ? (
                Array.isArray(data.items) ? (
                  <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5">
                    {data.items.map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">{data.items}</p>
                )
              ) : (
                <p className="text-xs text-muted-foreground/50 italic">Pending analysis</p>
              )}
            </div>
          ))}
        </div>

        {predictions?.generated_at && (
          <p className="text-xs text-muted-foreground text-center mt-4">
            Last generated: {new Date(predictions.generated_at).toLocaleString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
