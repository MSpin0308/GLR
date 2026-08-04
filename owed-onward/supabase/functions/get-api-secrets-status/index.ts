import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get all configured secrets (just keys and timestamps, not values for security)
    const { data: secrets, error } = await supabase
      .from('api_secrets')
      .select('secret_key, updated_at');

    if (error) {
      console.error('Failed to fetch api_secrets:', error);
      throw error;
    }

    // Build status map: key -> { configured: boolean, lastUpdated: string | null }
    const status: Record<string, { configured: boolean; lastUpdated: string | null }> = {};
    
    for (const secret of secrets || []) {
      status[secret.secret_key] = {
        configured: true,
        lastUpdated: secret.updated_at,
      };
    }

    // Check Tracers-specific settings
    const tracersEnabled = secrets?.find(s => s.secret_key === 'TRACERS_ENABLED');
    const tracersEnv = secrets?.find(s => s.secret_key === 'TRACERS_ENVIRONMENT');
    const tracersBaseUrl = secrets?.find(s => s.secret_key === 'TRACERS_BASE_URL');

    // Also get actual values for Tracers config (not sensitive API keys)
    const { data: tracersConfig } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['TRACERS_ENABLED', 'TRACERS_ENVIRONMENT', 'TRACERS_BASE_URL']);

    const tracersSettings = {
      enabled: tracersConfig?.find(s => s.secret_key === 'TRACERS_ENABLED')?.secret_value === 'true',
      environment: tracersConfig?.find(s => s.secret_key === 'TRACERS_ENVIRONMENT')?.secret_value || 'sandbox',
      baseUrl: tracersConfig?.find(s => s.secret_key === 'TRACERS_BASE_URL')?.secret_value || 'https://api.tracers.com',
    };

    console.log(`Found ${secrets?.length || 0} configured API secrets`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        status,
        tracersSettings,
        configuredCount: secrets?.length || 0 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in get-api-secrets-status:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
