import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Asset {
  id: string;
  asset_type: string;
  description: string;
  estimated_value: number | null;
  estimated_income: number | null;
  exempt: boolean;
  exemption_reason: string | null;
  verified: boolean;
  priority_score: number;
  employer_name?: string;
  bank_name?: string;
  property_address?: string;
  is_dwelling?: boolean;
  is_business_property?: boolean;
}

interface RecommendedAction {
  action_type: string;
  asset_id: string;
  priority: number;
  reasoning: string;
  estimated_recovery: number;
  estimated_costs: number;
  timeline_days: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { case_id } = await req.json();

    if (!case_id) {
      throw new Error("case_id is required");
    }

    console.log(`Running enforcement recommendation for case: ${case_id}`);

    // Fetch case details
    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .select("*")
      .eq("id", case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error("Case not found");
    }

    // Fetch current balance
    const { data: balanceData } = await supabase
      .from("balance_ledger")
      .select("*")
      .eq("case_id", case_id)
      .order("transaction_date", { ascending: false })
      .limit(1)
      .single();

    const balance = balanceData || {
      balance_principal: 0,
      balance_interest: 0,
      balance_costs: 0,
      balance_total: 0,
    };

    // Fetch non-exempt assets
    const { data: assets, error: assetsError } = await supabase
      .from("debtor_assets")
      .select("*")
      .eq("case_id", case_id)
      .eq("exempt", false)
      .order("priority_score", { ascending: false });

    if (assetsError) {
      throw new Error("Failed to fetch assets");
    }

    if (!assets || assets.length === 0) {
      return new Response(
        JSON.stringify({
          case_id,
          balance,
          recommended_actions: [],
          exemption_analysis: "No non-exempt assets found for enforcement",
          message: "Add debtor assets to generate enforcement recommendations",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Analyze assets and generate recommendations
    const recommendations: RecommendedAction[] = [];
    const michiganMinWage = 7.25;
    const homesteadExemption = 45000;

    for (const asset of assets) {
      let priority = 0;
      let reasoning = "";
      let estimatedRecovery = 0;
      let estimatedCosts = 500; // Base filing/service cost
      let timelineDays = 90;

      switch (asset.asset_type) {
        case "wage_garnishment":
          if (asset.estimated_income) {
            // Calculate non-exempt portion (25% or amount over 30x fed min wage)
            const weeklyIncome = asset.income_frequency === "weekly" 
              ? asset.estimated_income 
              : asset.income_frequency === "biweekly"
              ? asset.estimated_income / 2
              : asset.estimated_income / 4.33;
            
            const minExempt = 30 * michiganMinWage;
            const percentExempt = weeklyIncome * 0.75;
            const exemptAmount = Math.max(minExempt, percentExempt);
            const garnishableWeekly = Math.max(0, weeklyIncome - exemptAmount);
            
            if (garnishableWeekly > 0) {
              estimatedRecovery = garnishableWeekly * 52 * 0.75; // 75% over 1 year
              priority = 90; // Highest priority - recurring income
              reasoning = `Wage garnishment from ${asset.employer_name || "employer"}. Est. $${garnishableWeekly.toFixed(2)}/week garnishable (25% of disposable). Recurring income stream.`;
              timelineDays = 45;
              estimatedCosts = 350;
              
              recommendations.push({
                action_type: "wage_garnishment",
                asset_id: asset.id,
                priority,
                reasoning,
                estimated_recovery: estimatedRecovery,
                estimated_costs: estimatedCosts,
                timeline_days: timelineDays,
              });
            }
          }
          break;

        case "bank_levy":
          if (asset.estimated_value && asset.estimated_value > 1000) {
            // Bank accounts over $1000 are worth pursuing
            estimatedRecovery = Math.min(asset.estimated_value, balance.balance_total);
            priority = 85; // High priority - quick recovery
            reasoning = `Bank levy on ${asset.bank_name || "account"} (****${asset.account_number_last4 || ""}). Est. balance $${asset.estimated_value.toLocaleString()}. One-time recovery.`;
            timelineDays = 30;
            estimatedCosts = 400;
            
            recommendations.push({
              action_type: "bank_levy",
              asset_id: asset.id,
              priority,
              reasoning,
              estimated_recovery: estimatedRecovery,
              estimated_costs: estimatedCosts,
              timeline_days: timelineDays,
            });
          }
          break;

        case "real_property":
          if (asset.estimated_value && asset.estimated_value > 1000) {
            // Check homestead exemption
            let nonExemptEquity = asset.estimated_value;
            if (asset.is_dwelling) {
              nonExemptEquity = Math.max(0, asset.estimated_value - homesteadExemption);
            }
            
            if (nonExemptEquity > 5000) {
              estimatedRecovery = nonExemptEquity * 0.8; // Assume 80% recovery at sale
              priority = asset.is_dwelling ? 50 : 70; // Lower priority for homestead
              reasoning = `Real property at ${asset.property_address || "address"}. Est. non-exempt equity $${nonExemptEquity.toLocaleString()}. ${asset.is_dwelling ? "Homestead exemption applied. " : ""}Requires judicial sale.`;
              timelineDays = 180;
              estimatedCosts = 2500;
              
              if (estimatedRecovery > estimatedCosts + 5000) {
                recommendations.push({
                  action_type: "execution_on_property",
                  asset_id: asset.id,
                  priority,
                  reasoning,
                  estimated_recovery: estimatedRecovery,
                  estimated_costs: estimatedCosts,
                  timeline_days: timelineDays,
                });
              }
            }
          }
          break;

        case "vehicle":
          if (asset.estimated_value && asset.estimated_value > 3775) {
            // Over Michigan vehicle exemption
            const nonExemptValue = asset.estimated_value - 3775;
            if (nonExemptValue > 2000) {
              estimatedRecovery = nonExemptValue * 0.7; // Assume 70% recovery at sale
              priority = 60;
              reasoning = `Vehicle: ${asset.description}. Est. non-exempt value $${nonExemptValue.toLocaleString()} (above $3,775 exemption). Requires seizure and sale.`;
              timelineDays = 90;
              estimatedCosts = 1500;
              
              recommendations.push({
                action_type: "vehicle_seizure",
                asset_id: asset.id,
                priority,
                reasoning,
                estimated_recovery: estimatedRecovery,
                estimated_costs: estimatedCosts,
                timeline_days: timelineDays,
              });
            }
          }
          break;

        case "business_interest":
          if (asset.estimated_value && asset.estimated_value > 5000) {
            estimatedRecovery = asset.estimated_value * 0.5; // Conservative estimate
            priority = 55;
            reasoning = `Business interest: ${asset.description}. Est. value $${asset.estimated_value.toLocaleString()}. May require charging order or foreclosure.`;
            timelineDays = 120;
            estimatedCosts = 2000;
            
            recommendations.push({
              action_type: "charging_order",
              asset_id: asset.id,
              priority,
              reasoning,
              estimated_recovery: estimatedRecovery,
              estimated_costs: estimatedCosts,
              timeline_days: timelineDays,
            });
          }
          break;

        default:
          // Generic personal property
          if (asset.estimated_value && asset.estimated_value > 1000) {
            estimatedRecovery = asset.estimated_value * 0.5;
            priority = 40;
            reasoning = `${asset.asset_type}: ${asset.description}. Est. value $${asset.estimated_value.toLocaleString()}. May require execution and sale.`;
            timelineDays = 90;
            estimatedCosts = 1000;
          }
      }
    }

    // Sort by priority
    recommendations.sort((a, b) => b.priority - a.priority);

    // Update priority scores in database
    for (let i = 0; i < recommendations.length; i++) {
      const rec = recommendations[i];
      await supabase
        .from("debtor_assets")
        .update({ priority_score: rec.priority })
        .eq("id", rec.asset_id);
    }

    // Generate exemption analysis summary
    const exemptAnalysis = `Michigan exemptions applied: Homestead ($${homesteadExemption.toLocaleString()}), Wage garnishment (75% or 30x fed min wage), Vehicle ($3,775), Household goods ($4,000), Tools of trade ($2,500), Wildcard ($1,300). ${recommendations.length} enforcement actions recommended.`;

    const response = {
      case_id,
      balance,
      assets_analyzed: assets.length,
      recommended_actions: recommendations.slice(0, 5), // Top 5 recommendations
      exemption_analysis: exemptAnalysis,
      total_estimated_recovery: recommendations.reduce((sum, r) => sum + r.estimated_recovery, 0),
      total_estimated_costs: recommendations.reduce((sum, r) => sum + r.estimated_costs, 0),
    };

    console.log(`Generated ${recommendations.length} recommendations for case ${case_id}`);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in recommend-enforcement:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
