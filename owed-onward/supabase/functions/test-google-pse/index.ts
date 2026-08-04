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
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch Google PSE credentials from api_secrets
    const { data: secrets, error: secretsError } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID']);

    if (secretsError) {
      console.error('Error fetching secrets:', secretsError);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Failed to fetch API credentials',
          details: secretsError.message 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const googleApiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const searchEngineId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;

    console.log('API Key exists:', !!googleApiKey);
    console.log('Engine ID exists:', !!searchEngineId);
    console.log('API Key format:', googleApiKey?.substring(0, 5) + '...');
    console.log('Engine ID format:', searchEngineId?.substring(0, 10) + '...');

    if (!googleApiKey || !searchEngineId) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Google PSE credentials not configured',
          hasApiKey: !!googleApiKey,
          hasEngineId: !!searchEngineId
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Make a test search
    const testQuery = 'test search';
    const url = new URL('https://www.googleapis.com/customsearch/v1');
    url.searchParams.set('key', googleApiKey);
    url.searchParams.set('cx', searchEngineId);
    url.searchParams.set('q', testQuery);
    url.searchParams.set('num', '1'); // Only get 1 result for testing

    console.log('Making test API call...');
    const response = await fetch(url.toString());
    const responseText = await response.text();
    
    console.log('Response status:', response.status);
    console.log('Response:', responseText.substring(0, 200));

    if (!response.ok) {
      let errorMessage = 'Unknown error';
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.error?.message || JSON.stringify(errorData);
      } catch {
        errorMessage = responseText;
      }

      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Google PSE API error',
          status: response.status,
          details: errorMessage,
          hint: response.status === 400 
            ? 'Check that your Engine ID format is correct (should contain colons)' 
            : response.status === 403
            ? 'Check that your API Key is correct and has Custom Search API enabled'
            : 'Unknown error - check the details'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = JSON.parse(responseText);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Google PSE API is working correctly!',
        searchInfo: data.searchInformation,
        resultCount: data.items?.length || 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Test error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
