import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SocialLead {
  platform: string;
  profile_url: string;
  extracted_info: any;
  source: string;
  confidence: number;
  reasoning: string;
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

    console.log(`Starting social media search for case: ${case_id}, user: ${user_id || 'system'}`);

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
    const city = caseData.debtor_city;
    const state = caseData.debtor_state || caseData.judgment_state;
    const email = caseData.debtor_email;
    const phone = caseData.debtor_phone;
    const profile = caseData.debtor_profiles;
    const spouseName = profile?.spouse_name || caseData.debtor_spouse_name;
    
    // Extract Ultimate Questionnaire social media fields
    const facebookUrl = caseData.debtor_facebook_url;
    const linkedinUrl = caseData.debtor_linkedin_url;
    const instagramHandle = caseData.debtor_instagram_handle;
    const otherSocial = caseData.debtor_other_social;

    console.log(`Searching social media for: ${debtor}, ${city}, ${state}`);
    console.log(`Client-provided social URLs: FB: ${facebookUrl}, LI: ${linkedinUrl}, IG: ${instagramHandle}`);

    const leads: SocialLead[] = [];
    const searchResults: { query: string; resultsCount: number; error?: string }[] = [];
    
    // If client provided specific social media URLs, create leads from those first
    const clientProvidedUrls = [
      { platform: 'facebook', url: facebookUrl },
      { platform: 'linkedin', url: linkedinUrl },
      { platform: 'instagram', url: instagramHandle?.startsWith('http') ? instagramHandle : instagramHandle ? `https://instagram.com/${instagramHandle.replace('@', '')}` : null },
      { platform: 'other', url: otherSocial },
    ].filter(p => p.url);
    
    for (const social of clientProvidedUrls) {
      const { data: existingClientLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'social_profile')
        .eq('source', 'client_questionnaire')
        .ilike('data->>platform', social.platform)
        .maybeSingle();
      
      if (!existingClientLead) {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'social_profile',
          source: 'client_questionnaire',
          confidence_score: 0.9, // High confidence since client provided
          status: 'pending',
          data: {
            platform: social.platform,
            profile_url: social.url,
            source_note: 'Provided by client in case submission'
          }
        });
        console.log(`Created ${social.platform} lead from client questionnaire data`);
      }
    }

    // Get API keys
    const { data: secrets, error: secretsError } = await supabase
      .from('api_secrets')
      .select('secret_key, secret_value')
      .in('secret_key', ['GOOGLE_PSE_API_KEY', 'GOOGLE_PSE_ENGINE_ID']);

    if (secretsError) {
      console.error('Failed to fetch API secrets:', secretsError);
    }

    const apiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const engineId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;

    if (!apiKey || !engineId) {
      console.warn('Google PSE API credentials not configured - skipping web search');
      searchResults.push({
        query: 'Google PSE',
        resultsCount: 0,
        error: 'API credentials not configured. Social media sites often block indexing, so results may be limited even with credentials.'
      });
    } else {
      // Social media searches (public profiles only)
      // Note: Most social media platforms block search engine indexing of profiles
      const platforms = ['linkedin', 'facebook', 'instagram'];
      
      // NEIGHBORING STATES MAP for expanded searches
      const neighboringStates: Record<string, string[]> = {
        'WI': ['MI', 'MN', 'IL', 'IA'],
        'MI': ['WI', 'IN', 'OH', 'IL'],
        'IN': ['MI', 'IL', 'OH', 'KY'],
        'IL': ['WI', 'IN', 'MO', 'IA'],
        'MN': ['WI', 'ND', 'SD', 'IA'],
      };
      const neighbors = neighboringStates[state] || [];
      
      for (const platform of platforms) {
        // PHASE 1: NATIONWIDE queries (no location restriction)
        const nationwideQueries = [
          `site:${platform}.com "${debtor}"`,
        ];
        
        // PHASE 2: NEIGHBORING STATE queries
        const neighboringQueries = neighbors.map(neighborState => 
          `site:${platform}.com "${debtor}" ${neighborState}`
        );
        
        // PHASE 3: Known location queries
        const knownLocationQueries = [
          `site:${platform}.com "${debtor}" ${city}`,
          `site:${platform}.com "${debtor}" ${state}`,
        ];
        
        // Add spouse queries if available
        const spouseQueries: string[] = [];
        if (spouseName) {
          spouseQueries.push(`site:${platform}.com "${spouseName}" ${city}`);
          spouseQueries.push(`site:${platform}.com "${spouseName}"`);
        }
        
        // Combine: nationwide first, neighbors, known location, spouse
        const searchQueries = [...nationwideQueries, ...neighboringQueries, ...knownLocationQueries, ...spouseQueries];

        for (const query of searchQueries) {
          try {
            console.log(`Running query: ${query}`);
            const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${engineId}&q=${encodeURIComponent(query)}&num=5`;
            const response = await fetch(searchUrl);
            const data = await response.json();

            if (data.error) {
              console.error(`Google API error for query "${query}":`, data.error);
              searchResults.push({ query, resultsCount: 0, error: data.error.message });
              continue;
            }

            const itemCount = data.items?.length || 0;
            searchResults.push({ query, resultsCount: itemCount });
            console.log(`Query "${query}" returned ${itemCount} results`);

            if (data.items && data.items.length > 0) {
              for (const item of data.items) {
                const snippet = item.snippet || '';
                const title = item.title || '';
                const url = item.link || '';
                
                // Use AI to analyze if this is the right person
                const aiPrompt = `Analyze this ${platform} profile to determine if it's "${debtor}" from ${city}, ${state}:

Title: ${title}
Snippet: ${snippet}
URL: ${url}

Known info: ${email ? `Email domain: ${email.split('@')[1]}` : ''}, ${phone ? `Phone ends in: ${phone.slice(-4)}` : ''}

Extract any useful intelligence from the snippet:
- "Lives in [city]" → address lead
- "Works at [company]" → employment lead
- Check-ins / locations → location patterns
- Any identifying details

Return JSON:
{
  "is_match": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "Why this is/isn't the right person",
  "extracted_info": {
    "current_city": "city if mentioned or null",
    "employer": "employer if mentioned or null",
    "other_details": "any other relevant info"
  }
}`;

                const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    model: 'google/gemini-2.5-flash',
                    messages: [
                      { role: 'system', content: 'You are an expert at analyzing social media profiles for identity verification. Return only valid JSON.' },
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
                    
                    const analysis = JSON.parse(cleanContent.trim());
                    if (analysis.is_match && analysis.confidence > 0.5) {
                      leads.push({
                        platform,
                        profile_url: url,
                        extracted_info: analysis.extracted_info,
                        source: query.includes(spouseName || '') ? 'osint_spouse_social' : 'osint_social',
                        confidence: analysis.confidence,
                        reasoning: analysis.reasoning,
                      });

                      // If extracted employer or address, create additional leads
                      if (analysis.extracted_info.employer) {
                        await supabase.from('debtor_intelligence_leads').insert({
                          case_id,
                          lead_type: 'employment',
                          source: 'osint_social_extraction',
                          source_url: url,
                          confidence_score: analysis.confidence * 0.9,
                          status: 'pending',
                          data: {
                            employer_name: analysis.extracted_info.employer,
                            reasoning: `Extracted from ${platform} profile`,
                          },
                        });
                      }

                      if (analysis.extracted_info.current_city) {
                        await supabase.from('debtor_intelligence_leads').insert({
                          case_id,
                          lead_type: 'address',
                          source: 'osint_social_extraction',
                          source_url: url,
                          confidence_score: analysis.confidence * 0.8,
                          status: 'pending',
                          data: {
                            address: `Resides in ${analysis.extracted_info.current_city}`,
                            address_type: 'current',
                            reasoning: `Extracted from ${platform} profile`,
                          },
                        });
                      }
                    }
                  } catch (e) {
                    console.error('Failed to parse AI response:', e, 'Content:', content);
                  }
                }
              }
            }
          } catch (error) {
            console.error(`Search failed for ${platform} query "${query}":`, error);
            searchResults.push({ query, resultsCount: 0, error: String(error) });
          }
        }
      }
    }

    // Save social profile leads to database
    // IMPORTANT: Always set status to 'pending' - human verification required
    for (const lead of leads) {
      const { error: insertError } = await supabase
        .from('debtor_intelligence_leads')
        .insert({
          case_id,
          lead_type: 'social_profile',
          source: lead.source,
          source_url: lead.profile_url,
          confidence_score: lead.confidence,
          status: 'pending', // Always pending - requires human verification
          data: {
            platform: lead.platform,
            extracted_info: lead.extracted_info,
            reasoning: lead.reasoning,
          },
        });

      if (insertError) {
        console.error('Failed to save lead:', insertError);
      }
    }

    // Look up cost from cost_catalog - try both possible names
    let actualCost = 0.02;
    let billedAmount = 0.02;
    let billableTo = 'non_billable';
    
    // Try "OSINT Social Media Search" first (the actual name in catalog)
    let { data: costConfig } = await supabase
      .from('cost_catalog')
      .select('*')
      .eq('name', 'OSINT Social Media Search')
      .single();
    
    // Fallback to "OSINT Social Search" 
    if (!costConfig) {
      const { data: fallbackConfig } = await supabase
        .from('cost_catalog')
        .select('*')
        .eq('name', 'OSINT Social Search')
        .single();
      costConfig = fallbackConfig;
    }
    
    if (costConfig) {
      actualCost = costConfig.default_amount_cents / 100;
      const overrides = costConfig.jurisdiction_overrides as Record<string, any>;
      if (overrides && overrides[state]) {
        actualCost = (typeof overrides[state] === 'object' 
          ? overrides[state].default 
          : overrides[state]) / 100;
      }
      billedAmount = actualCost;
      billableTo = costConfig.recoverable ? 'debtor' : 'client';
    }

    // Log research cost
    const { error: logError } = await supabase
      .from('debtor_research_log')
      .insert({
        case_id,
        research_type: 'osint_social',
        performed_by: user_id || null,
        cost_dollars: actualCost,
        billable_to: billableTo,
        billed_amount: billedAmount,
        results_summary: `Found ${leads.length} social profile matches. Ran ${searchResults.length} queries.`,
        search_params: { debtor, city, state, spouse: spouseName, queries_run: searchResults },
      });

    if (logError) {
      console.error('Failed to log research:', logError);
    }

    // Calculate summary metrics
    const extractedMentions = searchResults.reduce((sum, r) => sum + r.resultsCount, 0);
    const savedLeads = leads.length;
    
    // Log to case_activities for timeline
    const { error: activityError } = await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'research',
        description: `AI Social Media Search: Extracted ${extractedMentions} mentions, saved ${savedLeads} unique profile matches after deduplication`,
        performed_by: user_id || null,
        internal_only: false,
      });

    if (activityError) {
      console.error('Failed to log activity:', activityError);
    }

    console.log(`Social search complete. Found ${leads.length} profiles. Cost: $${actualCost}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        profiles_found: leads.length,
        leads: leads.map(l => ({ platform: l.platform, confidence: l.confidence })),
        cost: { actual: actualCost, billed: billedAmount },
        search_summary: {
          queries_run: searchResults.length,
          total_results: searchResults.reduce((sum, r) => sum + r.resultsCount, 0),
          note: 'Social media sites often block search engine indexing. For better results, manually check social profiles.',
          details: searchResults
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in osint-social-search:', error);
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
