import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// SHA-1 hash function for HIBP API (k-anonymity model)
async function sha1Hash(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { password, action } = await req.json();

    console.log(`Check-password action: ${action}`);

    if (action === 'check-breached') {
      if (!password || password.length < 1) {
        return new Response(
          JSON.stringify({ error: 'Password is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Hash the password with SHA-1
      const hash = await sha1Hash(password);
      const prefix = hash.substring(0, 5);
      const suffix = hash.substring(5);

      console.log(`Checking password hash prefix: ${prefix}`);

      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      // Check cache first
      const { data: cached } = await supabaseAdmin
        .from('password_breach_cache')
        .select('breach_count, checked_at')
        .eq('hash_prefix', hash)
        .single();

      // Use cache if less than 24 hours old
      if (cached && new Date(cached.checked_at).getTime() > Date.now() - 24 * 60 * 60 * 1000) {
        console.log(`Cache hit for prefix ${prefix}: ${cached.breach_count} breaches`);
        return new Response(
          JSON.stringify({ 
            breached: cached.breach_count > 0, 
            count: cached.breach_count,
            cached: true 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Query Have I Been Pwned API (k-anonymity model - only sends first 5 chars)
      try {
        const hibpResponse = await fetch(
          `https://api.pwnedpasswords.com/range/${prefix}`,
          {
            headers: {
              'User-Agent': 'JudgmentRecoveryPlatform-PasswordCheck',
            },
          }
        );

        if (!hibpResponse.ok) {
          console.error('HIBP API error:', hibpResponse.status);
          // On API error, allow the password but log it
          return new Response(
            JSON.stringify({ breached: false, count: 0, error: 'Unable to check password' }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const hibpText = await hibpResponse.text();
        const lines = hibpText.split('\n');
        
        let breachCount = 0;
        for (const line of lines) {
          const [hashSuffix, count] = line.split(':');
          if (hashSuffix.trim() === suffix) {
            breachCount = parseInt(count.trim(), 10);
            break;
          }
        }

        console.log(`HIBP result for hash: ${breachCount} breaches`);

        // Cache the result
        await supabaseAdmin
          .from('password_breach_cache')
          .upsert({
            hash_prefix: hash,
            breach_count: breachCount,
            checked_at: new Date().toISOString(),
          }, { onConflict: 'hash_prefix' });

        return new Response(
          JSON.stringify({ 
            breached: breachCount > 0, 
            count: breachCount,
            cached: false 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

      } catch (fetchError) {
        console.error('HIBP fetch error:', fetchError);
        return new Response(
          JSON.stringify({ breached: false, count: 0, error: 'Unable to check password' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (action === 'validate-strength') {
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      // Get password policy
      const { data: policyData } = await supabaseAdmin
        .from('security_settings')
        .select('setting_value')
        .eq('setting_key', 'password_policy')
        .single();

      const policy = policyData?.setting_value || {
        min_length: 8,
        require_uppercase: true,
        require_number: true,
        require_special: false,
      };

      const errors: string[] = [];
      
      if (password.length < policy.min_length) {
        errors.push(`Password must be at least ${policy.min_length} characters`);
      }
      if (policy.require_uppercase && !/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
      }
      if (policy.require_number && !/[0-9]/.test(password)) {
        errors.push('Password must contain at least one number');
      }
      if (policy.require_special && !/[^A-Za-z0-9]/.test(password)) {
        errors.push('Password must contain at least one special character');
      }

      return new Response(
        JSON.stringify({ 
          valid: errors.length === 0, 
          errors,
          policy 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Check-password error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
