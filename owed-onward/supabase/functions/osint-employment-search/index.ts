import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmployerLead {
  employer_name: string;
  employer_city?: string;
  employer_state?: string;
  address?: string;
  job_title?: string;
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
};

// Common nickname mappings
const NICKNAME_MAP: Record<string, string[]> = {
  'william': ['will', 'bill', 'billy', 'willy', 'liam'],
  'robert': ['rob', 'bob', 'bobby', 'robbie'],
  'richard': ['rick', 'rich', 'dick', 'ricky'],
  'james': ['jim', 'jimmy', 'jamie'],
  'john': ['jack', 'johnny', 'jon'],
  'michael': ['mike', 'mikey', 'mick'],
  'david': ['dave', 'davey'],
  'joseph': ['joe', 'joey'],
  'thomas': ['tom', 'tommy'],
  'charles': ['charlie', 'chuck', 'chip'],
  'christopher': ['chris', 'topher'],
  'daniel': ['dan', 'danny'],
  'matthew': ['matt', 'matty'],
  'anthony': ['tony', 'ant'],
  'steven': ['steve', 'stevie'],
  'stephen': ['steve', 'stevie'],
  'andrew': ['andy', 'drew'],
  'joshua': ['josh'],
  'kenneth': ['ken', 'kenny'],
  'kevin': ['kev'],
  'brian': ['bri'],
  'edward': ['ed', 'eddie', 'ted', 'teddy'],
  'ronald': ['ron', 'ronnie'],
  'timothy': ['tim', 'timmy'],
  'jason': ['jay', 'jase'],
  'jeffrey': ['jeff', 'geoff'],
  'nicholas': ['nick', 'nicky', 'nico'],
  'benjamin': ['ben', 'benny', 'benji'],
  'samuel': ['sam', 'sammy'],
  'gregory': ['greg', 'gregg'],
  'alexander': ['alex', 'xander'],
  'patrick': ['pat', 'paddy'],
  'elizabeth': ['liz', 'lizzy', 'beth', 'betty', 'eliza'],
  'jennifer': ['jen', 'jenny', 'jenna'],
  'susan': ['sue', 'susie', 'suzy'],
  'jessica': ['jess', 'jessie'],
  'margaret': ['meg', 'maggie', 'marge', 'peggy'],
  'kimberly': ['kim', 'kimmy'],
  'michelle': ['shelly', 'micki', 'chelle'],
  'amanda': ['mandy', 'amy'],
  'melissa': ['missy', 'mel'],
  'deborah': ['deb', 'debbie'],
  'stephanie': ['steph', 'stephie'],
  'rebecca': ['becca', 'becky'],
  'katherine': ['kathy', 'kate', 'katie', 'kay'],
  'catherine': ['cathy', 'kate', 'katie', 'cat'],
  'christine': ['chris', 'christy', 'chrissy', 'tina'],
  'samantha': ['sam', 'sammy'],
};

function parseFullName(fullName: string): { first: string; middle: string | null; last: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return { first: parts[0], middle: null, last: '' };
  } else if (parts.length === 2) {
    return { first: parts[0], middle: null, last: parts[1] };
  } else {
    return { 
      first: parts[0], 
      middle: parts.slice(1, -1).join(' '), 
      last: parts[parts.length - 1] 
    };
  }
}

function getNameVariations(firstName: string): string[] {
  const lowerFirst = firstName.toLowerCase();
  const variations = new Set<string>([firstName]);
  
  for (const [fullName, nicknames] of Object.entries(NICKNAME_MAP)) {
    if (nicknames.includes(lowerFirst)) {
      variations.add(fullName.charAt(0).toUpperCase() + fullName.slice(1));
      nicknames.forEach(n => variations.add(n.charAt(0).toUpperCase() + n.slice(1)));
    }
    if (lowerFirst === fullName) {
      nicknames.forEach(n => variations.add(n.charAt(0).toUpperCase() + n.slice(1)));
    }
  }
  
  return Array.from(variations);
}

function calculateDataAge(dateStr: string | null): number {
  if (!dateStr) return 999;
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

    console.log(`Starting NATIONWIDE employment search for case: ${case_id}`);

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
      throw new Error(`Failed to fetch case: ${caseError.message}`);
    }

    const debtor = caseData.debtor_name;
    const city = caseData.debtor_city;
    const state = caseData.debtor_state || caseData.judgment_state;
    const profile = caseData.debtor_profiles;
    const spouseName = profile?.spouse_name || caseData.debtor_spouse_name;
    
    // Extract questionnaire employment fields
    const knownEmployer = caseData.employer_name;
    const industry = caseData.debtor_industry;
    const certifications = caseData.debtor_certifications;
    const workLocations = caseData.debtor_work_locations;
    const isGigWorker = caseData.is_gig_worker;

    // Check data recency
    const employmentVerifiedDate = caseData.employment_last_verified_date;
    const dataAgeYears = calculateDataAge(employmentVerifiedDate);
    const isStaleData = dataAgeYears > 2;

    console.log(`Debtor: ${debtor}, Known Employer: ${knownEmployer}, State: ${state}`);
    console.log(`Data age: ${dataAgeYears.toFixed(1)} years, Stale: ${isStaleData}`);

    // Get API keys
    const { data: secrets } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID']);

    const apiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const engineId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;

    const leads: EmployerLead[] = [];
    const searchResults: { query: string; resultsCount: number; error?: string; searchType: string }[] = [];
    const searchesConducted: string[] = [];
    const searchesNotAvailable: string[] = [];

    // Track what we couldn't search
    searchesNotAvailable.push('The Work Number (premium) - would provide verified employment with income');
    searchesNotAvailable.push('State unemployment records - not accessible via OSINT');

    if (!apiKey || !engineId) {
      console.warn('Google PSE API credentials not configured');
      searchesNotAvailable.push('Google Custom Search - web search for employers');
    } else {
      const { first, last } = parseFullName(debtor);
      const nameVariations = getNameVariations(first);

      // =========================================
      // PHASE 1: NATIONWIDE SEARCHES (no state restriction)
      // =========================================
      const nationwideQueries: { query: string; searchType: string }[] = [];
      
      // Core nationwide queries
      nationwideQueries.push({ query: `"${debtor}" employer`, searchType: 'nationwide' });
      nationwideQueries.push({ query: `"${debtor}" works at`, searchType: 'nationwide' });
      nationwideQueries.push({ query: `"${debtor}" LinkedIn`, searchType: 'nationwide' });
      nationwideQueries.push({ query: `"${debtor}" employee`, searchType: 'nationwide' });
      
      // Name variations for nationwide
      for (const variant of nameVariations.slice(0, 2)) {
        const fullVariant = `${variant} ${last}`;
        if (fullVariant.toLowerCase() !== debtor.toLowerCase()) {
          nationwideQueries.push({ query: `"${fullVariant}" employer`, searchType: 'nationwide' });
        }
      }

      searchesConducted.push(`Nationwide employer search (${nationwideQueries.length} queries)`);

      // =========================================
      // PHASE 2: NEIGHBORING STATE SEARCHES
      // =========================================
      const neighboringStates = NEIGHBORING_STATES[state?.toUpperCase()] || [];
      const neighboringQueries: { query: string; searchType: string }[] = [];
      
      for (const neighborState of neighboringStates) {
        neighboringQueries.push({ query: `"${debtor}" employer ${neighborState}`, searchType: 'neighboring' });
        neighboringQueries.push({ query: `"${debtor}" works ${neighborState}`, searchType: 'neighboring' });
      }

      if (neighboringStates.length > 0) {
        searchesConducted.push(`Neighboring states search: ${neighboringStates.join(', ')} (${neighboringQueries.length} queries)`);
      }

      // =========================================
      // PHASE 3: KNOWN STATE + QUESTIONNAIRE QUERIES
      // =========================================
      const knownStateQueries: { query: string; searchType: string }[] = [];
      
      knownStateQueries.push({ query: `"${debtor}" employer ${city || ''} ${state}`.trim(), searchType: 'known_state' });
      knownStateQueries.push({ query: `"${debtor}" works at ${state}`, searchType: 'known_state' });
      
      // Spouse cross-reference
      if (spouseName) {
        knownStateQueries.push({ query: `"${spouseName}" employer ${state}`, searchType: 'spouse' });
      }
      
      // Industry-specific queries
      if (industry) {
        knownStateQueries.push({ query: `"${debtor}" ${industry}`, searchType: 'industry' });
        searchesConducted.push(`Industry-specific search: ${industry}`);
      }
      
      // Certification-based queries
      if (certifications) {
        const certs = certifications.split(',').map((c: string) => c.trim()).slice(0, 2);
        for (const cert of certs) {
          knownStateQueries.push({ query: `"${debtor}" ${cert}`, searchType: 'certification' });
        }
        searchesConducted.push(`Certification search: ${certs.join(', ')}`);
      }
      
      // Known employer verification
      if (knownEmployer) {
        knownStateQueries.push({ query: `"${debtor}" "${knownEmployer}"`, searchType: 'known_employer' });
        searchesConducted.push(`Known employer verification: ${knownEmployer}`);
      }
      
      // Gig worker queries
      if (isGigWorker) {
        knownStateQueries.push({ query: `"${debtor}" uber driver`, searchType: 'gig' });
        knownStateQueries.push({ query: `"${debtor}" doordash instacart`, searchType: 'gig' });
        searchesConducted.push('Gig worker platform search');
      }

      searchesConducted.push(`Known state search: ${state} (${knownStateQueries.length} queries)`);

      // Combine all queries - prioritize based on data staleness
      let allQueries: { query: string; searchType: string }[];
      
      if (isStaleData) {
        // Prioritize nationwide and neighboring when data is stale
        allQueries = [
          ...nationwideQueries,
          ...neighboringQueries,
          ...knownStateQueries,
        ];
      } else {
        // Known state first when data is recent
        allQueries = [
          ...knownStateQueries,
          ...nationwideQueries.slice(0, 4),
          ...neighboringQueries.slice(0, 4),
        ];
      }

      // Limit queries
      const queriesToRun = allQueries.slice(0, 15);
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
              
              const aiPrompt = `Analyze this search result for employment information about "${debtor}" (may appear as: ${nameVariations.join(', ')}):

"${combined}"

Known state for reference: ${state}
Known employer (if any): ${knownEmployer || 'Unknown'}

Extract any employer names, job titles, or work locations mentioned. Return a JSON object with:
{
  "employer_name": "Company name if found, or null",
  "employer_city": "City where employer is located if mentioned",
  "employer_state": "State where employer is located if mentioned",
  "job_title": "Job title if found, or null",
  "confidence": 0.0-1.0 based on how certain the information is about this person,
  "reasoning": "Brief explanation of why this is/isn't the right person"
}

Important: Do NOT assume the person works in ${state}. They may have relocated and work ANYWHERE.
Look for location indicators in the text.`;

              const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: 'google/gemini-2.5-flash',
                  messages: [
                    { role: 'system', content: 'You are an expert at extracting employment information from text. Return only valid JSON.' },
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
                  if (extracted.employer_name && extracted.confidence > 0.4) {
                    // Deduplicate
                    const existingLead = leads.find(l => 
                      l.employer_name.toLowerCase() === extracted.employer_name.toLowerCase()
                    );
                    
                    if (!existingLead || extracted.confidence > existingLead.confidence) {
                      if (existingLead) {
                        leads.splice(leads.indexOf(existingLead), 1);
                      }
                      
                      leads.push({
                        employer_name: extracted.employer_name,
                        employer_city: extracted.employer_city,
                        employer_state: extracted.employer_state,
                        job_title: extracted.job_title,
                        source: `osint_google_${searchType}`,
                        source_url: item.link,
                        confidence: extracted.confidence,
                        reasoning: extracted.reasoning + ` [${searchType} search]`,
                      });

                      // EMPLOYMENT-TO-LOCATION CROSS-REFERENCE
                      // If employer is in a different state than known, this is a relocation indicator!
                      if (extracted.employer_state && 
                          state && 
                          extracted.employer_state.toUpperCase() !== state.toUpperCase()) {
                        console.log(`RELOCATION INDICATOR: Employer ${extracted.employer_name} is in ${extracted.employer_state}, not ${state}`);
                        
                        // Create an address lead based on employer location
                        await supabase
                          .from('debtor_intelligence_leads')
                          .insert({
                            case_id,
                            lead_type: 'address',
                            source: 'osint_employment_cross_ref',
                            confidence_score: extracted.confidence * 0.8,
                            status: 'pending',
                            data: {
                              address: `Near ${extracted.employer_name}`,
                              city: extracted.employer_city,
                              state: extracted.employer_state,
                              address_type: 'employment_inferred',
                              reasoning: `Employer ${extracted.employer_name} located in ${extracted.employer_state} - debtor likely relocated from ${state}`,
                            },
                          });
                      }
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

      // State licensing board searches
      const stateLicensingQueries = getStateLicensingQueries(state, debtor);
      for (const query of stateLicensingQueries) {
        try {
          const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${encodeURIComponent(query)}&num=3`;
          const response = await fetch(searchUrl);
          const data = await response.json();

          searchResults.push({ query, resultsCount: data.items?.length || 0, searchType: 'licensing' });

          if (data.items && data.items.length > 0) {
            const existingLicense = leads.find(l => l.source === 'osint_state_licensing');
            if (!existingLicense) {
              leads.push({
                employer_name: 'State Licensed Professional',
                employer_state: state,
                job_title: `Licensed in ${state}`,
                source: 'osint_state_licensing',
                source_url: data.items[0].link,
                confidence: 0.75,
                reasoning: `Found professional license record for ${debtor}`,
              });
            }
          }
        } catch (error) {
          console.error('Licensing search failed:', error);
        }
      }
    }

    // Save leads to database
    for (const lead of leads) {
      const { data: existingLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id, confidence_score')
        .eq('case_id', case_id)
        .eq('lead_type', 'employment')
        .eq('data->>employer_name', lead.employer_name)
        .maybeSingle();

      if (existingLead) {
        if (lead.confidence > (existingLead.confidence_score || 0)) {
          await supabase
            .from('debtor_intelligence_leads')
            .update({
              confidence_score: lead.confidence,
              status: 'pending',
              data: {
                employer_name: lead.employer_name,
                employer_city: lead.employer_city,
                employer_state: lead.employer_state,
                job_title: lead.job_title,
                reasoning: lead.reasoning,
              },
              source_url: lead.source_url,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingLead.id);
        }
      } else {
        await supabase
          .from('debtor_intelligence_leads')
          .insert({
            case_id,
            lead_type: 'employment',
            source: lead.source,
            source_url: lead.source_url,
            confidence_score: lead.confidence,
            status: 'pending',
            data: {
              employer_name: lead.employer_name,
              employer_city: lead.employer_city,
              employer_state: lead.employer_state,
              job_title: lead.job_title,
              reasoning: lead.reasoning,
            },
          });
      }
    }

    // Calculate cost
    let actualCost = 0.02;
    const { data: costConfig } = await supabase
      .from('cost_catalog')
      .select('*')
      .eq('name', 'OSINT Employment Search')
      .single();
    
    if (costConfig) {
      actualCost = costConfig.default_amount_cents / 100;
    }

    // Log research
    await supabase
      .from('debtor_research_log')
      .insert({
        case_id,
        research_type: 'osint_employment',
        performed_by: user_id || null,
        cost_dollars: actualCost,
        billable_to: 'non_billable',
        billed_amount: actualCost,
        results_summary: `NATIONWIDE search: Found ${leads.length} employment leads. Data age: ${dataAgeYears.toFixed(1)} years.`,
        search_params: { 
          debtor, city, state,
          data_age_years: dataAgeYears,
          is_stale: isStaleData,
          searches_conducted: searchesConducted,
          searches_not_available: searchesNotAvailable,
          queries_run: searchResults 
        },
      });

    // Log activity
    await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'research',
        description: `AI Employment Search (NATIONWIDE): Found ${leads.length} employers across ${searchResults.filter(r => r.resultsCount > 0).length} queries. Data was ${isStaleData ? 'STALE' : 'recent'}.`,
        performed_by: user_id || null,
        internal_only: false,
      });

    // Check for out-of-state employers (relocation indicators)
    const outOfStateEmployers = leads.filter(l => 
      l.employer_state && 
      state && 
      l.employer_state.toUpperCase() !== state.toUpperCase()
    );

    console.log(`Employment search complete. Found ${leads.length} leads, ${outOfStateEmployers.length} out-of-state.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leads.length,
        leads: leads.map(l => ({ 
          employer: l.employer_name, 
          city: l.employer_city,
          state: l.employer_state,
          confidence: l.confidence 
        })),
        cost: { actual: actualCost, billed: actualCost },
        data_quality: {
          data_age_years: dataAgeYears,
          is_stale: isStaleData,
          recommendation: isStaleData ? 'Employment data is stale. Consider Tier 2 skip-trace or The Work Number for verification.' : 'Employment data is recent.'
        },
        relocation_indicators: outOfStateEmployers.length > 0 ? {
          count: outOfStateEmployers.length,
          states: [...new Set(outOfStateEmployers.map(e => e.employer_state))],
          message: `Found ${outOfStateEmployers.length} employer(s) outside ${state} - possible relocation`
        } : null,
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
        tier2_recommendation: isStaleData && leads.length < 2 
          ? 'Employment data is stale with few results. Tier 2 (Tracers.com) or The Work Number recommended.'
          : null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in osint-employment-search:', error);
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

function getStateLicensingQueries(state: string, debtor: string): string[] {
  const queries: string[] = [];
  
  switch (state?.toUpperCase()) {
    case 'MI':
      queries.push(`site:michigan.gov "${debtor}" license`);
      queries.push(`site:lara.state.mi.us "${debtor}"`);
      break;
    case 'WI':
      queries.push(`site:wisconsin.gov "${debtor}" license`);
      queries.push(`site:dsps.wi.gov "${debtor}"`);
      break;
    case 'IN':
      queries.push(`site:in.gov "${debtor}" license`);
      queries.push(`site:pla.in.gov "${debtor}"`);
      break;
    case 'IL':
      queries.push(`site:illinois.gov "${debtor}" license`);
      queries.push(`site:idfpr.com "${debtor}"`);
      break;
    case 'MN':
      queries.push(`site:mn.gov "${debtor}" license`);
      break;
    default:
      if (state) {
        queries.push(`site:${state.toLowerCase()}.gov "${debtor}" license`);
      }
  }
  
  return queries;
}
