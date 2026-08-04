import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Target,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { addDays, format } from "date-fns";

interface ForecastData {
  period: string;
  expectedCollections: number;
  confidence: "high" | "medium" | "low";
}

export function FinancialInsights() {
  const [loading, setLoading] = useState(true);
  const [forecast, setForecast] = useState<ForecastData[]>([]);
  const [roi, setRoi] = useState({
    totalCollected: 0,
    netToClient: 0,
    estimatedSelfEnforcementCost: 0,
    savingsVsSelf: 0,
    roiPercentage: 0
  });
  const [commissionTier, setCommissionTier] = useState<{
    currentRate: number;
    tierName: string;
    acceptedCases: number;
    nextTier: {
      name: string;
      casesNeeded: number;
      rate: number;
    } | null;
  }>({
    currentRate: 0,
    tierName: "",
    acceptedCases: 0,
    nextTier: null
  });

  useEffect(() => {
    fetchFinancialData();
  }, []);

  const fetchFinancialData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    try {
      // Get user's cases
      const { data: cases, error: casesError } = await supabase
        .from("cases")
        .select("id, organization_id")
        .eq("creditor_id", user.id);

      if (casesError) {
        console.error("Error fetching cases:", casesError);
        setLoading(false);
        return;
      }

      if (!cases || cases.length === 0) {
        setLoading(false);
        return;
      }

      const caseIds = cases.map(c => c.id);
      const orgId = cases[0].organization_id;

      // Fetch active enforcement actions for forecast
      const { data: enforcementActions } = await supabase
        .from("enforcement_actions")
        .select("*")
        .in("case_id", caseIds)
        .in("status", ["pending", "filed", "served"]);

      // Fetch payment plans for forecast
      const { data: paymentPlans } = await supabase
        .from("payment_plans")
        .select("*")
        .in("case_id", caseIds)
        .eq("is_active", true);

      // Calculate forecast based on active enforcements and payment plans
      const forecastData = calculateForecast(enforcementActions || [], paymentPlans || []);
      setForecast(forecastData);

      // Fetch actual financial data
      const { data: financials } = await supabase
        .from("v_case_financials")
        .select("*")
        .in("case_id", caseIds);

      const totalCollected = financials?.reduce((sum, f) => sum + (Number(f.total_collected) || 0), 0) || 0;
      const netToClient = financials?.reduce((sum, f) => sum + (Number(f.net_to_client) || 0), 0) || 0;
      
      // Estimate self-enforcement costs (industry average: 35-40% of judgment value)
      const totalJudgmentValue = financials?.reduce((sum, f) => sum + (Number(f.balance_total) || 0), 0) || 0;
      const estimatedSelfCost = totalJudgmentValue * 0.375; // 37.5% average
      const savingsVsSelf = estimatedSelfCost - (totalCollected - netToClient);
      const roiPercentage = estimatedSelfCost > 0 ? (savingsVsSelf / estimatedSelfCost) * 100 : 0;

      setRoi({
        totalCollected,
        netToClient,
        estimatedSelfEnforcementCost: estimatedSelfCost,
        savingsVsSelf,
        roiPercentage
      });

      // Fetch commission tier info
      const { data: commissionData, error: commissionError } = await supabase.functions.invoke('calculate-commission', {
        body: { organization_id: orgId }
      });

      if (!commissionError && commissionData) {
        setCommissionTier({
          currentRate: commissionData.commission_rate || 0,
          tierName: commissionData.tier_name || "",
          acceptedCases: commissionData.accepted_cases || 0,
          nextTier: commissionData.next_tier || null
        });
      }
    } catch (error) {
      console.error("Error fetching financial data:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateForecast = (enforcements: any[], paymentPlans: any[]): ForecastData[] => {
    const periods = [
      { days: 30, label: "30 Days" },
      { days: 60, label: "60 Days" },
      { days: 90, label: "90 Days" }
    ];

    return periods.map(period => {
      let expectedAmount = 0;
      let confidenceFactors = 0;
      let confidenceSum = 0;

      // Factor in payment plans
      paymentPlans.forEach(plan => {
        const installments = Math.floor(period.days / (plan.frequency === 'weekly' ? 7 : plan.frequency === 'biweekly' ? 14 : 30));
        const expectedFromPlan = installments * Number(plan.installment_amount);
        expectedAmount += expectedFromPlan;
        confidenceFactors++;
        confidenceSum += 0.85; // Payment plans have high confidence
      });

      // Factor in active enforcements (conservative estimate)
      enforcements.forEach(action => {
        if (action.status === "served") {
          // Served enforcements have higher likelihood
          const estimatedRecovery = Number(action.levy_amount || 0) * 0.6;
          expectedAmount += estimatedRecovery;
          confidenceFactors++;
          confidenceSum += 0.7;
        } else if (action.status === "filed") {
          const estimatedRecovery = Number(action.levy_amount || 0) * 0.4;
          expectedAmount += estimatedRecovery;
          confidenceFactors++;
          confidenceSum += 0.5;
        }
      });

      const avgConfidence = confidenceFactors > 0 ? confidenceSum / confidenceFactors : 0;
      const confidence = avgConfidence > 0.7 ? "high" : avgConfidence > 0.5 ? "medium" : "low";

      return {
        period: period.label,
        expectedCollections: Math.round(expectedAmount),
        confidence
      };
    });
  };

  if (loading) {
    return <div>Loading financial insights...</div>;
  }

  const tierProgress = commissionTier.nextTier && commissionTier.nextTier.casesNeeded > 0
    ? (commissionTier.acceptedCases / (commissionTier.acceptedCases + commissionTier.nextTier.casesNeeded)) * 100 
    : 100;

  return (
    <div className="space-y-4">
      {/* Cashflow Forecast */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Expected Collections Forecast
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {forecast.map((period) => (
              <div key={period.period} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex-1">
                  <p className="font-medium">{period.period}</p>
                  <p className="text-2xl font-bold text-primary">
                    ${period.expectedCollections.toLocaleString()}
                  </p>
                </div>
                <Badge 
                  variant={period.confidence === "high" ? "default" : period.confidence === "medium" ? "secondary" : "outline"}
                >
                  {period.confidence} confidence
                </Badge>
              </div>
            ))}
            <p className="text-xs text-muted-foreground mt-2">
              Based on active enforcement actions and payment plans
            </p>
          </div>
        </CardContent>
      </Card>

      {/* ROI Calculator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Value vs Self-Enforcement
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Total Collected</span>
              <span className="font-medium">${roi.totalCollected.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Your Net Earnings</span>
              <span className="font-medium text-green-600">${roi.netToClient.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Est. Self-Enforcement Cost</span>
              <span className="font-medium text-muted-foreground">${roi.estimatedSelfEnforcementCost.toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium">Your Savings</span>
              <div className="flex items-center gap-2">
                {roi.savingsVsSelf > 0 ? (
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-red-500" />
                )}
                <span className={`text-xl font-bold ${roi.savingsVsSelf > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${Math.abs(roi.savingsVsSelf).toLocaleString()}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {roi.roiPercentage > 0 
                ? `You're saving ${roi.roiPercentage.toFixed(0)}% compared to self-enforcement`
                : 'Based on industry average self-enforcement costs'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Commission Tier Progress */}
      {commissionTier.nextTier && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Commission Tier Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Tier</p>
                <p className="text-xl font-bold">{commissionTier.tierName}</p>
                <p className="text-sm text-muted-foreground">
                  {commissionTier.currentRate}% commission rate
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Next Tier</p>
                <p className="text-xl font-bold">{commissionTier.nextTier.name}</p>
                <p className="text-sm text-green-600">
                  {commissionTier.nextTier.rate}% commission rate
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">
                  {commissionTier.acceptedCases} / {commissionTier.acceptedCases + commissionTier.nextTier.casesNeeded} cases
                </span>
              </div>
              <Progress value={tierProgress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {commissionTier.nextTier.casesNeeded} more cases to unlock {commissionTier.nextTier.rate}% rate
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
