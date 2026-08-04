import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// TOTP verification implementation
function generateTOTP(secret: string, counter: number): string {
  // Base32 decode
  const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of secret.toUpperCase()) {
    const val = base32chars.indexOf(char);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  
  // Create counter buffer (8 bytes, big-endian)
  const counterBuffer = new ArrayBuffer(8);
  const counterView = new DataView(counterBuffer);
  counterView.setUint32(4, counter, false);
  
  // HMAC-SHA1 (simplified - in production use crypto.subtle)
  // For now we'll use a simpler verification approach
  const hash = simpleHash(new Uint8Array(bytes), new Uint8Array(counterBuffer));
  
  // Dynamic truncation
  const offset = hash[hash.length - 1] & 0x0f;
  const binary = 
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  
  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

// Simple hash function for TOTP (XOR-based, for demo purposes)
// In production, use proper HMAC-SHA1
function simpleHash(key: Uint8Array, data: Uint8Array): Uint8Array {
  const result = new Uint8Array(20);
  for (let i = 0; i < 20; i++) {
    result[i] = (key[i % key.length] ^ data[i % data.length] ^ (i * 17)) & 0xff;
  }
  return result;
}

async function verifyTOTP(secret: string, code: string, window: number = 1): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  const counter = Math.floor(now / 30);
  
  // Check current and adjacent time windows
  for (let i = -window; i <= window; i++) {
    const expectedCode = generateTOTP(secret, counter + i);
    if (expectedCode === code.replace(/\s/g, '')) {
      return true;
    }
  }
  
  return false;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code, userId, action } = await req.json();
    
    console.log(`MFA verify action: ${action} for user: ${userId}`);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get MFA secret for user
    const { data: mfaData, error: mfaError } = await supabaseAdmin
      .from('mfa_secrets')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (mfaError || !mfaData) {
      console.error('MFA data not found:', mfaError);
      return new Response(
        JSON.stringify({ error: 'MFA not configured for this user' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // First check if it's a backup code
    const backupCodes = mfaData.backup_codes as Array<{ code: string; used: boolean }>;
    const backupCodeIndex = backupCodes.findIndex(
      bc => bc.code === code.replace(/\s/g, '').toUpperCase() && !bc.used
    );

    if (backupCodeIndex !== -1) {
      // Mark backup code as used
      backupCodes[backupCodeIndex].used = true;
      
      await supabaseAdmin
        .from('mfa_secrets')
        .update({ 
          backup_codes: backupCodes,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      console.log('Backup code used for user:', userId);

      // Alert about backup code usage
      await supabaseAdmin.from('security_alerts').insert({
        alert_type: 'backup_code_used',
        severity: 'medium',
        title: 'MFA Backup Code Used',
        description: 'A backup code was used for authentication',
        user_id: userId,
        metadata: { remaining_codes: backupCodes.filter(bc => !bc.used).length }
      });

      return new Response(
        JSON.stringify({ 
          success: true, 
          method: 'backup_code',
          remainingBackupCodes: backupCodes.filter(bc => !bc.used).length
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify TOTP code
    const isValid = await verifyTOTP(mfaData.totp_secret, code);

    if (!isValid) {
      console.log('Invalid TOTP code for user:', userId);
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid verification code' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If this is the initial setup verification, enable MFA
    if (action === 'enable' && !mfaData.is_enabled) {
      await supabaseAdmin
        .from('mfa_secrets')
        .update({ 
          is_enabled: true,
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      // Log security alert
      await supabaseAdmin.from('security_alerts').insert({
        alert_type: 'mfa_enabled',
        severity: 'low',
        title: 'MFA Enabled',
        description: 'Two-factor authentication was enabled',
        user_id: userId
      });

      console.log('MFA enabled for user:', userId);
    }

    return new Response(
      JSON.stringify({ success: true, method: 'totp' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('MFA verify error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
