import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotarizationRequest {
  document_id: string;
  case_id: string;
  signer_email: string;
  signer_name: string;
}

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

    // Get notarization settings
    const { data: settings, error: settingsError } = await supabaseAdmin
      .from('system_settings')
      .select('setting_value')
      .eq('setting_key', 'notarization_method')
      .single();

    if (settingsError) {
      console.error('Error fetching settings:', settingsError);
      throw new Error('Failed to fetch notarization settings');
    }

    const notarizationMethod = settings?.setting_value as any;
    
    // If manual method, return early
    if (!notarizationMethod?.proof_api_enabled) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Manual notarization method is active. Use /admin/notarization-queue instead.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Parse request body
    const requestData: NotarizationRequest = await req.json();
    console.log('Notarization request:', requestData);

    // Get Proof.com API key from settings
    const proofApiKey = notarizationMethod?.proof_api_key;
    if (!proofApiKey) {
      throw new Error('Proof.com API key not configured in system settings');
    }

    // Get document details
    const { data: document, error: docError } = await supabaseAdmin
      .from('documents')
      .select('*, case:cases(case_number, debtor_name, creditor_id)')
      .eq('id', requestData.document_id)
      .single();

    if (docError) throw docError;

    // TODO: Integrate with Proof.com API
    // This is a stub implementation. Replace with actual Proof.com API calls:
    // 1. Create notarization session on Proof.com
    // 2. Upload document to Proof.com
    // 3. Send invitation to signer
    // 4. Set up webhook for completion notification

    console.log('Would call Proof.com API here with:', {
      api_key: '***',
      document_id: requestData.document_id,
      signer: requestData.signer_email,
    });

    // For now, just update document status to indicate API request sent
    const { error: updateError } = await supabaseAdmin
      .from('documents')
      .update({
        notary_status: 'pending',
        notary_meta: {
          method: 'proof_api',
          requested_at: new Date().toISOString(),
          signer_email: requestData.signer_email,
          signer_name: requestData.signer_name,
          proof_session_id: 'stub-' + Date.now(), // Replace with actual Proof.com session ID
        },
      })
      .eq('id', requestData.document_id);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Notarization request sent to Proof.com (stub implementation)',
        proof_session_id: 'stub-' + Date.now(),
        signer_url: 'https://proof.com/sign/stub-session', // Replace with actual signer URL from Proof.com
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error requesting notarization:', error);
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
