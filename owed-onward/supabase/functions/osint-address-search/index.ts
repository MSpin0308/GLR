import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AddressLead {
  address: string;
  city?: string;
  state?: string;
  address_type?: string;
  source: string;
  source_url?: string;
  confidence: number;
  reasoning: string;
}

// Neighboring states for geographic expansion
const NEIGHBORING_STATES: Record<string, string[]> = {
  'WI': ['MI', 'IN', 'IL', 'MN', 'IA'],
  'MI': ['WI', 'IN', 'OH', 'IL'],
  'IN': ['MI', 'IL', 'OH', 'KY', 'WI'],
  'IL': ['WI', 'IN', 'MO', 'IA', 'MI', 'KY'],
  'MN': ['WI', 'IA', 'ND', 'SD'],
  'OH': ['MI', 'IN', 'PA', 'WV', 'KY'],
  'IA': ['WI', 'IL', 'MN', 'MO', 'NE', 'SD'],
  'MO': ['IL', 'KY', 'TN', 'AR', 'KS', 'NE', 'IA'],
  'KY': ['IN', 'OH', 'WV', 'VA', 'TN', 'MO', 'IL'],
};

// Calculate data age in years
function calculateDataAge(dateStr: string | null): number {
  if (!dateStr) return 999; // Unknown = treat as very old
  const date = new Date(dateStr);
  const now = new Date();
  return (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24 * 365);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, user_id } = await req.json();
    
    if (!case_id) {
      throw new Error('case_id is required');
    }

    console.log(`Starting NATIONWIDE address search for case: ${case_id}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get case and debtor profile
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*, debtor_profiles(*)')
      .eq('id', case_id)
      .single();

    if (caseError) {
      console.error('Failed to fetch case:', caseError);
      throw new Error(`Failed to fetch case: ${caseError.message}`);
    }

    const debtor = caseData.debtor_name;
    const firstName = caseData.debtor_first_name;
    const lastName = caseData.debtor_last_name;
    const knownAddress = caseData.debtor_address_line1;
    const city = caseData.debtor_city;
    const state = caseData.debtor_state || caseData.judgment_state;
    const zip = caseData.debtor_zip_code;
    const profile = caseData.debtor_profiles;
    const spouseName = profile?.spouse_name || caseData.debtor_spouse_name;
    
    // Check data recency
    const addressVerifiedDate = caseData.address_last_verified_date;
    const dataAgeYears = calculateDataAge(addressVerifiedDate);
    const isStaleData = dataAgeYears > 2;

    console.log(`Debtor: ${debtor}, Known: ${city}, ${state}`);
    console.log(`Data age: ${dataAgeYears.toFixed(1)} years, Stale: ${isStaleData}`);

    const leads: AddressLead[] = [];
    const searchResults: { query: string; resultsCount: number; error?: string; searchType: string }[] = [];
    const searchesConducted: string[] = [];
    const searchesNotAvailable: string[] = [];

    // FIRST: Create verified lead from known case data if we have a complete address
    if (knownAddress && city && state) {
      const fullKnownAddress = `${knownAddress}, ${city}, ${state}${zip ? ` ${zip}` : ''}`;
      
      const { data: existingLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'address')
        .ilike('data->>address', `%${knownAddress}%`)
        .maybeSingle();

      if (!existingLead) {
        await supabase
          .from('debtor_intelligence_leads')
          .insert({
            case_id,
            lead_type: 'address',
            source: 'case_data',
            confidence_score: isStaleData ? 0.60 : 0.90,
            status: 'verified',
            data: {
              address: fullKnownAddress,
              city,
              state,
              address_type: 'known_from_judgment',
              reasoning: isStaleData 
                ? `Address from case submission (${dataAgeYears.toFixed(1)} years old - may be outdated)`
                : 'Address from original case submission/judgment',
            },
          });

        leads.push({
          address: fullKnownAddress,
          city,
          state,
          address_type: 'known_from_judgment',
          source: 'case_data',
          confidence: isStaleData ? 0.60 : 0.90,
          reasoning: isStaleData ? 'Address from case (stale)' : 'Address from case file',
        });
      }
    }

    // Get API keys
    const { data: secrets } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID', 'USPS_WEBTOOLS_USERID']);

    const apiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const engineId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;
    const uspsUserId = secrets?.find(s => s.secret_key === 'USPS_WEBTOOLS_USERID')?.secret_value;

    // Track what we couldn't search
    if (!uspsUserId) {
      searchesNotAvailable.push('USPS Address Forwarding (NCOA) - could confirm if debtor filed change of address');
    }

    if (!apiKey || !engineId) {
      console.warn('Google PSE API credentials not configured');
      searchResults.push({
        query: 'Google PSE',
        resultsCount: 0,
        error: 'API credentials not configured',
        searchType: 'nationwide'
      });
      searchesNotAvailable.push('Google Custom Search - web search for addresses');
    } else {
      // =========================================
      // PHASE 1: NATIONWIDE SEARCHES (no state restriction)
      // =========================================
      const nationwideQueries = [
        `"${debtor}" current address`,
        `"${debtor}" address`,
        `"${debtor}" moved`,
        `"${debtor}" relocate`,
      ];
      
      // Add first+last name variations for nationwide
      if (firstName && lastName) {
        nationwideQueries.push(`"${firstName} ${lastName}" address`);
        nationwideQueries.push(`"${lastName}, ${firstName}" address`);
      }

      searchesConducted.push(`Nationwide search for "${debtor}" (${nationwideQueries.length} queries)`);

      // =========================================
      // PHASE 2: NEIGHBORING STATE SEARCHES
      // =========================================
      const neighboringStates = NEIGHBORING_STATES[state?.toUpperCase()] || [];
      const neighboringQueries: string[] = [];
      
      for (const neighborState of neighboringStates) {
        neighboringQueries.push(`"${debtor}" ${neighborState}`);
        neighboringQueries.push(`"${debtor}" address ${neighborState}`);
      }

      if (neighboringStates.length > 0) {
        searchesConducted.push(`Neighboring states search: ${neighboringStates.join(', ')} (${neighboringQueries.length} queries)`);
      }

      // =========================================
      // PHASE 3: KNOWN STATE QUERIES (as refinement)
      // =========================================
      const knownStateQueries = [
        `"${debtor}" address ${city} ${state}`,
        `"${debtor}" ${city} ${state} resident`,
        `"${debtor}" property ${state}`,
      ];

      if (spouseName) {
        knownStateQueries.push(`"${spouseName}" address ${city} ${state}`);
      }

      searchesConducted.push(`Known state search: ${state} (${knownStateQueries.length} queries)`);

      // Combine all queries but prioritize differently based on data staleness
      let allQueries: { query: string; searchType: string }[];
      
      if (isStaleData) {
        // If data is stale, prioritize nationwide and neighboring state searches
        allQueries = [
          ...nationwideQueries.map(q => ({ query: q, searchType: 'nationwide' })),
          ...neighboringQueries.map(q => ({ query: q, searchType: 'neighboring' })),
          ...knownStateQueries.map(q => ({ query: q, searchType: 'known_state' })),
        ];
      } else {
        // If data is recent, still do nationwide but weight known state higher
        allQueries = [
          ...knownStateQueries.map(q => ({ query: q, searchType: 'known_state' })),
          ...nationwideQueries.slice(0, 3).map(q => ({ query: q, searchType: 'nationwide' })),
          ...neighboringQueries.slice(0, 4).map(q => ({ query: q, searchType: 'neighboring' })),
        ];
      }

      // Limit total queries to avoid API rate limits
      const queriesToRun = allQueries.slice(0, 12);
      
      console.log(`Running ${queriesToRun.length} queries (stale data: ${isStaleData})`);

      for (const { query, searchType } of queriesToRun) {
        try {
          console.log(`[${searchType}] Query: ${query}`);
          const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${encodeURIComponent(query)}&num=5`;
          const response = await fetch(searchUrl);
          const data = await response.json();

          if (data.error) {
            searchResults.push({ query, resultsCount: 0, error: data.error.message, searchType });
            continue;
          }

          const itemCount = data.items?.length || 0;
          searchResults.push({ query, resultsCount: itemCount, searchType });

          if (data.items && data.items.length > 0) {
            for (const item of data.items) {
              const snippet = item.snippet || '';
              const title = item.title || '';
              const combined = `${title} ${snippet}`;
              
              const aiPrompt = `Analyze this search result for address information about "${debtor}":

"${combined}"

Known address for reference: ${knownAddress || 'Unknown'}, ${city || 'Unknown'}, ${state || 'Unknown'}

Extract any addresses mentioned. Return a JSON object with:
{
  "address": "Full street address if found, or null",
  "city": "City name if found",
  "state": "State abbreviation if found",
  "address_type": "current/previous/property/business or null",
  "confidence": 0.0-1.0 based on how likely this is the correct person,
  "reasoning": "Why this is/isn't the right address"
}

Important: Do NOT assume the person is still in ${state}. They may have moved to ANY state.
Consider: name matches, timeline indicators, and any relocation mentions.`;

              const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: 'google/gemini-2.5-flash',
                  messages: [
                    { role: 'system', content: 'You are an expert at extracting address information from text. Return only valid JSON.' },
                    { role: 'user', content: aiPrompt }
                  ],
                  temperature: 0.3,
                }),
              });

              const aiData = await aiResponse.json();
              const content = aiData.choices[0]?.message?.content;
              
              if (content) {
                try {
                  let cleanContent = content.trim();
                  if (cleanContent.startsWith('```json')) cleanContent = cleanContent.slice(7);
                  if (cleanContent.startsWith('```')) cleanContent = cleanContent.slice(3);
                  if (cleanContent.endsWith('```')) cleanContent = cleanContent.slice(0, -3);
                  
                  const extracted = JSON.parse(cleanContent.trim());
                  if (extracted.address && extracted.confidence > 0.4) {
                    // Check if this is a duplicate of known address
                    const isDuplicate = knownAddress && extracted.address.toLowerCase().includes(knownAddress.toLowerCase());
                    if (!isDuplicate) {
                      leads.push({
                        address: extracted.address,
                        city: extracted.city,
                        state: extracted.state,
                        address_type: extracted.address_type,
                        source: `osint_google_${searchType}`,
                        source_url: item.link,
                        confidence: extracted.confidence,
                        reasoning: extracted.reasoning + ` [${searchType} search]`,
                      });
                    }
                  }
                } catch (e) {
                  console.error('Failed to parse AI response:', e);
                }
              }
            }
          }
        } catch (error) {
          console.error(`Search failed for query "${query}":`, error);
          searchResults.push({ query, resultsCount: 0, error: String(error), searchType });
        }
      }

      // Property records search for known state
      try {
        const propertyQuery = `site:${state?.toLowerCase()}.gov "${debtor}" property owner`;
        const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${encodeURIComponent(propertyQuery)}&num=3`;
        const response = await fetch(searchUrl);
        const data = await response.json();

        searchResults.push({ query: propertyQuery, resultsCount: data.items?.length || 0, searchType: 'property' });

        if (data.items && data.items.length > 0) {
          for (const item of data.items) {
            leads.push({
              address: 'Property Record Found',
              state: state,
              address_type: 'property',
              source: 'osint_property_records',
              source_url: item.link,
              confidence: 0.70,
              reasoning: `Found property record for ${debtor} in ${state}`,
            });
          }
        }
      } catch (error) {
        console.error('Property search failed:', error);
      }
    }

    // Deduplicate and reconcile leads
    const newLeads = leads.filter(l => l.source !== 'case_data');
    const uniqueLeads: AddressLead[] = [];
    
    for (const lead of newLeads) {
      const exists = uniqueLeads.some(ul => 
        ul.address.toLowerCase().includes(lead.address.toLowerCase().slice(0, 20)) ||
        lead.address.toLowerCase().includes(ul.address.toLowerCase().slice(0, 20))
      );
      if (!exists) {
        uniqueLeads.push(lead);
      }
    }

    // Save leads to database
    for (const lead of uniqueLeads) {
      const { error: insertError } = await supabase
        .from('debtor_intelligence_leads')
        .insert({
          case_id,
          lead_type: 'address',
          source: lead.source,
          source_url: lead.source_url,
          confidence_score: lead.confidence,
          status: 'pending',
          data: {
            address: lead.address,
            city: lead.city,
            state: lead.state,
            address_type: lead.address_type,
            reasoning: lead.reasoning,
          },
        });

      if (insertError) {
        console.error('Failed to save lead:', insertError);
      }
    }

    // Calculate cost with cost_catalog_id
    let actualCost = 0.02;
    let catalogId = null;
    const { data: costConfig } = await supabase
      .from('cost_catalog')
      .select('id, default_amount_cents')
      .eq('name', 'OSINT Address Search')
      .single();
    
    if (costConfig) {
      actualCost = (costConfig.default_amount_cents || 2) / 100;
      catalogId = costConfig.id;
    }

    // Log research with cost_catalog_id
    await supabase
      .from('debtor_research_log')
      .insert({
        case_id,
        research_type: 'osint_address',
        performed_by: user_id || null,
        cost_dollars: actualCost,
        billable_to: 'non_billable',
        billed_amount: actualCost,
        results_summary: `NATIONWIDE search: Found ${leads.length} leads (${uniqueLeads.length} new). Data age: ${dataAgeYears.toFixed(1)} years.`,
        search_params: { 
          debtor, city, state, 
          data_age_years: dataAgeYears,
          is_stale: isStaleData,
          searches_conducted: searchesConducted,
          searches_not_available: searchesNotAvailable,
          queries_run: searchResults 
        },
        cost_catalog_id: catalogId,
      });

    // Log activity
    await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'research',
        description: `AI Address Search (NATIONWIDE): Found ${uniqueLeads.length} new addresses across ${searchResults.filter(r => r.resultsCount > 0).length} queries. Data was ${isStaleData ? 'STALE' : 'recent'} (${dataAgeYears.toFixed(1)} yrs).`,
        performed_by: user_id || null,
        internal_only: false,
      });

    console.log(`Address search complete. Found ${leads.length} total leads, ${uniqueLeads.length} new.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leads.length,
        new_leads: uniqueLeads.length,
        leads: leads.map(l => ({ 
          address: l.address, 
          city: l.city,
          state: l.state,
          confidence: l.confidence, 
          source: l.source 
        })),
        cost: { actual: actualCost, billed: actualCost },
        data_quality: {
          data_age_years: dataAgeYears,
          is_stale: isStaleData,
          recommendation: isStaleData ? 'Address data is stale. Consider Tier 2 skip-trace for current address.' : 'Address data is recent.'
        },
        search_summary: {
          searches_conducted: searchesConducted,
          searches_not_available: searchesNotAvailable,
          queries_run: searchResults.length,
          total_results: searchResults.reduce((sum, r) => sum + r.resultsCount, 0),
          by_type: {
            nationwide: searchResults.filter(r => r.searchType === 'nationwide').length,
            neighboring: searchResults.filter(r => r.searchType === 'neighboring').length,
            known_state: searchResults.filter(r => r.searchType === 'known_state').length,
          },
          details: searchResults
        },
        tier2_recommendation: isStaleData && uniqueLeads.length < 2 
          ? 'Data is stale with few results. Tier 2 skip-trace (Tracers.com) recommended.'
          : null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in osint-address-search:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        details: 'Check edge function logs for more information'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
