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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check if user is admin
    const { data: userRole } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (userRole?.role !== 'admin') {
      throw new Error('Only admins can update API secrets');
    }

    const { key, value } = await req.json();

    if (!key || !value) {
      throw new Error('Key and value are required');
    }

    // Use Supabase CLI to set the secret
    // Note: In production, this would use the Supabase Management API
    // For now, we'll store it in a secure table
    const { error: upsertError } = await supabase
      .from('api_secrets')
      .upsert({
        secret_key: key,
        secret_value: value,
        updated_at: new Date().toISOString(),
        updated_by: user.id
      }, {
        onConflict: 'secret_key'
      });

    if (upsertError) {
      console.error('Error storing secret:', upsertError);
      throw new Error('Failed to store secret');
    }

    return new Response(
      JSON.stringify({ success: true, message: 'API key saved successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in update-api-secret:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
