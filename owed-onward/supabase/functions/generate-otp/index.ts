import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting constants
const MAX_REQUESTS_PER_CASE = 5;
const MAX_REQUESTS_PER_IP = 10;
const RATE_LIMIT_WINDOW_MINUTES = 15;
const LOCKOUT_DURATION_MINUTES = 60;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    const { case_number, ssn_last4 } = await req.json();
    
    // Get client IP for rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('x-real-ip') || 
                     'unknown';

    console.log('OTP request for case:', case_number, 'from IP:', clientIp);

    // 1. Check rate limiting by case_number
    const fifteenMinutesAgo = new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000).toISOString();
    
    const { data: caseRateLimit, error: caseRateLimitError } = await supabaseAdmin
      .from('rate_limits')
      .select('*')
      .eq('resource_type', 'otp_generation_case')
      .eq('resource_key', case_number)
      .single();

    if (caseRateLimitError && caseRateLimitError.code !== 'PGRST116') {
      console.error('Rate limit check error:', caseRateLimitError);
    }

    // Check if case is locked out
    if (caseRateLimit?.locked_until) {
      const lockedUntil = new Date(caseRateLimit.locked_until);
      if (lockedUntil > new Date()) {
        const minutesRemaining = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000);
        return new Response(
          JSON.stringify({
            success: false,
            error: `Too many attempts. Please try again in ${minutesRemaining} minutes.`,
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // Check case rate limit
    if (caseRateLimit && new Date(caseRateLimit.first_attempt_at) > new Date(fifteenMinutesAgo)) {
      if (caseRateLimit.attempt_count >= MAX_REQUESTS_PER_CASE) {
        // Lock out for 1 hour
        await supabaseAdmin
          .from('rate_limits')
          .update({
            locked_until: new Date(Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000).toISOString(),
          })
          .eq('id', caseRateLimit.id);

        return new Response(
          JSON.stringify({
            success: false,
            error: 'Too many OTP requests for this case. Please try again in 1 hour.',
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      // Increment attempt count
      await supabaseAdmin
        .from('rate_limits')
        .update({
          attempt_count: caseRateLimit.attempt_count + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', caseRateLimit.id);
    } else {
      // Create or reset rate limit record
      await supabaseAdmin
        .from('rate_limits')
        .upsert({
          resource_type: 'otp_generation_case',
          resource_key: case_number,
          attempt_count: 1,
          first_attempt_at: new Date().toISOString(),
          last_attempt_at: new Date().toISOString(),
          locked_until: null,
        }, { onConflict: 'resource_type,resource_key' });
    }

    // 2. Check rate limiting by IP
    const { data: ipRateLimit } = await supabaseAdmin
      .from('rate_limits')
      .select('*')
      .eq('resource_type', 'otp_generation_ip')
      .eq('resource_key', clientIp)
      .single();

    if (ipRateLimit && new Date(ipRateLimit.first_attempt_at) > new Date(fifteenMinutesAgo)) {
      if (ipRateLimit.attempt_count >= MAX_REQUESTS_PER_IP) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Too many requests from your IP address. Please try again later.',
          }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      
      await supabaseAdmin
        .from('rate_limits')
        .update({
          attempt_count: ipRateLimit.attempt_count + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', ipRateLimit.id);
    } else {
      await supabaseAdmin
        .from('rate_limits')
        .upsert({
          resource_type: 'otp_generation_ip',
          resource_key: clientIp,
          attempt_count: 1,
          first_attempt_at: new Date().toISOString(),
          last_attempt_at: new Date().toISOString(),
        }, { onConflict: 'resource_type,resource_key' });
    }

    // 3. Verify case exists and SSN matches using secure function
    const { data: verification, error: verifyError } = await supabaseAdmin.rpc(
      'verify_case_for_otp',
      {
        _case_number: case_number,
        _ssn_last4: ssn_last4,
      }
    );

    if (verifyError || !verification || verification.length === 0) {
      console.log('Case verification failed');
      
      await supabaseAdmin.from('audit_log').insert({
        action: 'otp_verification_failed',
        entity_type: 'cases',
        entity_id: null,
        new_values: {
          case_number,
          timestamp: new Date().toISOString(),
          reason: 'invalid_credentials',
          ip_address: clientIp,
        },
      });

      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid case number or SSN',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const caseData = verification[0];

    if (!caseData.match_found) {
      console.log('SSN mismatch');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid case number or SSN',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    // Use proper cryptographic hashing with case_number as salt
    const { data: hashedSSN } = await supabaseAdmin.rpc('hash_ssn', {
      ssn_last4,
      salt: case_number,
    });

    // 5. Store OTP
    const { error: otpError } = await supabaseAdmin
      .from('otp_verifications')
      .insert({
        case_number,
        ssn_last4_hash: hashedSSN,
        otp_code: otp,
        expires_at: expiresAt.toISOString(),
      });

    if (otpError) {
      throw otpError;
    }

    // 6. Send OTP via notification system
    await supabaseAdmin.functions.invoke('send-notification', {
      body: {
        user_id: caseData.case_id,
        event_type: 'debtor_otp',
        subject: 'Your Verification Code',
        body: `Your verification code is: ${otp}. This code will expire in 15 minutes.`,
        recipient_email: caseData.debtor_email,
        channel: 'email',
        metadata: {
          case_number,
          otp_generated_at: new Date().toISOString(),
        },
      },
    });

    console.log('OTP generated and sent to:', caseData.debtor_email);

    // 7. Log OTP generation
    await supabaseAdmin.from('audit_log').insert({
      action: 'otp_generated',
      entity_type: 'cases',
      entity_id: caseData.case_id,
      new_values: {
        case_number,
        recipient_email: caseData.debtor_email,
        expires_at: expiresAt.toISOString(),
        ip_address: clientIp,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Verification code sent to your email',
        expires_in_minutes: 15,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error generating OTP:', error);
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