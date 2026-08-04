import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// County assessor website URLs by state
const COUNTY_ASSESSOR_URLS: Record<string, string> = {
  MI: "https://bsaonline.com/?s=1", // Michigan State Tax Commission portal
  IN: "https://www.in.gov/dlgf/local-officials/resources/county-assessors/",
  WI: "https://www.revenue.wi.gov/pages/faqs/pcs-asmt.aspx",
  IL: "https://www.revenue.state.il.us/app/asd/",
  MN: "https://www.mncounties.org/county-directory",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, county, state, address } = await req.json();

    if (!case_id || !state) {
      throw new Error("case_id and state are required");
    }

    console.log(`County assessor lookup for: ${county}, ${state}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const leads: any[] = [];
    const stateUpper = state.toUpperCase();
    const baseUrl = COUNTY_ASSESSOR_URLS[stateUpper] || "https://www.google.com";

    // Create a manual search task with specific instructions
    const searchInstructions = `
Manual Property Search Required:
1. Visit county assessor website for ${county}, ${state}
2. Search for address: ${address || "Use debtor's known address"}
3. Look for: Property owner name, assessed value, tax information
4. Check if property is homestead (primary residence)
5. Note any liens or encumbrances
    `.trim();

    leads.push({
      case_id,
      lead_type: "property",
      source: `${county} County Assessor (${stateUpper})`,
      external_source_link: baseUrl,
      confidence_score: 50,
      data: {
        county,
        state: stateUpper,
        address,
        note: searchInstructions,
        assessor_portal: baseUrl,
        search_tips: [
          "Search by debtor name or address",
          "Look for 'Property Search' or 'Assessment Search'",
          "Homestead properties have limited enforcement options",
          "Check for co-owners or spouse names",
        ],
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
      description: `County assessor search initiated for ${county}, ${stateUpper}`,
      outcome: `Created manual property search task with portal link`,
      performed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `County assessor search task created. Manual verification required.`,
        portal_url: baseUrl,
        leads,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("County assessor error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
