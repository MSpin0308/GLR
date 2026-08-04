import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InterestRule {
  jurisdiction: string;
  rate_value: number;
  compounding: 'none' | 'daily' | 'monthly' | 'annual';
  effective_start: string;
  effective_end: string | null;
  interest_on_costs_allowed: boolean;
}

interface BalanceCalculation {
  principal: number;
  interest: number;
  recoverable_costs: number;
  nonrecoverable_costs: number;
  total: number;
  explanation: Array<{
    description: string;
    amount: number;
    calculation: string;
  }>;
}

function calculateSimpleInterest(
  principal: number,
  rate: number,
  startDate: Date,
  endDate: Date
): { amount: number; days: number } {
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.floor((endDate.getTime() - startDate.getTime()) / msPerDay);
  const interest = (principal * (rate / 100) * days) / 365;
  return { amount: Math.round(interest * 100) / 100, days };
}

function calculateCompoundInterest(
  principal: number,
  rate: number,
  startDate: Date,
  endDate: Date,
  frequency: 'daily' | 'monthly' | 'annual'
): { amount: number; periods: number } {
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.floor((endDate.getTime() - startDate.getTime()) / msPerDay);
  
  let periods = 0;
  let n = 0; // compounding frequency per year
  
  switch (frequency) {
    case 'daily':
      periods = days;
      n = 365;
      break;
    case 'monthly':
      periods = Math.floor(days / 30);
      n = 12;
      break;
    case 'annual':
      periods = Math.floor(days / 365);
      n = 1;
      break;
  }
  
  const amount = principal * (Math.pow(1 + (rate / 100) / n, periods) - 1);
  return { amount: Math.round(amount * 100) / 100, periods };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const url = new URL(req.url);
    const caseId = url.pathname.split('/').pop();
    const asOfDate = url.searchParams.get('as_of') || new Date().toISOString().split('T')[0];

    if (!caseId) {
      throw new Error('Case ID is required');
    }

    console.log(`Calculating interest for case ${caseId} as of ${asOfDate}`);

    // Get case details
    const { data: caseData, error: caseError } = await supabaseClient
      .from('cases')
      .select('*, interest_rules(*)')
      .eq('id', caseId)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    // Get interest rule
    const interestRule = caseData.interest_rules as unknown as InterestRule;
    if (!interestRule) {
      throw new Error('Interest rule not found for case jurisdiction');
    }

    // Get all ledger entries up to as_of date
    const { data: ledgerEntries, error: ledgerError } = await supabaseClient
      .from('balance_ledger')
      .select('*')
      .eq('case_id', caseId)
      .lte('transaction_date', asOfDate)
      .order('transaction_date', { ascending: true });

    if (ledgerError) {
      throw new Error('Failed to fetch ledger entries');
    }

    const explanation: Array<{ description: string; amount: number; calculation: string }> = [];

    // Calculate running balances
    let principal = 0;
    let recoverableCosts = 0;
    let nonrecoverableCosts = 0;
    let totalInterest = 0;

    // Process ledger entries to get current balances
    for (const entry of ledgerEntries || []) {
      switch (entry.transaction_type) {
        case 'principal':
          principal += entry.principal_amount || 0;
          break;
        case 'interest':
          totalInterest += entry.interest_amount || 0;
          break;
        case 'cost':
          if (entry.cost_amount) {
            // Determine if recoverable based on cost catalog (simplified for MVP)
            recoverableCosts += entry.cost_amount;
          }
          break;
        case 'payment':
          principal += entry.principal_amount || 0; // negative in ledger
          totalInterest += entry.interest_amount || 0; // negative in ledger
          recoverableCosts += entry.cost_amount || 0; // negative in ledger
          break;
      }
    }

    explanation.push({
      description: 'Current principal from ledger',
      amount: principal,
      calculation: `Sum of principal transactions`,
    });

    // Calculate accrued interest from judgment date to as_of date
    const judgmentDate = new Date(caseData.judgment_date);
    const calculationDate = new Date(asOfDate);

    if (interestRule.compounding === 'none') {
      const { amount: accruedInterest, days } = calculateSimpleInterest(
        caseData.original_judgment_amount,
        interestRule.rate_value,
        judgmentDate,
        calculationDate
      );

      totalInterest += accruedInterest;

      explanation.push({
        description: 'Simple interest accrued',
        amount: accruedInterest,
        calculation: `${caseData.original_judgment_amount} × ${interestRule.rate_value}% × ${days} days / 365`,
      });
    } else {
      const { amount: compoundedInterest, periods } = calculateCompoundInterest(
        caseData.original_judgment_amount,
        interestRule.rate_value,
        judgmentDate,
        calculationDate,
        interestRule.compounding
      );

      totalInterest += compoundedInterest;

      explanation.push({
        description: `${interestRule.compounding.charAt(0).toUpperCase() + interestRule.compounding.slice(1)} compound interest`,
        amount: compoundedInterest,
        calculation: `${caseData.original_judgment_amount} × (1 + ${interestRule.rate_value}%/${interestRule.compounding === 'daily' ? 365 : interestRule.compounding === 'monthly' ? 12 : 1})^${periods}`,
      });
    }

    // Add interest on costs if allowed
    if (interestRule.interest_on_costs_allowed && recoverableCosts > 0) {
      const { amount: costsInterest, days } = calculateSimpleInterest(
        recoverableCosts,
        interestRule.rate_value,
        judgmentDate,
        calculationDate
      );

      totalInterest += costsInterest;

      explanation.push({
        description: 'Interest on recoverable costs',
        amount: costsInterest,
        calculation: `${recoverableCosts} × ${interestRule.rate_value}% × ${days} days / 365`,
      });
    }

    explanation.push({
      description: 'Recoverable costs',
      amount: recoverableCosts,
      calculation: 'Sum of recoverable cost entries',
    });

    explanation.push({
      description: 'Non-recoverable costs',
      amount: nonrecoverableCosts,
      calculation: 'Sum of non-recoverable cost entries',
    });

    const total = principal + totalInterest + recoverableCosts + nonrecoverableCosts;

    explanation.push({
      description: 'Total balance',
      amount: total,
      calculation: `${principal} + ${totalInterest} + ${recoverableCosts} + ${nonrecoverableCosts}`,
    });

    const result: BalanceCalculation = {
      principal: Math.round(principal * 100) / 100,
      interest: Math.round(totalInterest * 100) / 100,
      recoverable_costs: Math.round(recoverableCosts * 100) / 100,
      nonrecoverable_costs: Math.round(nonrecoverableCosts * 100) / 100,
      total: Math.round(total * 100) / 100,
      explanation,
    };

    console.log('Interest calculation result:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error calculating interest:', error);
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
