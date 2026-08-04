import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, action, success, failureReason, userId, sessionToken } = await req.json();
    
    console.log(`Check-login action: ${action} for email: ${email || 'N/A'}`);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get client IP and user agent
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                      req.headers.get('cf-connecting-ip') || 
                      'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';

    if (action === 'check-lockout') {
      // Check if account is locked
      const { data: lockoutData, error: lockoutError } = await supabaseAdmin
        .rpc('is_account_locked', { check_email: email.toLowerCase() });

      if (lockoutError) {
        console.error('Lockout check error:', lockoutError);
        return new Response(
          JSON.stringify({ error: 'Failed to check lockout status' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const lockoutInfo = lockoutData?.[0] || { is_locked: false, locked_until: null, failed_attempts: 0 };
      
      console.log(`Lockout status for ${email}: locked=${lockoutInfo.is_locked}, attempts=${lockoutInfo.failed_attempts}`);

      return new Response(
        JSON.stringify({
          isLocked: lockoutInfo.is_locked,
          lockedUntil: lockoutInfo.locked_until,
          failedAttempts: lockoutInfo.failed_attempts
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'log-attempt') {
      // Log the login attempt
      const { data: logId, error: logError } = await supabaseAdmin
        .rpc('log_login_attempt', {
          p_email: email.toLowerCase(),
          p_ip_address: ipAddress,
          p_user_agent: userAgent,
          p_success: success,
          p_failure_reason: failureReason || null
        });

      if (logError) {
        console.error('Error logging attempt:', logError);
      }

      console.log(`Logged ${success ? 'successful' : 'failed'} login attempt for ${email}`);

      return new Response(
        JSON.stringify({ success: true, logId }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'check-mfa') {
      // Check if user has MFA enabled
      const { data: mfaData, error: mfaError } = await supabaseAdmin
        .from('mfa_secrets')
        .select('is_enabled')
        .eq('user_id', userId)
        .single();

      const mfaRequired = mfaData?.is_enabled || false;
      console.log(`MFA check for user ${userId}: required=${mfaRequired}`);

      return new Response(
        JSON.stringify({ mfaRequired }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'create-session') {
      // Create or update active session
      const { data: sessionId, error: sessionError } = await supabaseAdmin
        .rpc('upsert_session', {
          p_user_id: userId,
          p_session_token: sessionToken,
          p_ip_address: ipAddress,
          p_user_agent: userAgent,
          p_device_info: {
            browser: userAgent.includes('Chrome') ? 'Chrome' : 
                     userAgent.includes('Firefox') ? 'Firefox' : 
                     userAgent.includes('Safari') ? 'Safari' : 'Other',
            mobile: /Mobile|Android|iPhone/i.test(userAgent)
          }
        });

      if (sessionError) {
        console.error('Error creating session:', sessionError);
      }

      console.log(`Session created/updated for user ${userId}`);

      return new Response(
        JSON.stringify({ success: true, sessionId }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'update-activity') {
      // Update session activity
      const { error: updateError } = await supabaseAdmin
        .from('active_sessions')
        .update({ 
          last_activity_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        })
        .eq('user_id', userId)
        .eq('session_token', sessionToken);

      if (updateError) {
        console.error('Error updating activity:', updateError);
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'terminate-session') {
      // Terminate a specific session
      const { error: deleteError } = await supabaseAdmin
        .from('active_sessions')
        .delete()
        .eq('id', sessionToken); // sessionToken here is actually the session id to terminate

      if (deleteError) {
        console.error('Error terminating session:', deleteError);
      }

      console.log(`Session ${sessionToken} terminated`);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'terminate-all-other') {
      // Terminate all other sessions for user
      const { error: deleteError } = await supabaseAdmin
        .from('active_sessions')
        .delete()
        .eq('user_id', userId)
        .neq('session_token', sessionToken);

      if (deleteError) {
        console.error('Error terminating other sessions:', deleteError);
      }

      console.log(`All other sessions terminated for user ${userId}`);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Check-login error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
