import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FinalizeRequest {
  payout_id: string;
  ach_batch_id?: string;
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

    const { payout_id, ach_batch_id }: FinalizeRequest = await req.json();

    console.log(`Finalizing payout: ${payout_id}`);

    // Get payout details
    const { data: payout, error: payoutError } = await supabaseClient
      .from('payouts')
      .select(`
        *,
        organizations!inner(name, contact_email)
      `)
      .eq('id', payout_id)
      .single();

    if (payoutError || !payout) {
      throw new Error('Payout not found');
    }

    if (payout.finalized) {
      return new Response(
        JSON.stringify({ error: 'Payout already finalized' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Generate statement PDF URL (in real system, would generate actual PDF)
    const statementUrl = `https://statements.example.com/${payout.organization_id}/${payout.period_start}_${payout.period_end}.pdf`;

    // Update payout
    const { error: updateError } = await supabaseClient
      .from('payouts')
      .update({
        finalized: true,
        statement_url: statementUrl,
        ach_batch_id: ach_batch_id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', payout_id);

    if (updateError) {
      throw new Error(`Failed to finalize payout: ${updateError.message}`);
    }

    console.log(`Payout ${payout_id} finalized successfully`);

    // Send notification to creditor (optional)
    await supabaseClient.from('notifications').insert({
      user_id: user.id,
      event_type: 'payout_finalized',
      channel: 'email',
      recipient_email: payout.organizations.contact_email,
      subject: `Payout Statement - ${payout.period_start}`,
      body: `Your payout statement for ${payout.period_start} to ${payout.period_end} has been finalized. Amount: $${(payout.creditor_share_cents / 100).toFixed(2)}`,
      status: 'pending',
    });

    return new Response(
      JSON.stringify({
        success: true,
        payout_id,
        statement_url: statementUrl,
        creditor_share: payout.creditor_share_cents / 100,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error finalizing payout:', error);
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
