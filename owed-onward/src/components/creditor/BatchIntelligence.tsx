import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingUp, MapPin, Briefcase, DollarSign } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";

interface BatchIntelligenceProps {
  cases: any[];
  batchScore: {
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    riskLevel: "low" | "medium" | "high";
    totalValue: number;
    caseScores: { caseId: string; score: number }[];
  };
}

export function BatchIntelligence({ cases, batchScore }: BatchIntelligenceProps) {
  // Geographic grouping
  const byState = cases.reduce((acc, c) => {
    const state = c.judgment_state || "Unknown";
    acc[state] = (acc[state] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topStates = Object.entries(byState)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 3);

  // Amount analysis
  const totalAmount = cases.reduce((sum, c) => {
    const amount = Number(c.original_judgment_amount || 0);
    return sum + amount;
  }, 0);
  const avgAmount = cases.length > 0 ? totalAmount / cases.length : 0;
  const largeJudgments = cases.filter(c => Number(c.original_judgment_amount || 0) > 10000).length;

  // Risk factors
  const riskFactors = [];
  const previouslyAssigned = cases.filter(c => c.previously_assigned).length;
  const bankruptcy = cases.filter(c => c.has_bankruptcy_filing).length;
  const oldJudgments = cases.filter(c => {
    const years = (Date.now() - new Date(c.judgment_date).getTime()) / (1000 * 60 * 60 * 24 * 365);
    return years > 5;
  }).length;

  if (previouslyAssigned > 0) {
    riskFactors.push(`${previouslyAssigned} previously assigned`);
  }
  if (bankruptcy > 0) {
    riskFactors.push(`${bankruptcy} with bankruptcy filing`);
  }
  if (oldJudgments > 0) {
    riskFactors.push(`${oldJudgments} older than 5 years`);
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case "low":
        return "bg-green-500";
      case "medium":
        return "bg-yellow-500";
      case "high":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getRiskBadgeVariant = (level: string): "default" | "secondary" | "destructive" => {
    switch (level) {
      case "low":
        return "default";
      case "medium":
        return "secondary";
      case "high":
        return "destructive";
      default:
        return "secondary";
    }
  };

  return (
    <div className="space-y-4">
      {/* Overall Score Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Batch Intelligence Score
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Average Score</span>
                <span className="text-2xl font-bold">{batchScore.averageScore}</span>
              </div>
              <Progress value={batchScore.averageScore} className="h-2" />
            </div>
            <Badge variant={getRiskBadgeVariant(batchScore.riskLevel)} className="text-sm">
              {batchScore.riskLevel.toUpperCase()} RISK
            </Badge>
          </div>
          
          <div className="grid grid-cols-3 gap-4 pt-4 border-t">
            <div>
              <p className="text-sm text-muted-foreground">Highest</p>
              <p className="text-xl font-bold">{batchScore.highestScore}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Lowest</p>
              <p className="text-xl font-bold">{batchScore.lowestScore}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Value</p>
              <p className="text-xl font-bold">
                ${batchScore.totalValue.toLocaleString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Smart Grouping Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Geographic Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {topStates.map(([state, count]) => (
              <div key={state} className="flex items-center justify-between">
                <span className="font-medium">{String(state)}</span>
                <Badge variant="secondary">{String(count)} cases</Badge>
              </div>
            ))}
          </div>
          {Object.keys(byState).length > 3 && (
            <p className="text-sm text-muted-foreground mt-3">
              +{Object.keys(byState).length - 3} more states
            </p>
          )}
        </CardContent>
      </Card>

      {/* Portfolio Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Value Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Average Judgment</span>
            <span className="font-medium">${avgAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Judgments &gt; $10K</span>
            <span className="font-medium">
              {largeJudgments} ({cases.length > 0 ? Math.round((largeJudgments / cases.length) * 100) : 0}%)
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Risk Factors */}
      {riskFactors.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-medium mb-2">Risk Factors Detected:</p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              {riskFactors.map((factor, i) => (
                <li key={i}>{factor}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Recommendations */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Briefcase className="h-5 w-5" />
            Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {batchScore.averageScore >= 70 && (
              <li className="flex items-start gap-2">
                <span className="text-green-500 mt-0.5">✓</span>
                <span>Strong batch - expected high recovery rate</span>
              </li>
            )}
            {topStates.length === 1 && (
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">→</span>
                <span>Single-state batch enables coordinated enforcement actions</span>
              </li>
            )}
            {largeJudgments > cases.length * 0.5 && (
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">→</span>
                <span>High-value portfolio - priority asset discovery recommended</span>
              </li>
            )}
            {riskFactors.length > 0 && (
              <li className="flex items-start gap-2">
                <span className="text-yellow-500 mt-0.5">⚠</span>
                <span>Review flagged cases before submission</span>
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
