import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, user_id } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Starting legal records search for case: ${case_id}`);

    // Get case data
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    const debtorName = caseData.debtor_name;
    const debtorState = caseData.judgment_state || caseData.debtor_state;
    const debtorCounty = caseData.debtor_county || caseData.judgment_county;
    
    let leadsFound = 0;

    // Get API keys from api_secrets table
    const { data: secrets } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID']);

    const googleApiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const googlePseId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;
    
    // NEIGHBORING STATES MAP for expanded searches
    const neighboringStates: Record<string, string[]> = {
      'WI': ['MI', 'MN', 'IL', 'IA'],
      'MI': ['WI', 'IN', 'OH', 'IL'],
      'IN': ['MI', 'IL', 'OH', 'KY'],
      'IL': ['WI', 'IN', 'MO', 'IA'],
      'MN': ['WI', 'ND', 'SD', 'IA'],
    };
    const neighbors = neighboringStates[debtorState] || [];
    
    if (googleApiKey && googlePseId) {
      // PHASE 1: NATIONWIDE queries (no state restriction) - bankruptcies are federal
      const nationwideQueries = [
        `"${debtorName}" bankruptcy filing`,
        `"${debtorName}" chapter 7 bankruptcy`,
        `"${debtorName}" chapter 13 bankruptcy`,
        `"${debtorName}" civil lawsuit`,
        `"${debtorName}" divorce`,
      ];
      
      // PHASE 2: NEIGHBORING STATE queries
      const neighboringQueries = neighbors.flatMap(neighborState => [
        `"${debtorName}" lawsuit ${neighborState}`,
        `"${debtorName}" court records ${neighborState}`,
        `"${debtorName}" eviction ${neighborState}`,
      ]);
      
      // PHASE 3: Known state queries
      const knownStateQueries = [
        `"${debtorName}" bankruptcy filing ${debtorState}`,
        `"${debtorName}" civil lawsuit ${debtorState}`,
        `"${debtorName}" divorce ${debtorCounty || ''} ${debtorState}`,
        `"${debtorName}" garnishment ${debtorState}`,
        `"${debtorName}" eviction ${debtorState}`,
        `"${debtorName}" tax lien ${debtorState}`,
      ];
      
      // Combine: nationwide first (bankruptcies are federal), neighbors, then known state
      const searchQueries = [...nationwideQueries, ...neighboringQueries, ...knownStateQueries];

      for (const query of searchQueries) {
        try {
          const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${googleApiKey}&cx=${googlePseId}&q=${encodeURIComponent(query)}`;
          const response = await fetch(searchUrl);
          
          if (response.ok) {
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
              for (const item of data.items.slice(0, 2)) {
                const title = item.title || '';
                const snippet = item.snippet || '';
                const link = item.link || '';
                
                // Determine case type
                let caseType = 'unknown';
                const lowerTitle = title.toLowerCase();
                const lowerSnippet = snippet.toLowerCase();
                
                if (lowerTitle.includes('bankruptcy') || lowerSnippet.includes('bankruptcy')) {
                  caseType = 'bankruptcy';
                } else if (lowerTitle.includes('divorce') || lowerSnippet.includes('divorce')) {
                  caseType = 'divorce';
                } else if (lowerTitle.includes('garnishment') || lowerSnippet.includes('garnishment')) {
                  caseType = 'garnishment';
                } else if (lowerTitle.includes('eviction') || lowerSnippet.includes('eviction')) {
                  caseType = 'eviction';
                } else if (lowerTitle.includes('tax lien') || lowerSnippet.includes('tax lien')) {
                  caseType = 'tax_lien';
                } else if (lowerTitle.includes('civil') || lowerSnippet.includes('lawsuit')) {
                  caseType = 'civil_suit';
                }
                
                // Check for duplicates
                const { data: existing } = await supabase
                  .from('debtor_intelligence_leads')
                  .select('id')
                  .eq('case_id', case_id)
                  .eq('lead_type', 'legal_history')
                  .eq('source_url', link)
                  .maybeSingle();
                
                if (!existing && caseType !== 'unknown') {
                  await supabase.from('debtor_intelligence_leads').insert({
                    case_id,
                    lead_type: 'legal_history',
                    source: 'google_pse',
                    source_url: link,
                    confidence_score: 0.5,
                    status: 'pending',
                    data: {
                      title,
                      snippet,
                      case_type: caseType,
                      search_query: query,
                      found_at: new Date().toISOString()
                    }
                  });
                  leadsFound++;
                }
              }
            }
          }
        } catch (err) {
          console.error('Google PSE legal search error:', err);
        }
      }
    }

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'IntelligenceSearch',
      description: `Legal records OSINT search completed. Found ${leadsFound} potential leads.`,
      performed_by: user_id,
      performed_at: new Date().toISOString()
    });

    console.log(`Legal search complete. Found ${leadsFound} leads.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leadsFound,
        message: `Found ${leadsFound} legal record leads`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Legal search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});