import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { referral_code, case_id, organization_id } = await req.json();

    if (!referral_code) {
      return new Response(JSON.stringify({ success: true, message: 'No referral code provided' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // Find partner by referral code
    const { data: partner, error: partnerError } = await supabaseClient
      .from('organizations')
      .select('id, referral_commission_rate')
      .eq('referral_code', referral_code)
      .eq('is_partner', true)
      .single();

    if (partnerError || !partner) {
      console.log('Invalid referral code:', referral_code);
      return new Response(JSON.stringify({ success: true, message: 'Invalid referral code' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // Get organization email
    const { data: org } = await supabaseClient
      .from('organizations')
      .select('contact_email, name')
      .eq('id', organization_id)
      .single();

    // Create referral record
    const { error: insertError } = await supabaseClient
      .from('partner_referrals')
      .insert({
        partner_organization_id: partner.id,
        referred_organization_id: organization_id,
        referral_code: referral_code,
        referred_email: org?.contact_email,
        referred_name: org?.name,
        case_id: case_id,
        status: 'converted',
        converted_at: new Date().toISOString(),
      });

    if (insertError) {
      console.error('Error inserting referral:', insertError);
      throw insertError;
    }

    console.log(`Referral tracked: ${partner.id} referred ${organization_id}`);

    return new Response(
      JSON.stringify({ success: true, partner_id: partner.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    console.error('Error tracking referral:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
