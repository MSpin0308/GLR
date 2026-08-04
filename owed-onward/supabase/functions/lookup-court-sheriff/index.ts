import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

interface CourtInfo {
  name: string;
  address: string;
  phone?: string;
  fax?: string;
  website?: string;
  county?: string;
  confidence: number;
  source_urls: string[];
}

interface SheriffInfo {
  department_name: string;
  address: string;
  phone?: string;
  fax?: string;
  website?: string;
  county?: string;
  confidence: number;
  source_urls: string[];
}

interface ClerkInfo {
  office_name: string;
  address: string;
  phone?: string;
  fax?: string;
  website?: string;
  county?: string;
  confidence: number;
  source_urls: string[];
}

interface LookupResult {
  court?: CourtInfo | null;
  sheriff?: SheriffInfo | null;
  clerk?: ClerkInfo | null;
  search_performed_at: string;
  total_cost_cents: number;
  saved_to_rolodex: boolean;
}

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
      throw new Error('Failed to fetch API credentials');
    }

    const googleApiKey = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_API_KEY')?.secret_value;
    const searchEngineId = secrets?.find(s => s.secret_key === 'GOOGLE_PSE_ENGINE_ID')?.secret_value;

    if (!googleApiKey || !searchEngineId) {
      throw new Error('Google PSE API credentials not configured. Please add them in API Settings.');
    }

    const { case_id, county, state, user_id, save_to_rolodex, save_type, lookup_type } = await req.json();

    if (!case_id || !county || !state) {
      throw new Error('case_id, county, and state are required');
    }

    // Fetch cost from cost_catalog
    const { data: costData } = await supabase
      .from('cost_catalog')
      .select('default_amount_cents, jurisdiction_overrides')
      .eq('name', 'Court/Sheriff Lookup')
      .single();

    const costCents = costData?.default_amount_cents || 0;

    let courtInfo: CourtInfo | null = null;
    let sheriffInfo: SheriffInfo | null = null;
    let clerkInfo: ClerkInfo | null = null;
    let savedToRolodex = false;

    // Determine what to lookup based on lookup_type
    const lookupCourt = !lookup_type || lookup_type === 'court';
    const lookupSheriff = !lookup_type || lookup_type === 'sheriff';
    const lookupClerk = !lookup_type || lookup_type === 'clerk';

    console.log(`Lookup type: ${lookup_type || 'all'} for ${county} County, ${state}`);

    // Perform searches based on lookup_type
    const searchPromises: Promise<any[]>[] = [];
    const searchTypes: string[] = [];

    if (lookupCourt) {
      searchPromises.push(performGoogleSearch(`${county} county ${state} circuit court clerk address phone`, googleApiKey, searchEngineId));
      searchTypes.push('court');
    }
    if (lookupSheriff) {
      searchPromises.push(performGoogleSearch(`${county} county ${state} sheriff department civil process address phone`, googleApiKey, searchEngineId));
      searchTypes.push('sheriff');
    }
    if (lookupClerk) {
      searchPromises.push(performGoogleSearch(`${county} county ${state} clerk of courts office address phone records`, googleApiKey, searchEngineId));
      searchTypes.push('clerk');
    }

    const searchResults = await Promise.all(searchPromises);

    // Extract info based on search type
    const extractionPromises: Promise<any>[] = [];
    for (let i = 0; i < searchTypes.length; i++) {
      if (searchTypes[i] === 'court') {
        extractionPromises.push(extractCourtInfo(searchResults[i], county, state));
      } else if (searchTypes[i] === 'sheriff') {
        extractionPromises.push(extractSheriffInfo(searchResults[i], county, state));
      } else if (searchTypes[i] === 'clerk') {
        extractionPromises.push(extractClerkInfo(searchResults[i], county, state));
      }
    }

    const extractedResults = await Promise.all(extractionPromises);

    for (let i = 0; i < searchTypes.length; i++) {
      if (searchTypes[i] === 'court') courtInfo = extractedResults[i];
      else if (searchTypes[i] === 'sheriff') sheriffInfo = extractedResults[i];
      else if (searchTypes[i] === 'clerk') clerkInfo = extractedResults[i];
    }

    // Save court lead
    if (courtInfo && courtInfo.confidence >= 0.7) {
      const { data: existingCourtLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'court_info')
        .maybeSingle();

      if (existingCourtLead) {
        await supabase.from('debtor_intelligence_leads')
          .update({
            data: courtInfo,
            confidence_score: courtInfo.confidence,
            status: courtInfo.confidence >= 0.85 ? 'verified' : 'pending',
            last_seen: new Date().toISOString()
          })
          .eq('id', existingCourtLead.id);
      } else {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'court_info',
          source: 'ai_court_lookup',
          data: courtInfo,
          confidence_score: courtInfo.confidence,
          status: courtInfo.confidence >= 0.85 ? 'verified' : 'pending'
        });
      }

      if (save_to_rolodex && (!save_type || save_type === 'court')) {
        const orgId = await findOrCreateRolodexOrganization(supabase, {
          name: courtInfo.name,
          org_type: 'court',
          county,
          state,
          address: courtInfo.address,
          phone: courtInfo.phone,
          fax: courtInfo.fax,
          website: courtInfo.website,
          confidence: courtInfo.confidence
        });
        if (orgId) {
          await supabase.from('rolodex_org_roles').upsert({
            organization_id: orgId,
            related_type: 'case',
            related_id: case_id,
            role: 'court_of_record',
            valid_from: new Date().toISOString().slice(0, 10)
          }, { onConflict: 'organization_id,related_type,related_id,role' });
          savedToRolodex = true;
        }
      }
    }

    // Save sheriff lead
    if (sheriffInfo && sheriffInfo.confidence >= 0.7) {
      const { data: existingSheriffLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'sheriff_info')
        .maybeSingle();

      if (existingSheriffLead) {
        await supabase.from('debtor_intelligence_leads')
          .update({
            data: sheriffInfo,
            confidence_score: sheriffInfo.confidence,
            status: sheriffInfo.confidence >= 0.85 ? 'verified' : 'pending',
            last_seen: new Date().toISOString()
          })
          .eq('id', existingSheriffLead.id);
      } else {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'sheriff_info',
          source: 'ai_sheriff_lookup',
          data: sheriffInfo,
          confidence_score: sheriffInfo.confidence,
          status: sheriffInfo.confidence >= 0.85 ? 'verified' : 'pending'
        });
      }

      if (save_to_rolodex && (!save_type || save_type === 'sheriff')) {
        const orgId = await findOrCreateRolodexOrganization(supabase, {
          name: sheriffInfo.department_name,
          org_type: 'sheriff',
          county,
          state,
          address: sheriffInfo.address,
          phone: sheriffInfo.phone,
          fax: sheriffInfo.fax,
          website: sheriffInfo.website,
          confidence: sheriffInfo.confidence
        });
        if (orgId) {
          await supabase.from('rolodex_org_roles').upsert({
            organization_id: orgId,
            related_type: 'case',
            related_id: case_id,
            role: 'sheriff_department',
            valid_from: new Date().toISOString().slice(0, 10)
          }, { onConflict: 'organization_id,related_type,related_id,role' });
          savedToRolodex = true;
        }
      }
    }

    // Save clerk lead - log details for debugging
    console.log('Clerk info extraction result:', JSON.stringify(clerkInfo));
    
    if (clerkInfo) {
      // Lower threshold to 0.5 since clerk info is often harder to find
      const confidenceThreshold = 0.5;
      
      if (clerkInfo.confidence >= confidenceThreshold) {
        const { data: existingClerkLead } = await supabase
          .from('debtor_intelligence_leads')
          .select('id')
          .eq('case_id', case_id)
          .eq('lead_type', 'clerk_info')
          .maybeSingle();

        if (existingClerkLead) {
          const { error: updateError } = await supabase.from('debtor_intelligence_leads')
            .update({
              data: clerkInfo,
              confidence_score: clerkInfo.confidence,
              status: clerkInfo.confidence >= 0.85 ? 'verified' : 'pending',
              last_seen: new Date().toISOString()
            })
            .eq('id', existingClerkLead.id);
          
          if (updateError) console.error('Error updating clerk lead:', updateError);
          else console.log('Updated existing clerk lead');
        } else {
          const { error: insertError } = await supabase.from('debtor_intelligence_leads').insert({
            case_id,
            lead_type: 'clerk_info',
            source: 'ai_clerk_lookup',
            data: clerkInfo,
            confidence_score: clerkInfo.confidence,
            status: clerkInfo.confidence >= 0.85 ? 'verified' : 'pending'
          });
          
          if (insertError) console.error('Error inserting clerk lead:', insertError);
          else console.log('Inserted new clerk lead');
        }

        if (save_to_rolodex && (!save_type || save_type === 'clerk')) {
          const orgId = await findOrCreateRolodexOrganization(supabase, {
            name: clerkInfo.office_name,
            org_type: 'clerk_of_courts',
            county,
            state,
            address: clerkInfo.address,
            phone: clerkInfo.phone,
            fax: clerkInfo.fax,
            website: clerkInfo.website,
            confidence: clerkInfo.confidence
          });
          if (orgId) {
            await supabase.from('rolodex_org_roles').upsert({
              organization_id: orgId,
              related_type: 'case',
              related_id: case_id,
              role: 'clerk_of_courts',
              valid_from: new Date().toISOString().slice(0, 10)
            }, { onConflict: 'organization_id,related_type,related_id,role' });
            savedToRolodex = true;
          }
        }
      } else {
        console.log(`Clerk confidence ${clerkInfo.confidence} below threshold ${confidenceThreshold}`);
      }
    } else {
      console.log('No clerk info extracted from search results');
    }

    const result: LookupResult = {
      court: lookupCourt ? courtInfo : undefined,
      sheriff: lookupSheriff ? sheriffInfo : undefined,
      clerk: lookupClerk ? clerkInfo : undefined,
      search_performed_at: new Date().toISOString(),
      total_cost_cents: costCents,
      saved_to_rolodex: savedToRolodex
    };

    // Track research cost (only if doing a search, not just saving)
    if (costCents > 0 && !save_to_rolodex) {
      await supabase.from('case_costs').insert({
        case_id,
        cost_type: 'research',
        vendor: 'Google PSE',
        description: `${lookup_type ? lookup_type.charAt(0).toUpperCase() + lookup_type.slice(1) : 'Jurisdiction'} Lookup: ${county} County, ${state}`,
        amount: costCents / 100,
        incurred_at: new Date().toISOString(),
        billable_to_client: false,
        reimbursable_from_collection: false,
        billable_category: 'skiptracing'
      });
    }

    // Log research activity
    const resultsFound = (courtInfo ? 1 : 0) + (sheriffInfo ? 1 : 0) + (clerkInfo ? 1 : 0);
    await supabase.from('debtor_research_log').insert({
      case_id,
      research_type: lookup_type ? `${lookup_type}_lookup` : 'court_sheriff_clerk_lookup',
      search_query: `${county} County, ${state}`,
      results_found: resultsFound,
      confidence_score: Math.max(courtInfo?.confidence || 0, sheriffInfo?.confidence || 0, clerkInfo?.confidence || 0),
      cost_cents: save_to_rolodex ? 0 : costCents,
      performed_by: user_id || null,
      performed_at: new Date().toISOString()
    });

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'research',
      description: `${lookup_type ? lookup_type.charAt(0).toUpperCase() + lookup_type.slice(1) : 'Jurisdiction'} lookup: ${county} County, ${state} - Found ${resultsFound} results`,
      performed_by: user_id || null,
      internal_only: false
    });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error in lookup-court-sheriff:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Find or create Rolodex organization - prevents duplicates
async function findOrCreateRolodexOrganization(
  supabase: any,
  info: {
    name: string;
    org_type: string;
    county: string;
    state: string;
    address?: string;
    phone?: string;
    fax?: string;
    website?: string;
    confidence: number;
  }
): Promise<string | null> {
  try {
    let { data: jurisdictionData } = await supabase
      .from('rolodex_jurisdictions')
      .select('id')
      .eq('state', info.state)
      .eq('county', info.county)
      .maybeSingle();

    let jurisdictionId = jurisdictionData?.id;

    if (!jurisdictionId) {
      const { data: newJurisdiction } = await supabase
        .from('rolodex_jurisdictions')
        .insert({ state: info.state, county: info.county })
        .select('id')
        .single();
      jurisdictionId = newJurisdiction?.id;
    }

    const { data: existingOrg } = await supabase
      .from('rolodex_organizations')
      .select('id, data_quality_score')
      .eq('legal_name', info.name)
      .eq('org_type', info.org_type)
      .eq('jurisdiction_id', jurisdictionId)
      .maybeSingle();

    if (existingOrg) {
      const newScore = Math.round(info.confidence * 100);
      if (newScore > (existingOrg.data_quality_score || 0)) {
        await supabase.from('rolodex_organizations')
          .update({
            website: info.website,
            data_quality_score: newScore,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingOrg.id);
        
        await updateContactMethods(supabase, existingOrg.id, info);
      }
      return existingOrg.id;
    }

    const { data: newOrg, error: orgError } = await supabase
      .from('rolodex_organizations')
      .insert({
        legal_name: info.name,
        display_name: info.name,
        org_type: info.org_type,
        jurisdiction_id: jurisdictionId,
        website: info.website,
        notes: `Auto-added from ${info.org_type} lookup for ${info.county} County, ${info.state}`,
        data_quality_score: Math.round(info.confidence * 100)
      })
      .select('id')
      .single();

    if (orgError || !newOrg) {
      console.error('Failed to create organization:', orgError);
      return null;
    }

    await updateContactMethods(supabase, newOrg.id, info);
    return newOrg.id;
  } catch (error) {
    console.error('Error in findOrCreateRolodexOrganization:', error);
    return null;
  }
}

async function updateContactMethods(
  supabase: any,
  orgId: string,
  info: { address?: string; phone?: string; fax?: string; state: string }
) {
  const contactMethods = [];
  
  if (info.address) {
    const { data: existingAddr } = await supabase
      .from('rolodex_contact_methods')
      .select('id')
      .eq('owner_id', orgId)
      .eq('method_type', 'address')
      .maybeSingle();

    if (!existingAddr) {
      contactMethods.push({
        owner_type: 'organization',
        owner_id: orgId,
        method_type: 'address',
        address_line1: info.address,
        state: info.state,
        is_primary: true
      });
    }
  }
  
  if (info.phone) {
    const { data: existingPhone } = await supabase
      .from('rolodex_contact_methods')
      .select('id')
      .eq('owner_id', orgId)
      .eq('method_type', 'phone')
      .maybeSingle();

    if (!existingPhone) {
      contactMethods.push({
        owner_type: 'organization',
        owner_id: orgId,
        method_type: 'phone',
        value: info.phone,
        is_primary: true
      });
    }
  }
  
  if (info.fax) {
    const { data: existingFax } = await supabase
      .from('rolodex_contact_methods')
      .select('id')
      .eq('owner_id', orgId)
      .eq('method_type', 'fax')
      .maybeSingle();

    if (!existingFax) {
      contactMethods.push({
        owner_type: 'organization',
        owner_id: orgId,
        method_type: 'fax',
        value: info.fax,
        is_primary: false
      });
    }
  }

  if (contactMethods.length > 0) {
    await supabase.from('rolodex_contact_methods').insert(contactMethods);
  }
}

async function performGoogleSearch(query: string, apiKey: string, searchEngineId: string): Promise<any[]> {
  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('cx', searchEngineId);
  url.searchParams.set('q', query);
  url.searchParams.set('num', '10');

  const response = await fetch(url.toString());

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Google PSE API error:', response.status, errorText);
    throw new Error(`Google PSE API error: ${response.status}`);
  }

  const data = await response.json();
  return (data.items || []).map((item: any) => ({
    title: item.title,
    link: item.link,
    snippet: item.snippet
  }));
}

async function extractCourtInfo(searchResults: any[], county: string, state: string): Promise<CourtInfo | null> {
  if (!LOVABLE_API_KEY || searchResults.length === 0) {
    console.log('No Lovable API key or no search results for court extraction');
    return null;
  }

  const prompt = `Extract circuit court/courthouse information from these search results for ${county} County, ${state}.

Search Results:
${JSON.stringify(searchResults.slice(0, 5), null, 2)}

Return ONLY a JSON object with these fields:
- name: Full court name (e.g., "${county} County Circuit Court")
- address: Full street address
- phone: Main phone number (format: (XXX) XXX-XXXX)
- fax: Fax number if found
- website: Official website URL
- county: "${county}"
- confidence: Number 0-1 based on how certain you are (0.9+ if from official .gov site)

If you cannot find reliable information, set confidence to 0.5 or lower.`;

  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a data extraction assistant. Return only valid JSON, no markdown.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      return null;
    }

    const aiData = await response.json();
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      console.error('No content in AI response');
      return null;
    }

    const extracted = JSON.parse(content);

    return {
      ...extracted,
      source_urls: searchResults.slice(0, 3).map(r => r.link)
    };
  } catch (error) {
    console.error('Error extracting court info:', error);
    return null;
  }
}

async function extractSheriffInfo(searchResults: any[], county: string, state: string): Promise<SheriffInfo | null> {
  if (!LOVABLE_API_KEY || searchResults.length === 0) {
    console.log('No Lovable API key or no search results for sheriff extraction');
    return null;
  }

  const prompt = `Extract sheriff department information from these search results for ${county} County, ${state}.

Search Results:
${JSON.stringify(searchResults.slice(0, 5), null, 2)}

Return ONLY a JSON object with these fields:
- department_name: Full department name (e.g., "${county} County Sheriff's Department")
- address: Full street address (civil process/papers division if available)
- phone: Main phone number or civil division number (format: (XXX) XXX-XXXX)
- fax: Fax number if found
- website: Official website URL
- county: "${county}"
- confidence: Number 0-1 based on how certain you are (0.9+ if from official .gov site)

If you cannot find reliable information, set confidence to 0.5 or lower.`;

  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a data extraction assistant. Return only valid JSON, no markdown.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      return null;
    }

    const aiData = await response.json();
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      console.error('No content in AI response');
      return null;
    }

    const extracted = JSON.parse(content);

    return {
      ...extracted,
      source_urls: searchResults.slice(0, 3).map(r => r.link)
    };
  } catch (error) {
    console.error('Error extracting sheriff info:', error);
    return null;
  }
}

async function extractClerkInfo(searchResults: any[], county: string, state: string): Promise<ClerkInfo | null> {
  if (!LOVABLE_API_KEY) {
    console.log('No Lovable API key for clerk extraction');
    return { source_urls: searchResults.slice(0, 3).map(r => r.link) } as ClerkInfo;
  }
  
  if (searchResults.length === 0) {
    console.log('No search results for clerk extraction');
    return null;
  }

  console.log('Starting clerk extraction with', searchResults.length, 'results');
  console.log('Search results preview:', JSON.stringify(searchResults.slice(0, 2)));

  const prompt = `You are extracting Clerk of Courts office information for ${county} County, ${state}.

Here are the search results:
${searchResults.slice(0, 5).map((r, i) => `${i+1}. Title: ${r.title}\n   URL: ${r.link}\n   Snippet: ${r.snippet}`).join('\n\n')}

Based on these search results, extract the following information about the ${county} County Clerk of Courts office:

You MUST return a JSON object with these exact fields:
{
  "office_name": "The full official name of the clerk of courts office",
  "address": "The full street address",
  "phone": "Phone number in (XXX) XXX-XXXX format",
  "fax": "Fax number if available, or null",
  "website": "Official website URL",
  "county": "${county}",
  "confidence": 0.85
}

Set confidence based on:
- 0.9+ if info is from an official .gov or county website
- 0.7-0.9 if info seems reliable but source is uncertain
- Below 0.7 if you're guessing

Return ONLY the JSON object, no explanation or markdown.`;

  try {
    console.log('Calling Lovable AI for clerk extraction...');
    
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are a data extraction assistant. You extract structured information from search results. Always respond with valid JSON only, never markdown or explanations.' 
          },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error for clerk:', response.status, errorText);
      return { source_urls: searchResults.slice(0, 3).map(r => r.link) } as ClerkInfo;
    }

    const aiData = await response.json();
    console.log('AI response received:', JSON.stringify(aiData).substring(0, 500));
    
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      console.error('No content in AI response for clerk');
      return { source_urls: searchResults.slice(0, 3).map(r => r.link) } as ClerkInfo;
    }

    console.log('Raw AI content:', content);

    // Clean the content - remove markdown code blocks if present
    let cleanedContent = content.trim();
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.slice(7);
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.slice(3);
    }
    if (cleanedContent.endsWith('```')) {
      cleanedContent = cleanedContent.slice(0, -3);
    }
    cleanedContent = cleanedContent.trim();

    console.log('Cleaned content:', cleanedContent);

    const extracted = JSON.parse(cleanedContent);
    console.log('Parsed extracted data:', JSON.stringify(extracted));

    // Ensure we have the required fields
    if (!extracted.office_name && !extracted.phone && !extracted.address) {
      console.error('Extraction missing required fields');
      return { 
        source_urls: searchResults.slice(0, 3).map(r => r.link),
        confidence: 0.3
      } as ClerkInfo;
    }

    return {
      office_name: extracted.office_name || `${county} County Clerk of Courts`,
      address: extracted.address || '',
      phone: extracted.phone || null,
      fax: extracted.fax || null,
      website: extracted.website || null,
      county: county,
      confidence: extracted.confidence || 0.7,
      source_urls: searchResults.slice(0, 3).map(r => r.link)
    };
  } catch (error) {
    console.error('Error extracting clerk info:', error);
    return { 
      source_urls: searchResults.slice(0, 3).map(r => r.link),
      confidence: 0.3
    } as ClerkInfo;
  }
}
