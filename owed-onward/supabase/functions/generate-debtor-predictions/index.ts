import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id } = await req.json();
    
    if (!case_id) {
      throw new Error('case_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch case data
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', case_id)
      .single();

    if (caseError) throw caseError;

    // Fetch debtor profile
    const { data: profileData } = await supabase
      .from('debtor_profiles')
      .select('*')
      .eq('case_id', case_id)
      .maybeSingle();

    // Fetch all intelligence leads with recency data
    const { data: leads, error: leadsError } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id);

    if (leadsError) throw leadsError;

    // Fetch assets
    const { data: assets, error: assetsError } = await supabase
      .from('debtor_assets')
      .select('*')
      .eq('case_id', case_id);

    if (assetsError) throw assetsError;

    // Fetch candidates for identity status
    const { data: candidates } = await supabase
      .from('debtor_candidates')
      .select('*')
      .eq('case_id', case_id);

    const confirmedCandidate = candidates?.find(c => c.is_confirmed_debtor);
    const primaryCandidates = candidates?.filter(c => c.classification === 'primary') || [];

    // Separate leads by type with recency analysis
    const employmentLeads = leads?.filter(l => l.lead_type === 'employment') || [];
    const addressLeads = leads?.filter(l => l.lead_type === 'address') || [];
    const bankLeads = leads?.filter(l => l.lead_type === 'bank') || [];
    const vehicleLeads = leads?.filter(l => l.lead_type === 'vehicle') || [];
    const legalLeads = leads?.filter(l => l.lead_type === 'legal_history') || [];
    const socialLeads = leads?.filter(l => l.lead_type === 'social_profile') || [];
    const relativeLeads = leads?.filter(l => ['relative', 'family', 'associate'].includes(l.lead_type)) || [];
    const propertyLeads = leads?.filter(l => l.lead_type === 'property') || [];
    const businessLeads = leads?.filter(l => ['business', 'corporate_officer'].includes(l.lead_type)) || [];

    // Enhancement #1: Calculate data recency for enforcement decisions
    const getDataRecency = (lead: any) => {
      const dateStr = lead.last_seen || lead.data?.last_seen || lead.created_at;
      if (!dateStr) return 'unknown';
      const years = (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24 * 365);
      if (years <= 2) return 'recent';
      if (years <= 7) return 'moderate';
      return 'outdated';
    };

    // Build context for AI - includes ALL Ultimate Debtor Questionnaire fields
    const context = {
      case: {
        judgment_amount: caseData.original_judgment_amount,
        judgment_state: caseData.judgment_state,
        judgment_county: caseData.judgment_county,
        debtor_name: caseData.debtor_name,
        is_business: caseData.judgment_against_business || false,
      },
      // Ultimate Debtor Questionnaire - Section 1: Basic Identity
      identity_data: {
        first_name: caseData.debtor_first_name,
        middle_name: caseData.debtor_middle_name,
        last_name: caseData.debtor_last_name,
        name_suffix: caseData.debtor_name_suffix,
        maiden_name: caseData.debtor_maiden_name,
        former_names: caseData.debtor_former_names,
        nicknames: caseData.debtor_nicknames,
        aliases: caseData.debtor_aliases || profileData?.aliases || [],
        dob: caseData.debtor_dob,
        approximate_age: caseData.debtor_age_or_status,
        ssn_last4: caseData.debtor_ssn_last4,
        dl_number: caseData.debtor_dl_number,
        dl_state: caseData.debtor_dl_state,
      },
      // Section 2: Address & Location History
      address_data: {
        current_address: caseData.debtor_address_line1 ? `${caseData.debtor_address_line1}, ${caseData.debtor_city}, ${caseData.debtor_state} ${caseData.debtor_zip_code}` : null,
        county: caseData.debtor_county,
        po_boxes: caseData.debtor_po_boxes,
        cities_travels_works: caseData.cities_debtor_travels_works,
        known_landlords: caseData.known_landlord_names,
        service_address: caseData.service_of_process_address || caseData.successfully_served_address,
        contract_address: caseData.original_contract_address,
        previous_addresses: caseData.previous_addresses || [],
        address_last_verified: caseData.address_last_verified_date,
      },
      // Section 3: Employment
      employment_data: {
        employer_name: caseData.employer_name,
        employer_address: caseData.employer_address,
        employer_phone: caseData.employer_phone,
        employment_dates: caseData.employment_dates_approximate,
        industry: caseData.debtor_industry,
        certifications: caseData.debtor_certifications,
        work_schedule: caseData.debtor_work_schedule,
        work_locations: caseData.debtor_work_locations,
        coworker_names: caseData.debtor_coworker_names,
        is_gig_worker: caseData.is_gig_worker,
        employed_at_judgment_time: caseData.employed_at_judgment_time,
        employment_last_verified: caseData.employment_last_verified_date,
      },
      // Section 4: Business/Corporate
      business_data: {
        owns_business: caseData.debtor_owns_business,
        business_name: caseData.debtor_business_name,
        business_type: caseData.debtor_business_type,
        business_ein: caseData.debtor_business_ein,
        business_phone: caseData.debtor_business_phone,
        business_website: caseData.debtor_business_website,
        business_address: caseData.debtor_business_address,
        registered_agent_name: caseData.debtor_registered_agent_name,
        registered_agent_address: caseData.debtor_registered_agent_address,
        business_officers: caseData.debtor_business_officers || [],
      },
      // Section 5: Vehicles
      vehicle_data: {
        vehicle_description: caseData.vehicle_description,
        vehicle_license_plate: caseData.vehicle_license_plate,
        vehicle_color: caseData.vehicle_color,
        drives_for_work: caseData.drives_for_work,
        recreational_vehicles: caseData.recreational_vehicles,
        commercial_vehicles: caseData.commercial_vehicles,
      },
      // Section 6: Financial/Banking
      financial_data: {
        known_bank: caseData.known_bank_name,
        direct_deposit_bank: caseData.direct_deposit_bank,
        payment_app_usernames: caseData.payment_app_usernames,
        bounced_check_bank: caseData.bounced_check_bank,
        receives_government_benefits: caseData.receives_government_benefits,
      },
      // Section 7: Social Media
      social_data: {
        facebook_url: caseData.debtor_facebook_url,
        linkedin_url: caseData.debtor_linkedin_url,
        instagram_handle: caseData.debtor_instagram_handle,
        other_social: caseData.debtor_other_social,
      },
      // Section 8: Relationships
      relationship_data: {
        marital_status: caseData.debtor_marital_status,
        spouse_name: caseData.debtor_spouse_name,
        ex_spouse_name: caseData.debtor_ex_spouse_name,
        parents_names: caseData.debtor_parents_names,
        adult_children: caseData.debtor_adult_children,
        roommates: caseData.debtor_roommates,
        loan_cosigners: caseData.loan_cosigners,
        property_coowners: caseData.property_coowners,
        known_associates: caseData.debtor_known_associates,
      },
      // Section 9: Behavioral/Habits
      behavioral_data: {
        known_hobbies: caseData.known_hobbies,
        favorite_locations: caseData.favorite_locations,
        organizations_churches: caseData.organizations_churches,
        children_schools: caseData.children_schools,
        travel_patterns: caseData.known_travel_patterns,
        gym_memberships: caseData.gym_memberships,
        uniform_description: caseData.uniform_description,
      },
      // Section 10: Legal History
      legal_data: {
        has_bankruptcy: caseData.has_bankruptcy_filing,
        bankruptcy_chapter: caseData.bankruptcy_chapter,
        bankruptcy_case_number: caseData.bankruptcy_case_number,
        appeared_in_court: caseData.debtor_appeared_in_court,
        used_different_names: caseData.used_different_names_contracts,
        moved_out_of_country: caseData.debtor_moved_out_of_country,
        major_life_events: caseData.known_major_life_events,
        is_military: caseData.is_military_service_member,
        military_branch: caseData.military_branch,
      },
      // Section 11: Information Recency
      recency_data: {
        info_source: caseData.info_source,
        address_last_verified: caseData.address_last_verified_date,
        employment_last_verified: caseData.employment_last_verified_date,
      },
      identity_status: {
        confirmed: !!confirmedCandidate,
        primary_candidates: primaryCandidates.length,
        highest_score: Math.max(...(candidates?.map(c => c.match_score || 0) || [0])),
      },
      profile: profileData ? {
        aliases: profileData.aliases,
        known_employers: profileData.known_employers,
        living_situation: profileData.living_situation,
      } : null,
      // Intelligence leads with recency
      employment: employmentLeads.map(l => ({
        employer: l.data?.employer || l.data?.company_name || l.data?.employer_name,
        job_title: l.data?.job_title || l.data?.position,
        employer_address: l.data?.employer_address,
        employer_phone: l.data?.employer_phone,
        is_current: l.data?.is_current,
        status: l.status,
        confidence: l.confidence_score,
        recency: getDataRecency(l),
      })),
      addresses: addressLeads.map(l => ({
        address: l.data?.address || l.data?.validated_address,
        type: l.data?.address_type,
        rent_or_own: l.data?.rent_or_own,
        is_current: l.data?.is_current,
        status: l.status,
        confidence: l.confidence_score,
        recency: getDataRecency(l),
      })),
      banks: bankLeads.map(l => ({
        bank_name: l.data?.bank_name || l.data?.institution,
        account_type: l.data?.account_type,
        confidence: l.confidence_score,
        recency: getDataRecency(l),
      })),
      vehicles: vehicleLeads.map(l => ({
        make: l.data?.make,
        model: l.data?.model,
        year: l.data?.year,
        vin: l.data?.vin,
        estimated_value: l.data?.estimated_value,
        recency: getDataRecency(l),
      })),
      property: propertyLeads.map(l => ({
        address: l.data?.address,
        property_type: l.data?.property_type,
        estimated_value: l.data?.estimated_value,
        ownership_status: l.data?.ownership_status,
        recency: getDataRecency(l),
      })),
      business_assets: businessLeads.map(l => ({
        business_name: l.data?.business_name,
        role: l.data?.role,
        business_type: l.data?.business_type,
        recency: getDataRecency(l),
      })),
      social_profiles: socialLeads.map(l => ({
        platform: l.data?.platform,
        username: l.data?.username,
        profile_url: l.data?.profile_url,
        lifestyle_indicators: l.data?.lifestyle_indicators,
      })),
      relatives: relativeLeads.map(l => ({
        name: l.data?.name || l.data?.relative_name,
        relationship: l.data?.relationship,
        address: l.data?.address,
        phone: l.data?.phone,
      })),
      assets: (assets || []).map(a => ({
        type: a.asset_type,
        description: a.description,
        value: a.estimated_value,
        verified: a.verified,
        is_business: a.is_business_property,
      })),
      legal_history: legalLeads.map(l => ({
        case_type: l.data?.case_type,
        bankruptcy_chapter: l.data?.bankruptcy_chapter,
        status: l.data?.case_status || l.data?.status,
      })),
    };

    // Enhancement #2: Prompt for 5 separate enforcement viability scores with Ultimate Questionnaire data
    const prompt = `You are an expert judgment enforcement analyst. Analyze the following debtor information and provide detailed enforcement predictions.

IMPORTANT: Only recommend enforcement if identity is confirmed or score >= 60. Current identity status:
- Human Confirmed: ${context.identity_status.confirmed ? 'YES' : 'NO'}
- Primary Candidates: ${context.identity_status.primary_candidates}
- Highest Match Score: ${context.identity_status.highest_score}%

CRITICAL: Data recency matters! Do NOT recommend enforcement based solely on outdated (8+ years) employment or address data.

== CASE DETAILS ==
Debtor: ${context.case.debtor_name}
Judgment Amount: $${context.case.judgment_amount}
State: ${context.case.judgment_state}
County: ${context.case.judgment_county || 'Unknown'}
Is Business Entity: ${context.case.is_business ? 'Yes' : 'No'}

== CLIENT-PROVIDED DEBTOR PROFILE (Ultimate Questionnaire) ==

Identity Data:
${JSON.stringify(context.identity_data, null, 2)}

Address & Location Data:
${JSON.stringify(context.address_data, null, 2)}

Employment Data (Client-Provided):
${JSON.stringify(context.employment_data, null, 2)}

Business/Corporate Data:
${JSON.stringify(context.business_data, null, 2)}

Vehicle Data (Client-Provided):
${JSON.stringify(context.vehicle_data, null, 2)}

Financial/Banking Data (Client-Provided):
${JSON.stringify(context.financial_data, null, 2)}

Social Media Data:
${JSON.stringify(context.social_data, null, 2)}

Relationship Data:
${JSON.stringify(context.relationship_data, null, 2)}

Behavioral/Habits Data:
${JSON.stringify(context.behavioral_data, null, 2)}

Legal History Data:
${JSON.stringify(context.legal_data, null, 2)}

Information Recency:
${JSON.stringify(context.recency_data, null, 2)}

== DISCOVERED INTELLIGENCE LEADS ==

Employment Intelligence (${context.employment.length} records):
${JSON.stringify(context.employment, null, 2)}

Address Intelligence (${context.addresses.length} records):
${JSON.stringify(context.addresses, null, 2)}

Bank/Financial Clues (${context.banks.length} records):
${JSON.stringify(context.banks, null, 2)}

Vehicle Intelligence (${context.vehicles.length} records):
${JSON.stringify(context.vehicles, null, 2)}

Property Intelligence (${context.property.length} records):
${JSON.stringify(context.property, null, 2)}

Business Assets/Affiliations (${context.business_assets.length} records):
${JSON.stringify(context.business_assets, null, 2)}

Social Media Profiles (${context.social_profiles.length} records):
${JSON.stringify(context.social_profiles, null, 2)}

Relatives/Associates (${context.relatives.length} records):
${JSON.stringify(context.relatives, null, 2)}

Confirmed Assets (${context.assets.length} records):
${JSON.stringify(context.assets, null, 2)}

Legal History (${context.legal_history.length} records):
${JSON.stringify(context.legal_history, null, 2)}

Based on this information, provide predictions for:

1. FIVE Enforcement Viability Scores (0-100% each):
   - Wage Garnishment Viability (based on verified employment with recent data)
   - Bank Levy Viability (based on bank account evidence)
   - Property Lien Viability (based on real property ownership)
   - Personal Property Levy / Keeper / Till-Tap Viability (based on visible personal assets)
   - Business Levy / Seizure Viability (based on business assets and affiliations)

2. Probability Scores (0-100% each):
   - Property Ownership Probability
   - Residential Stability Score
   - Employment Stability Score
   - Asset Probability Score

3. Risk Flags (yes/no with reasoning):
   - Bankruptcy Red Flags
   - Skip Risk
   - Collection Difficulty

4. AI Inferences:
   - Likely Additional Employers
   - Likely Vehicle Ownership
   - Likely Bank Affiliations
   - Relative/Associate Networks

5. Enforcement Recommendation:
   - Can enforcement be recommended? (yes/no)
   - If no, explain why (identity unconfirmed, outdated data, etc.)
   - Recommended first action if yes

Return your response as a JSON object with this structure:
{
  "enforcement_viability": {
    "wage_garnishment": { "name": "Wage Garnishment Viability", "score": 0-100, "reasoning": "...", "data_recency": "recent/moderate/outdated/none" },
    "bank_levy": { "name": "Bank Levy Viability", "score": 0-100, "reasoning": "...", "data_recency": "..." },
    "property_lien": { "name": "Property Lien Viability", "score": 0-100, "reasoning": "...", "data_recency": "..." },
    "personal_property_levy": { "name": "Personal Property / Keeper / Till-Tap Viability", "score": 0-100, "reasoning": "...", "data_recency": "..." },
    "business_levy": { "name": "Business Levy / Seizure Viability", "score": 0-100, "reasoning": "...", "data_recency": "..." }
  },
  "probability_scores": {
    "property_ownership": { "name": "Property Ownership Probability", "score": 0-100, "reasoning": "..." },
    "residential_stability": { "name": "Residential Stability Score", "score": 0-100, "reasoning": "..." },
    "employment_stability": { "name": "Employment Stability Score", "score": 0-100, "reasoning": "..." },
    "asset_probability": { "name": "Asset Probability Score", "score": 0-100, "reasoning": "..." }
  },
  "risk_flags": {
    "bankruptcy_risk": { "name": "Bankruptcy Red Flags", "flag": true/false, "reasoning": "..." },
    "skip_risk": { "name": "Skip Risk", "flag": true/false, "reasoning": "..." },
    "collection_difficulty": { "name": "Collection Difficulty", "flag": true/false, "reasoning": "..." }
  },
  "ai_inferences": {
    "additional_employers": { "name": "Likely Additional Employers", "items": ["..."] },
    "vehicle_ownership": { "name": "Likely Vehicle Ownership", "items": "..." },
    "bank_affiliations": { "name": "Likely Bank Affiliations", "items": ["..."] },
    "network": { "name": "Relative/Associate Networks", "items": ["..."] }
  },
  "enforcement_recommendation": {
    "can_recommend": true/false,
    "reason": "Why enforcement can or cannot be recommended",
    "first_action": "Recommended first enforcement action if applicable",
    "identity_status": "confirmed/unconfirmed/ambiguous"
  }
}`;

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are a judgment enforcement analyst. Always return valid JSON. Be conservative about enforcement recommendations if identity is uncertain or data is outdated.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API Error:', errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const predictions = JSON.parse(aiData.choices[0].message.content);
    
    // Add metadata
    predictions.generated_at = new Date().toISOString();
    predictions.identity_confirmed = !!confirmedCandidate;
    predictions.data_sources = {
      employment_count: employmentLeads.length,
      address_count: addressLeads.length,
      bank_count: bankLeads.length,
      vehicle_count: vehicleLeads.length,
      property_count: propertyLeads.length,
      business_count: businessLeads.length,
    };

    // Update scoring_breakdown in debtor_verification_scores
    const { data: existingScore } = await supabase
      .from('debtor_verification_scores')
      .select('scoring_breakdown')
      .eq('case_id', case_id)
      .maybeSingle();

    const updatedBreakdown = {
      ...(existingScore?.scoring_breakdown || {}),
      ai_predictions: predictions
    };

    const { error: updateError } = await supabase
      .from('debtor_verification_scores')
      .upsert({
        case_id,
        scoring_breakdown: updatedBreakdown,
        last_calculated_at: new Date().toISOString()
      }, { onConflict: 'case_id' });

    if (updateError) {
      console.error('Update error:', updateError);
      throw updateError;
    }

    // Log activity
    await supabase
      .from('case_activities')
      .insert({
        case_id,
        activity_type: 'AIAnalysis',
        description: `AI predictions generated: ${predictions.enforcement_recommendation?.can_recommend ? 'Enforcement recommended' : 'Enforcement not recommended - ' + (predictions.enforcement_recommendation?.reason || 'unknown')}`,
        performed_at: new Date().toISOString()
      });

    return new Response(
      JSON.stringify({ success: true, predictions }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );

  } catch (error) {
    console.error('Error in generate-debtor-predictions:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    );
  }
});
