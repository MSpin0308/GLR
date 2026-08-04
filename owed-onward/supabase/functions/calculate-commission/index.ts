import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CaseCost {
  id: string;
  amount: number;
  cost_type: string;
  cost_recovery_type: string;
}

interface CommissionResult {
  organization_id: string;
  accepted_cases: number;
  pricing_plan: {
    id: string;
    name: string;
    share_percent: number;
    tier_min: number;
    tier_max: number | null;
  };
  commission_rate: number;
  is_override: boolean;
  industry_type?: string;
  is_partner?: boolean;
  // New cost breakdown fields
  cost_breakdown?: {
    internal_costs: number;
    recoverable_costs: number;
    client_billable_costs: number;
  };
  // Full financial calculation for a case (when case_id provided)
  financial_breakdown?: {
    total_collected: number;
    recoverable_costs: number;
    remaining_after_recoverables: number;
    internal_costs: number;
    commission_base: number;
    commission_amount: number;
    creditor_payout: number;
    jrs_net: number;
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Use service role key to bypass RLS for commission calculation
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get organization ID and optional case_id from request body or URL path
    let orgId: string | undefined;
    let caseId: string | undefined;
    let totalCollected: number = 0;
    
    if (req.method === 'POST') {
      try {
        const text = await req.text();
        if (text && text.trim()) {
          const body = JSON.parse(text);
          orgId = body.organization_id;
          caseId = body.case_id;
          totalCollected = body.total_collected || 0;
        }
      } catch (parseError) {
        console.log('No JSON body or invalid JSON, will check URL params');
      }
    }
    
    // If no orgId from body, try URL params or path
    if (!orgId) {
      const url = new URL(req.url);
      // Try query param first
      orgId = url.searchParams.get('organization_id') || undefined;
      caseId = url.searchParams.get('case_id') || undefined;
      // Then try path
      if (!orgId) {
        const pathParts = url.pathname.split('/').filter(p => p && p !== 'calculate-commission');
        orgId = pathParts.pop();
      }
    }

    if (!orgId || orgId === 'calculate-commission') {
      throw new Error('Organization ID is required');
    }

    console.log(`Calculating commission for organization ${orgId}${caseId ? `, case ${caseId}` : ''}`);

    // Count accepted cases (contract_pending, contract_signed, active, legal_action, settled)
    const { data: cases, error: casesError } = await supabaseClient
      .from('cases')
      .select('id, status')
      .eq('organization_id', orgId)
      .in('status', ['contract_pending', 'contract_signed', 'active', 'legal_action', 'settled']);

    if (casesError) {
      console.error('Cases query error:', casesError);
      throw new Error(`Failed to fetch cases: ${casesError.message}`);
    }

    const acceptedCaseCount = cases?.length || 0;

    console.log(`Organization has ${acceptedCaseCount} accepted cases`);

    // Get all active pricing plans
    const { data: pricingPlans, error: pricingError } = await supabaseClient
      .from('pricing_plans')
      .select('*')
      .eq('is_active', true)
      .order('tier_min', { ascending: true });

    if (pricingError) {
      console.error('Error fetching pricing plans:', pricingError);
      throw new Error(`Failed to fetch pricing plans: ${pricingError.message}`);
    }

    if (!pricingPlans || pricingPlans.length === 0) {
      console.error('No pricing plans returned from query');
      throw new Error('No active pricing plans found');
    }

    console.log(`Found ${pricingPlans.length} active pricing plans`);

    // Find the applicable tier
    let applicablePlan = pricingPlans[0]; // Default to lowest tier
    
    // If there are accepted cases, find the right tier
    if (acceptedCaseCount > 0) {
      for (const plan of pricingPlans) {
        if (acceptedCaseCount >= plan.tier_min && 
            (plan.tier_max === null || acceptedCaseCount <= plan.tier_max)) {
          applicablePlan = plan;
          break;
        }
      }
    }

    console.log(`Applicable pricing plan: ${applicablePlan.name} (${applicablePlan.share_percent}%)`);

    // Check for industry-specific pricing and commission override
    const { data: orgData } = await supabaseClient
      .from('organizations')
      .select('commission_override, industry_type, is_partner')
      .eq('id', orgId)
      .single();

    let finalPlan = applicablePlan;
    
    // Check for industry-specific pricing first if organization is a partner
    if (orgData?.industry_type && orgData?.is_partner) {
      console.log(`Checking industry-specific pricing for ${orgData.industry_type}`);
      
      const { data: industryPlans } = await supabaseClient
        .from('industry_pricing_tiers')
        .select('*')
        .eq('industry_type', orgData.industry_type)
        .eq('is_active', true)
        .order('tier_min', { ascending: true });

      if (industryPlans && industryPlans.length > 0) {
        console.log(`Found ${industryPlans.length} industry-specific tiers`);
        
        // Find applicable industry tier
        for (const plan of industryPlans) {
          if (acceptedCaseCount >= plan.tier_min && 
              (plan.tier_max === null || acceptedCaseCount <= plan.tier_max)) {
            finalPlan = {
              id: plan.id,
              name: plan.tier_name,
              share_percent: plan.commission_rate,
              tier_min: plan.tier_min,
              tier_max: plan.tier_max,
            };
            console.log(`Using industry-specific tier: ${finalPlan.name} (${finalPlan.share_percent}%)`);
            break;
          }
        }
      }
    }

    const finalCommissionRate = orgData?.commission_override || finalPlan.share_percent;
    const isOverride = !!orgData?.commission_override;

    console.log(`Final commission rate: ${finalCommissionRate}% ${isOverride ? '(override)' : '(tier-based)'}`);

    // Build result object
    const result: CommissionResult = {
      organization_id: orgId,
      accepted_cases: acceptedCaseCount,
      pricing_plan: {
        id: finalPlan.id,
        name: finalPlan.name,
        share_percent: finalPlan.share_percent,
        tier_min: finalPlan.tier_min,
        tier_max: finalPlan.tier_max,
      },
      commission_rate: finalCommissionRate,
      is_override: isOverride,
      industry_type: orgData?.industry_type,
      is_partner: orgData?.is_partner,
    };

    // If case_id provided, calculate full financial breakdown with 3-way cost classification
    if (caseId) {
      console.log(`Calculating financial breakdown for case ${caseId}`);

      // Fetch case costs with cost_type classification
      const { data: caseCosts, error: costsError } = await supabaseClient
        .from('case_costs')
        .select('id, amount, cost_recovery_type')
        .eq('case_id', caseId);

      if (costsError) {
        console.error('Error fetching case costs:', costsError);
      }

      // Calculate 3 cost buckets based on cost_recovery_type
      // Map old cost_recovery_type values to new classification
      const internalCosts = (caseCosts || [])
        .filter(c => c.cost_recovery_type === 'non_recoverable' || 
                     c.cost_recovery_type === 'internal_only' ||
                     c.cost_recovery_type === 'client_billable') // Client billable deducted from JRS share
        .reduce((sum, c) => sum + (c.amount || 0), 0);

      const recoverableCosts = (caseCosts || [])
        .filter(c => c.cost_recovery_type === 'recoverable' || 
                     c.cost_recovery_type === 'debtor_recoverable' ||
                     c.cost_recovery_type === 'jrs_reimbursement')
        .reduce((sum, c) => sum + (c.amount || 0), 0);

      const clientBillableCosts = (caseCosts || [])
        .filter(c => c.cost_recovery_type === 'client_billable')
        .reduce((sum, c) => sum + (c.amount || 0), 0);

      console.log(`Cost breakdown - Internal: $${internalCosts}, Recoverable: $${recoverableCosts}, Client Billable: $${clientBillableCosts}`);

      result.cost_breakdown = {
        internal_costs: internalCosts,
        recoverable_costs: recoverableCosts,
        client_billable_costs: clientBillableCosts,
      };

      // If total_collected provided, calculate full financial breakdown
      if (totalCollected > 0) {
        // Apply the formula:
        // total_collected
        //   - recoverable_costs (reimbursed to JRS)
        //   = remaining_after_recoverables
        //   - internal_costs (JRS research/AI costs)
        //   = commission_base
        // commission = commission_base * commission_rate
        // creditor_payout = commission_base - commission

        const remainingAfterRecoverables = totalCollected - recoverableCosts;
        const commissionBase = Math.max(0, remainingAfterRecoverables - internalCosts);
        const commissionAmount = commissionBase * (finalCommissionRate / 100);
        const creditorPayout = commissionBase - commissionAmount;
        const jrsNet = commissionAmount + recoverableCosts; // JRS gets commission + reimbursed costs

        console.log(`Financial breakdown:
          Total Collected: $${totalCollected}
          - Recoverable Costs: $${recoverableCosts}
          = Remaining: $${remainingAfterRecoverables}
          - Internal Costs: $${internalCosts}
          = Commission Base: $${commissionBase}
          Commission (${finalCommissionRate}%): $${commissionAmount}
          Creditor Payout: $${creditorPayout}
          JRS Net: $${jrsNet}
        `);

        result.financial_breakdown = {
          total_collected: totalCollected,
          recoverable_costs: recoverableCosts,
          remaining_after_recoverables: remainingAfterRecoverables,
          internal_costs: internalCosts,
          commission_base: commissionBase,
          commission_amount: commissionAmount,
          creditor_payout: creditorPayout,
          jrs_net: jrsNet,
        };
      }
    }

    return new Response(
      JSON.stringify(result),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error calculating commission:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});