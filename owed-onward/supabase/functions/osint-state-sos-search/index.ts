import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// State Secretary of State search URLs
const STATE_SOS_URLS: Record<string, { search: string; base: string }> = {
  MI: {
    search: "https://cofs.lara.michigan.gov/SearchApi/Search/Search",
    base: "https://cofs.lara.michigan.gov/CorpWeb/CorpSearch/CorpSearch.aspx",
  },
  IN: {
    search: "https://bsd.sos.in.gov/PublicBusinessSearch",
    base: "https://inbiz.in.gov",
  },
  WI: {
    search: "https://www.wdfi.org/apps/CorpSearch/Search.aspx",
    base: "https://www.wdfi.org/apps/CorpSearch",
  },
  IL: {
    search: "https://apps.ilsos.gov/businessentitysearch",
    base: "https://www.ilsos.gov/corporatellc",
  },
  MN: {
    search: "https://mblsportal.sos.state.mn.us/Business/Search",
    base: "https://mblsportal.sos.state.mn.us",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, business_name, state } = await req.json();

    if (!case_id || !business_name || !state) {
      throw new Error("case_id, business_name, and state are required");
    }

    const stateUpper = state.toUpperCase();
    if (!STATE_SOS_URLS[stateUpper]) {
      throw new Error(`State ${state} not supported yet. Supported: MI, IN, WI, IL, MN`);
    }

    console.log(`State SOS search for: ${business_name} in ${stateUpper}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const leads: any[] = [];

    // NOTE: State SOS portals typically require browser-based scraping or specific API keys
    // This is a placeholder that demonstrates the structure and logs the attempt
    // Full implementation would require state-specific scrapers or API integrations

    console.log(`Would search ${stateUpper} SOS at: ${STATE_SOS_URLS[stateUpper].search}`);
    console.log(`Search term: "${business_name}"`);

    // Create a placeholder lead indicating manual search is needed
    leads.push({
      case_id,
      lead_type: "business_registration",
      source: `${stateUpper} Secretary of State`,
      external_source_link: STATE_SOS_URLS[stateUpper].base,
      confidence_score: 50,
      data: {
        business_name,
        state: stateUpper,
        note: `Manual search required at ${stateUpper} SOS portal. Search for: "${business_name}"`,
        search_url: STATE_SOS_URLS[stateUpper].search,
      },
    });

    // Save lead
    if (leads.length > 0) {
      const { error: insertError } = await supabase
        .from("debtor_intelligence_leads")
        .insert(leads);

      if (insertError) {
        console.error("Error inserting lead:", insertError);
        throw insertError;
      }
    }

    // Log activity
    await supabase.from("case_activities").insert({
      case_id,
      activity_type: "IntelligenceSearch",
      description: `${stateUpper} Secretary of State search initiated for "${business_name}"`,
      outcome: `Created manual search task - full scraping implementation pending`,
      performed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `${stateUpper} SOS search initiated. Manual verification required.`,
        search_url: STATE_SOS_URLS[stateUpper].base,
        note: "State SOS portal scraping requires state-specific implementation. This creates a placeholder lead with search instructions.",
        leads,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("State SOS search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
