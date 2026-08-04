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
    const { action, userId } = await req.json();

    console.log(`Validate-admin-ip action: ${action}`);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get client IP
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                      req.headers.get('cf-connecting-ip') || 
                      'unknown';

    if (action === 'check') {
      // Check if IP allowlist is enabled
      const { data: settingData } = await supabaseAdmin
        .from('security_settings')
        .select('setting_value')
        .eq('setting_key', 'ip_allowlist_enabled')
        .single();

      const allowlistEnabled = settingData?.setting_value?.enabled || false;

      if (!allowlistEnabled) {
        console.log('IP allowlist is disabled, allowing access');
        return new Response(
          JSON.stringify({ allowed: true, reason: 'allowlist_disabled' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if there are any IPs in the allowlist
      const { data: allowlistData, error: countError } = await supabaseAdmin
        .from('ip_allowlist')
        .select('id')
        .eq('is_active', true)
        .limit(1);

      if (countError || !allowlistData || allowlistData.length === 0) {
        console.log('No active IPs in allowlist, allowing access');
        return new Response(
          JSON.stringify({ allowed: true, reason: 'empty_allowlist' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if IP is in the allowlist
      const { data: ipData } = await supabaseAdmin
        .from('ip_allowlist')
        .select('id, description')
        .eq('ip_address', ipAddress)
        .eq('is_active', true)
        .single();

      if (ipData) {
        console.log(`IP ${ipAddress} is in allowlist: ${ipData.description || 'No description'}`);
        return new Response(
          JSON.stringify({ allowed: true, reason: 'ip_allowed', ip: ipAddress }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // IP not in allowlist - log security alert
      await supabaseAdmin.from('security_alerts').insert({
        alert_type: 'blocked_ip_access',
        severity: 'high',
        title: 'Admin Access Blocked - IP Not Allowed',
        description: `Access attempt from IP ${ipAddress} was blocked`,
        user_id: userId || null,
        ip_address: ipAddress,
        metadata: {
          user_agent: req.headers.get('user-agent'),
          attempted_at: new Date().toISOString(),
        },
      });

      console.log(`IP ${ipAddress} blocked - not in allowlist`);

      return new Response(
        JSON.stringify({ 
          allowed: false, 
          reason: 'ip_not_allowed', 
          ip: ipAddress,
          message: 'Your IP address is not authorized for admin access. Contact your administrator.'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'add') {
      const { ip, description } = await req.json();

      // Validate IP format
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
      if (!ipRegex.test(ip)) {
        return new Response(
          JSON.stringify({ error: 'Invalid IP address format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { error: insertError } = await supabaseAdmin
        .from('ip_allowlist')
        .insert({
          ip_address: ip,
          description,
          created_by: userId,
        });

      if (insertError) {
        if (insertError.code === '23505') {
          return new Response(
            JSON.stringify({ error: 'IP address already in allowlist' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        throw insertError;
      }

      console.log(`IP ${ip} added to allowlist`);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'remove') {
      const { ipId } = await req.json();

      const { error: deleteError } = await supabaseAdmin
        .from('ip_allowlist')
        .delete()
        .eq('id', ipId);

      if (deleteError) {
        throw deleteError;
      }

      console.log(`IP ${ipId} removed from allowlist`);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'toggle-enabled') {
      const { enabled } = await req.json();

      const { error: updateError } = await supabaseAdmin
        .from('security_settings')
        .update({ 
          setting_value: { enabled },
          updated_at: new Date().toISOString(),
          updated_by: userId,
        })
        .eq('setting_key', 'ip_allowlist_enabled');

      if (updateError) {
        throw updateError;
      }

      console.log(`IP allowlist ${enabled ? 'enabled' : 'disabled'}`);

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
    console.error('Validate-admin-ip error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
