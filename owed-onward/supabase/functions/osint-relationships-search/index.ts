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

    console.log(`Starting relationships search for case: ${case_id}`);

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
    const debtorCity = caseData.debtor_city;
    const debtorState = caseData.judgment_state || caseData.debtor_state;
    const spouseName = caseData.debtor_spouse_name;
    
    // Extract Ultimate Questionnaire relationship fields
    const exSpouseName = caseData.debtor_ex_spouse_name;
    const parentsNames = caseData.debtor_parents_names;
    const adultChildren = caseData.debtor_adult_children;
    const roommates = caseData.debtor_roommates;
    const loanCosigners = caseData.loan_cosigners;
    const propertyCoowners = caseData.property_coowners;
    const knownAssociates = caseData.debtor_known_associates;
    
    console.log(`Enhanced relationship data: Spouse: ${spouseName}, Ex: ${exSpouseName}, Parents: ${parentsNames}`);
    
    let leadsFound = 0;
    
    // Create leads from all client-provided relationship data
    const relationships = [
      { name: spouseName, type: 'spouse', confidence: 0.9 },
      { name: exSpouseName, type: 'ex_spouse', confidence: 0.85 },
      { name: parentsNames, type: 'parents', confidence: 0.85 },
      { name: adultChildren, type: 'adult_children', confidence: 0.85 },
      { name: roommates, type: 'roommates', confidence: 0.75 },
      { name: loanCosigners, type: 'loan_cosigner', confidence: 0.9 },
      { name: propertyCoowners, type: 'property_coowner', confidence: 0.95 },
      { name: knownAssociates, type: 'associate', confidence: 0.7 },
    ].filter(r => r.name && r.name.trim());
    
    for (const rel of relationships) {
      const { data: existingRel } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .in('lead_type', ['family', 'relative', 'associate'])
        .eq('source', 'client_questionnaire')
        .ilike('data->>relationship_type', rel.type)
        .maybeSingle();

      if (!existingRel) {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: rel.type.includes('associate') || rel.type.includes('coowner') || rel.type.includes('cosigner') ? 'associate' : 'family',
          source: 'client_questionnaire',
          confidence_score: rel.confidence,
          status: 'pending',
          data: {
            name: rel.name,
            relationship_type: rel.type,
            source_note: 'Provided by client in case submission - requires verification',
            found_at: new Date().toISOString()
          }
        });
        leadsFound++;
        console.log(`Created ${rel.type} relationship lead from client questionnaire`);
      }
    }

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
      // PHASE 1: NATIONWIDE queries (no state restriction)
      const nationwideQueries = [
        `"${debtorName}" spouse`,
        `"${debtorName}" wife`,
        `"${debtorName}" husband`,
        `"${debtorName}" family`,
        `"${debtorName}" business partner`,
      ];
      
      // PHASE 2: NEIGHBORING STATE queries
      const neighboringQueries = neighbors.flatMap(neighborState => [
        `"${debtorName}" family ${neighborState}`,
        `"${debtorName}" spouse ${neighborState}`,
      ]);
      
      // PHASE 3: Known state queries
      const knownStateQueries = [
        `"${debtorName}" spouse ${debtorCity || ''} ${debtorState}`,
        `"${debtorName}" family ${debtorCity || ''} ${debtorState}`,
        `"${debtorName}" business partner ${debtorState}`,
      ];
      
      // Combine: nationwide first, neighbors, then known state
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
                
                // Determine relationship type
                let relType = 'associate';
                const lower = (title + ' ' + snippet).toLowerCase();
                
                if (lower.includes('spouse') || lower.includes('wife') || lower.includes('husband')) {
                  relType = 'spouse';
                } else if (lower.includes('business partner') || lower.includes('partner')) {
                  relType = 'business_partner';
                } else if (lower.includes('family') || lower.includes('relative')) {
                  relType = 'relative';
                }
                
                // Check for duplicates
                const { data: existing } = await supabase
                  .from('debtor_intelligence_leads')
                  .select('id')
                  .eq('case_id', case_id)
                  .in('lead_type', ['family', 'relative', 'associate', 'spouse'])
                  .eq('source_url', link)
                  .maybeSingle();
                
                if (!existing) {
                  await supabase.from('debtor_intelligence_leads').insert({
                    case_id,
                    lead_type: 'family',
                    source: 'google_pse',
                    source_url: link,
                    confidence_score: 0.4,
                    status: 'pending',
                    data: {
                      title,
                      snippet,
                      relationship_type: relType,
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
          console.error('Google PSE relationships search error:', err);
        }
      }
    }

    // Cross-reference with social media leads for relationship mentions
    const { data: socialLeads } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id)
      .eq('lead_type', 'social_profile');

    if (socialLeads) {
      for (const lead of socialLeads) {
        const data = lead.data as any;
        if (data?.relationship_status && data.relationship_status !== 'unknown') {
          // Could infer spouse from relationship status
          console.log(`Social profile indicates relationship status: ${data.relationship_status}`);
        }
      }
    }

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'IntelligenceSearch',
      description: `Relationships OSINT search completed. Found ${leadsFound} potential leads.`,
      performed_by: user_id,
      performed_at: new Date().toISOString()
    });

    console.log(`Relationships search complete. Found ${leadsFound} leads.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leadsFound,
        message: `Found ${leadsFound} relationship leads`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Relationships search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});