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
    // Use service role for cron jobs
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

    console.log('Starting daily payout statement generation...');

    // Calculate period: yesterday
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const periodStart = yesterday.toISOString().split('T')[0];
    const periodEnd = periodStart;

    console.log(`Generating statements for period: ${periodStart} to ${periodEnd}`);

    // Get all organizations with active cases
    const { data: organizations, error: orgsError } = await supabaseAdmin
      .from('organizations')
      .select('id, name');

    if (orgsError) {
      throw new Error('Failed to fetch organizations');
    }

    console.log(`Found ${organizations?.length || 0} organizations`);

    const results = [];

    for (const org of organizations || []) {
      console.log(`Processing organization: ${org.name}`);

      // Get all payments for this organization in the period
      const { data: payments, error: paymentsError } = await supabaseAdmin
        .from('payments')
        .select(`
          *,
          cases!inner(organization_id)
        `)
        .eq('cases.organization_id', org.id)
        .gte('payment_date', periodStart)
        .lte('payment_date', periodEnd + 'T23:59:59')
        .eq('payment_status', 'completed');

      if (paymentsError) {
        console.error(`Failed to fetch payments for org ${org.id}:`, paymentsError);
        continue;
      }

      if (!payments || payments.length === 0) {
        console.log(`No payments found for ${org.name} in period`);
        continue;
      }

      // Calculate totals
      const totalGrossCents = payments.reduce((sum, p) => sum + (p.gross_cents || 0), 0);
      const costsTotal = payments.reduce(
        (sum, p) => sum + (p.allocated_to_costs || 0) * 100,
        0
      );

      // Get commission rate for this org (use latest case's rate as proxy)
      const { data: latestCase } = await supabaseAdmin
        .from('cases')
        .select('commission_rate_snapshot')
        .eq('organization_id', org.id)
        .not('commission_rate_snapshot', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const commissionRate = latestCase?.commission_rate_snapshot || 50.0;
      const netCollection = totalGrossCents - costsTotal;
      const creditorShareCents = Math.round(netCollection * (commissionRate / 100));
      const companyShareCents = netCollection - creditorShareCents;

      console.log(
        `Org ${org.name}: ${payments.length} payments, gross: $${totalGrossCents / 100}, creditor share: $${creditorShareCents / 100}`
      );

      // Check if payout already exists for this period
      const { data: existingPayout } = await supabaseAdmin
        .from('payouts')
        .select('id')
        .eq('organization_id', org.id)
        .eq('period_start', periodStart)
        .eq('period_end', periodEnd)
        .single();

      if (existingPayout) {
        console.log(`Payout already exists for ${org.name} for this period`);
        results.push({
          organization: org.name,
          status: 'skipped',
          message: 'Payout already exists',
        });
        continue;
      }

      // Create payout record
      const { error: payoutError } = await supabaseAdmin.from('payouts').insert({
        organization_id: org.id,
        period_start: periodStart,
        period_end: periodEnd,
        total_gross_cents: totalGrossCents,
        costs_total_cents: costsTotal,
        creditor_share_cents: creditorShareCents,
        company_share_cents: companyShareCents,
        tax_year: today.getFullYear(),
        finalized: false,
      });

      if (payoutError) {
        console.error(`Failed to create payout for org ${org.id}:`, payoutError);
        results.push({
          organization: org.name,
          status: 'error',
          message: payoutError.message,
        });
        continue;
      }

      results.push({
        organization: org.name,
        status: 'success',
        payments_count: payments.length,
        creditor_share: creditorShareCents / 100,
      });
    }

    console.log('Statement generation complete:', results);

    return new Response(
      JSON.stringify({
        success: true,
        period: { start: periodStart, end: periodEnd },
        organizations_processed: results.length,
        results,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating statements:', error);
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
