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
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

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

    const { case_number, ssn_last4, otp_code } = await req.json();

    console.log('Verifying OTP for case:', case_number);

    // Get user from auth token
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    // Hash SSN for comparison
    const ssnHash = ssn_last4
      .split('')
      .map((c: string) => c.charCodeAt(0).toString(16))
      .join('');

    // Find valid OTP
    const { data: otpRecord, error: otpError } = await supabaseAdmin
      .from('otp_verifications')
      .select('*')
      .eq('case_number', case_number)
      .eq('ssn_last4_hash', ssnHash)
      .eq('otp_code', otp_code)
      .eq('verified', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpError) {
      throw otpError;
    }

    if (!otpRecord) {
      // Increment attempts
      await supabaseAdmin
        .from('otp_verifications')
        .update({ attempts: supabaseAdmin.rpc('increment', { x: 1 }) })
        .eq('case_number', case_number)
        .eq('ssn_last4_hash', ssnHash);

      console.log('Invalid or expired OTP');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid or expired verification code',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Mark OTP as verified
    await supabaseAdmin
      .from('otp_verifications')
      .update({
        verified: true,
        verified_at: new Date().toISOString(),
        user_id: user.id,
      })
      .eq('id', otpRecord.id);

    // Get case data
    const { data: verification } = await supabaseAdmin.rpc('verify_case_for_otp', {
      _case_number: case_number,
      _ssn_last4: ssn_last4,
    });

    if (!verification || verification.length === 0) {
      throw new Error('Case not found');
    }

    const caseId = verification[0].case_id;

    // Link case to user
    const { data: linkResult, error: linkError } = await supabaseAdmin.rpc(
      'link_case_to_debtor',
      {
        _case_id: caseId,
        _user_id: user.id,
      }
    );

    if (linkError) {
      console.error('Error linking case:', linkError);
    }

    console.log('OTP verified and case linked to user:', user.id);

    // Send welcome notification
    await supabaseAdmin.functions.invoke('send-notification', {
      body: {
        user_id: user.id,
        event_type: 'case_linked',
        subject: 'Case Successfully Verified',
        body: `Your case ${case_number} has been successfully verified and linked to your account.`,
        recipient_email: user.email,
        channel: 'email',
        metadata: {
          case_id: caseId,
          case_number,
        },
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Case verified and linked to your account',
        case_id: caseId,
        case_number,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error verifying OTP:', error);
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
