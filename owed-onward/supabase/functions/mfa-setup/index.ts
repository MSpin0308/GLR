import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple TOTP implementation
function generateSecret(length: number = 20): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let secret = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  for (let i = 0; i < length; i++) {
    secret += chars[randomValues[i] % chars.length];
  }
  return secret;
}

function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const randomValues = new Uint8Array(4);
    crypto.getRandomValues(randomValues);
    const code = Array.from(randomValues)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    codes.push(code);
  }
  return codes;
}

function base32Encode(secret: string): string {
  return secret; // Already base32 encoded from generateSecret
}

function generateTOTPUri(secret: string, email: string, issuer: string = 'JudgmentRecovery'): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: { headers: { Authorization: req.headers.get('Authorization')! } }
      }
    );

    // Get the authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      console.error('Auth error:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action } = await req.json();
    console.log(`MFA action: ${action} for user: ${user.id}`);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    if (action === 'setup') {
      // Generate new TOTP secret
      const secret = generateSecret();
      const backupCodes = generateBackupCodes();
      
      // Store MFA secret (not yet enabled)
      const { error: insertError } = await supabaseAdmin
        .from('mfa_secrets')
        .upsert({
          user_id: user.id,
          totp_secret: secret,
          backup_codes: backupCodes.map(code => ({ code, used: false })),
          is_enabled: false,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

      if (insertError) {
        console.error('Error storing MFA secret:', insertError);
        return new Response(
          JSON.stringify({ error: 'Failed to setup MFA' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const totpUri = generateTOTPUri(secret, user.email || 'user');
      
      console.log('MFA setup initiated for user:', user.id);
      
      return new Response(
        JSON.stringify({
          success: true,
          secret: secret,
          totpUri: totpUri,
          backupCodes: backupCodes
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'status') {
      // Check current MFA status
      const { data: mfaData, error: mfaError } = await supabaseAdmin
        .from('mfa_secrets')
        .select('is_enabled, verified_at')
        .eq('user_id', user.id)
        .single();

      return new Response(
        JSON.stringify({
          enabled: mfaData?.is_enabled || false,
          verifiedAt: mfaData?.verified_at || null
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'disable') {
      // Disable MFA
      const { error: updateError } = await supabaseAdmin
        .from('mfa_secrets')
        .update({ is_enabled: false, updated_at: new Date().toISOString() })
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Error disabling MFA:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to disable MFA' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Log security alert
      await supabaseAdmin.from('security_alerts').insert({
        alert_type: 'mfa_disabled',
        severity: 'medium',
        title: 'MFA Disabled',
        description: 'Two-factor authentication was disabled',
        user_id: user.id,
        metadata: { email: user.email }
      });

      console.log('MFA disabled for user:', user.id);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'regenerate-backup') {
      const backupCodes = generateBackupCodes();
      
      const { error: updateError } = await supabaseAdmin
        .from('mfa_secrets')
        .update({ 
          backup_codes: backupCodes.map(code => ({ code, used: false })),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Error regenerating backup codes:', updateError);
        return new Response(
          JSON.stringify({ error: 'Failed to regenerate backup codes' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log('Backup codes regenerated for user:', user.id);

      return new Response(
        JSON.stringify({ success: true, backupCodes }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('MFA setup error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
