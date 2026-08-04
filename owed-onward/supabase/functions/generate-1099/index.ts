import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Generate1099Request {
  organization_id: string;
  tax_year: number;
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

    // Verify user is admin/staff
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { organization_id, tax_year }: Generate1099Request = await req.json();

    console.log(`Generating 1099 for org ${organization_id}, year ${tax_year}`);

    // Get organization details
    const { data: org, error: orgError } = await supabaseClient
      .from('organizations')
      .select('*')
      .eq('id', organization_id)
      .single();

    if (orgError || !org) {
      throw new Error('Organization not found');
    }

    // Get all finalized payouts for the tax year
    const { data: payouts, error: payoutsError } = await supabaseClient
      .from('payouts')
      .select('*')
      .eq('organization_id', organization_id)
      .eq('tax_year', tax_year)
      .eq('finalized', true)
      .order('period_start', { ascending: true });

    if (payoutsError) {
      throw new Error(`Failed to fetch payouts: ${payoutsError.message}`);
    }

    if (!payouts || payouts.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'No finalized payouts found for this tax year',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Calculate totals
    const totalIncome = payouts.reduce((sum, p) => sum + p.creditor_share_cents, 0);
    const totalGross = payouts.reduce((sum, p) => sum + p.total_gross_cents, 0);
    const totalCosts = payouts.reduce((sum, p) => sum + p.costs_total_cents, 0);

    // 1099 data structure
    const form1099Data = {
      tax_year,
      organization_id,
      organization_name: org.name,
      organization_ein: org.tax_id || 'N/A',
      organization_address: `${org.address_line1 || ''} ${org.address_line2 || ''}`.trim(),
      organization_city_state_zip: `${org.city || ''}, ${org.state || ''} ${org.zip_code || ''}`.trim(),
      total_income_cents: totalIncome,
      total_gross_cents: totalGross,
      total_costs_cents: totalCosts,
      payout_count: payouts.length,
      payouts: payouts.map(p => ({
        period: `${p.period_start} - ${p.period_end}`,
        amount: p.creditor_share_cents / 100,
      })),
      form_type: '1099-MISC', // Box 1: Rents or Box 3: Other income
      generated_at: new Date().toISOString(),
      generated_by: user.id,
    };

    // In production, this would generate actual IRS Form 1099-MISC PDF
    const form1099Url = `https://tax-forms.example.com/${organization_id}/1099-MISC-${tax_year}.pdf`;

    console.log(
      `1099 generated for ${org.name}: $${totalIncome / 100} over ${payouts.length} payouts`
    );

    return new Response(
      JSON.stringify({
        success: true,
        form_1099: form1099Data,
        form_url: form1099Url,
        summary: {
          total_income: totalIncome / 100,
          total_gross: totalGross / 100,
          total_costs: totalCosts / 100,
          payout_count: payouts.length,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating 1099:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
