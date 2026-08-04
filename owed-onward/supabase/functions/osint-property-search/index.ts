import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, address, city, state, zip } = await req.json();

    if (!case_id) {
      throw new Error("case_id is required");
    }

    console.log(`Property search for case: ${case_id}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const leads: any[] = [];

    // Get Google PSE API key
    const { data: pseKeyData } = await supabase
      .from("api_secrets")
      .select("secret_value")
      .eq("secret_key", "GOOGLE_PSE_API_KEY")
      .single();

    const { data: pseIdData } = await supabase
      .from("api_secrets")
      .select("secret_value")
      .eq("secret_key", "GOOGLE_PSE_SEARCH_ENGINE_ID")
      .single();

    if (!pseKeyData || !pseIdData) {
      console.warn("Google PSE not configured - creating manual search task");
      
      const fullAddress = [address, city, state, zip].filter(Boolean).join(", ");
      
      leads.push({
        case_id,
        lead_type: "property",
        source: "Manual Search Required",
        confidence_score: 50,
        status: "pending", // Human verification required - never auto-verify
        data: {
          address: fullAddress,
          note: `Manual property search needed. Check county assessor website for ${city}, ${state}. Search for owner name, property value, tax assessment.`,
          search_urls: [
            `https://www.google.com/search?q=${encodeURIComponent(fullAddress + " property records")}`,
            state === "MI" ? `https://bsaonline.com/?s=1` : null,
          ].filter(Boolean),
        },
      });
    } else {
      const apiKey = pseKeyData.secret_value;
      const searchEngineId = pseIdData.secret_value;
      
      const fullAddress = [address, city, state, zip].filter(Boolean).join(", ");
      
      // Get debtor name for nationwide property searches
      const { data: caseData } = await supabase
        .from("cases")
        .select("debtor_name, debtor_first_name, debtor_last_name")
        .eq("id", case_id)
        .single();
      
      const debtorName = caseData?.debtor_name || 
        [caseData?.debtor_first_name, caseData?.debtor_last_name].filter(Boolean).join(" ");
      
      // NEIGHBORING STATES MAP for expanded searches
      const neighboringStates: Record<string, string[]> = {
        'WI': ['MI', 'MN', 'IL', 'IA'],
        'MI': ['WI', 'IN', 'OH', 'IL'],
        'IN': ['MI', 'IL', 'OH', 'KY'],
        'IL': ['WI', 'IN', 'MO', 'IA'],
        'MN': ['WI', 'ND', 'SD', 'IA'],
      };
      const neighbors = neighboringStates[state] || [];
      
      // PHASE 1: NATIONWIDE queries (no state restriction)
      const nationwideQueries = [
        `"${debtorName}" property owner`,
        `"${debtorName}" real estate`,
        `"${debtorName}" property records`,
      ];
      
      // PHASE 2: NEIGHBORING STATE queries
      const neighboringQueries = neighbors.flatMap(neighborState => [
        `"${debtorName}" property owner ${neighborState}`,
        `"${debtorName}" county assessor ${neighborState}`,
      ]);
      
      // PHASE 3: Known state/address specific queries
      const knownStateQueries = [
        `${fullAddress} property records owner`,
        `${fullAddress} county assessor`,
        `${fullAddress} property tax`,
        `"${debtorName}" property ${state}`,
      ];
      
      // Combine all queries: nationwide first, then neighbors, then known
      const queries = [...nationwideQueries, ...neighboringQueries, ...knownStateQueries];

      for (const query of queries) {
        const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}`;
        
        try {
          const response = await fetch(searchUrl);
          const data = await response.json();
          
          if (data.items && data.items.length > 0) {
            for (const item of data.items.slice(0, 2)) {
              // Extract property-related data from search results
              const snippet = item.snippet || "";
              const title = item.title || "";
              
              // Look for property value mentions
              const valueMatch = snippet.match(/\$[\d,]+/);
              const ownerMatch = title.match(/owner[:\s]+([^,\-\|]+)/i);
              
              leads.push({
                case_id,
                lead_type: "property",
                source: "Google PSE",
                source_url: item.link,
                confidence_score: 0.65,
                status: "pending", // Human verification required - never auto-verify
                data: {
                  address: fullAddress,
                  title,
                  snippet,
                  estimated_value: valueMatch ? valueMatch[0] : null,
                  possible_owner: ownerMatch ? ownerMatch[1].trim() : null,
                  source_url: item.link,
                },
              });
            }
          }
        } catch (error) {
          console.error(`Search error for "${query}":`, error);
        }
      }
    }

    // Save leads to database
    const unique_leads = leads.filter((lead, index, self) =>
      index === self.findIndex((l) => 
        l.lead_type === lead.lead_type && 
        JSON.stringify(l.data) === JSON.stringify(lead.data)
      )
    );

    if (unique_leads.length > 0) {
      const { error: insertError } = await supabase
        .from("debtor_intelligence_leads")
        .insert(unique_leads);

      if (insertError) {
        console.error("Error inserting leads:", insertError);
        throw insertError;
      }
    }

    // Log activity
    await supabase.from("case_activities").insert({
      case_id,
      activity_type: "IntelligenceSearch",
      description: `Property search completed for address: ${[address, city, state].filter(Boolean).join(", ")}`,
      outcome: `Found ${unique_leads.length} property-related leads`,
      performed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        saved_count: unique_leads.length,
        leads: unique_leads,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Property search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
