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

    console.log(`Starting vehicle search for case: ${case_id}`);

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
    const debtorCity = caseData.debtor_city;
    
    // Extract Ultimate Questionnaire vehicle fields for enhanced searches
    const vehicleDescription = caseData.vehicle_description;
    const vehicleColor = caseData.vehicle_color;
    const vehiclePlate = caseData.vehicle_license_plate;
    const recreationalVehicles = caseData.recreational_vehicles;
    const commercialVehicles = caseData.commercial_vehicles;
    const drivesForWork = caseData.drives_for_work;
    
    console.log(`Enhanced vehicle data: Description: ${vehicleDescription}, Color: ${vehicleColor}, Plate: ${vehiclePlate}`);
    
    let leadsFound = 0;
    
    // If client provided specific vehicle info, create a lead from that first
    if (vehicleDescription || vehiclePlate) {
      const { data: existingClientLead } = await supabase
        .from('debtor_intelligence_leads')
        .select('id')
        .eq('case_id', case_id)
        .eq('lead_type', 'vehicle')
        .eq('source', 'client_questionnaire')
        .maybeSingle();
      
      if (!existingClientLead) {
        await supabase.from('debtor_intelligence_leads').insert({
          case_id,
          lead_type: 'vehicle',
          source: 'client_questionnaire',
          confidence_score: 0.85, // High confidence since client provided
          status: 'pending',
          data: {
            description: vehicleDescription,
            color: vehicleColor,
            license_plate: vehiclePlate,
            recreational_vehicles: recreationalVehicles,
            commercial_vehicles: commercialVehicles,
            drives_for_work: drivesForWork,
            source_note: 'Provided by client in case submission'
          }
        });
        leadsFound++;
        console.log('Created vehicle lead from client questionnaire data');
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
        `"${debtorName}" vehicle registration`,
        `"${debtorName}" car title`,
        `"${debtorName}" boat registration`,
        `"${debtorName}" motorcycle registration`,
      ];
      
      // PHASE 2: NEIGHBORING STATE queries
      const neighboringQueries = neighbors.flatMap(neighborState => [
        `"${debtorName}" vehicle ${neighborState}`,
        `"${debtorName}" car registration ${neighborState}`,
      ]);
      
      // PHASE 3: Known state queries
      const knownStateQueries = [
        `"${debtorName}" vehicle registration ${debtorState}`,
        `"${debtorName}" car title ${debtorState}`,
        `"${debtorName}" boat registration ${debtorState}`,
        `"${debtorName}" motorcycle ${debtorState}`,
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
              for (const item of data.items.slice(0, 3)) {
                // Parse for vehicle mentions
                const title = item.title || '';
                const snippet = item.snippet || '';
                const link = item.link || '';
                
                // Check for vehicle-related content
                const vehicleKeywords = ['vehicle', 'car', 'truck', 'boat', 'motorcycle', 'registration', 'title', 'VIN'];
                const hasVehicleContent = vehicleKeywords.some(kw => 
                  title.toLowerCase().includes(kw.toLowerCase()) || 
                  snippet.toLowerCase().includes(kw.toLowerCase())
                );
                
                if (hasVehicleContent) {
                  // Check for duplicates
                  const { data: existing } = await supabase
                    .from('debtor_intelligence_leads')
                    .select('id')
                    .eq('case_id', case_id)
                    .eq('lead_type', 'vehicle')
                    .eq('source_url', link)
                    .maybeSingle();
                  
                  if (!existing) {
                    await supabase.from('debtor_intelligence_leads').insert({
                      case_id,
                      lead_type: 'vehicle',
                      source: 'google_pse',
                      source_url: link,
                      confidence_score: 0.5,
                      status: 'pending',
                      data: {
                        title,
                        snippet,
                        search_query: query,
                        found_at: new Date().toISOString()
                      }
                    });
                    leadsFound++;
                  }
                }
              }
            }
          }
        } catch (err) {
          console.error('Google PSE search error:', err);
        }
      }
    }

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'IntelligenceSearch',
      description: `Vehicle OSINT search completed. Found ${leadsFound} potential leads.`,
      performed_by: user_id,
      performed_at: new Date().toISOString()
    });

    console.log(`Vehicle search complete. Found ${leadsFound} leads.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        leads_found: leadsFound,
        message: `Found ${leadsFound} vehicle leads`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Vehicle search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});