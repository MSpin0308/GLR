import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    console.log('Raw body received:', JSON.stringify(body));
    
    const principal = parseFloat(body.principal || '0');
    const judgmentDate = body.judgment_date || '';
    const jurisdiction = body.jurisdiction || 'MI';
    const asOfDate = body.as_of || new Date().toISOString().split('T')[0];

    console.log('Parsed values:', { principal, judgmentDate, jurisdiction, asOfDate });

    if (!principal || principal <= 0 || !judgmentDate) {
      console.log('Validation failed:', { principal, judgmentDate });
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing required parameters: principal, judgment_date',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Get interest rule for jurisdiction
    const { data: rules, error: rulesError } = await supabaseAdmin
      .from('interest_rules')
      .select('*')
      .eq('state', jurisdiction)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (rulesError || !rules || rules.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `No interest rules found for jurisdiction: ${jurisdiction}`,
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const rule = rules[0];
    const annualRate = rule.annual_rate;

    // Calculate interest
    const jDate = new Date(judgmentDate);
    const calcDate = new Date(asOfDate);
    const daysDiff = Math.floor((calcDate.getTime() - jDate.getTime()) / (1000 * 60 * 60 * 24));

    let interest = 0;
    const explanation = [];

    if (rule.compounding === 'none' || rule.compound_frequency === 'simple') {
      // Simple interest: P * r * t
      const dailyRate = annualRate / 36500; // divide by 365 and by 100 for percentage
      interest = principal * dailyRate * daysDiff;
      
      explanation.push({
        step: 'Simple Interest Calculation',
        formula: 'Interest = Principal × Daily Rate × Days',
        values: {
          principal: `$${principal.toFixed(2)}`,
          annual_rate: `${annualRate}%`,
          daily_rate: `${(dailyRate * 100).toFixed(6)}%`,
          days: daysDiff,
        },
        result: `$${interest.toFixed(2)}`,
      });
    } else {
      // Compound interest calculation (if needed in future)
      const dailyRate = annualRate / 36500;
      interest = principal * dailyRate * daysDiff;
      explanation.push({
        step: 'Interest Calculation',
        note: 'Compound interest not yet implemented, using simple interest',
      });
    }

    const total = principal + interest;

    // Calculate projections for 30, 60, 90 days
    const projections = [];
    const today = new Date(asOfDate);
    
    for (const days of [30, 60, 90]) {
      const futureDate = new Date(today);
      futureDate.setDate(futureDate.getDate() + days);
      
      const futureDays = Math.floor((futureDate.getTime() - jDate.getTime()) / (1000 * 60 * 60 * 24));
      const dailyRate = annualRate / 36500;
      const futureInterest = principal * dailyRate * futureDays;
      const futureTotal = principal + futureInterest;
      
      projections.push({
        days_from_now: days,
        date: futureDate.toISOString().split('T')[0],
        total_days_since_judgment: futureDays,
        accrued_interest: parseFloat(futureInterest.toFixed(2)),
        total_balance: parseFloat(futureTotal.toFixed(2)),
      });
    }

    console.log(`Calculated interest: $${interest.toFixed(2)} for ${daysDiff} days`);

    return new Response(
      JSON.stringify({
        success: true,
        jurisdiction,
        judgment_date: judgmentDate,
        as_of_date: asOfDate,
        days_since_judgment: daysDiff,
        principal: parseFloat(principal.toFixed(2)),
        annual_interest_rate: annualRate,
        accrued_interest: parseFloat(interest.toFixed(2)),
        total_balance: parseFloat(total.toFixed(2)),
        compounding_type: rule.compounding,
        explanation,
        projections,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in public calculator:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
