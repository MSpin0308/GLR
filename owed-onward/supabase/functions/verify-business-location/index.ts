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
    const { case_id, business_name, address } = await req.json();

    if (!case_id || !business_name) {
      throw new Error("case_id and business_name are required");
    }

    console.log(`Google Places verification for: ${business_name}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get Google Places API key from secrets
    const { data: secretData, error: secretError } = await supabase
      .from("api_secrets")
      .select("secret_value")
      .eq("secret_key", "GOOGLE_PLACES_API_KEY")
      .single();

    if (secretError || !secretData) {
      console.warn("Google Places API key not configured");
      return new Response(
        JSON.stringify({
          success: false,
          error: "Google Places API key not configured in API Settings",
          message: "Please add GOOGLE_PLACES_API_KEY in Admin > API Settings",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = secretData.secret_value;
    const leads: any[] = [];

    // Search query - combine business name and address if provided
    const searchQuery = address ? `${business_name} ${address}` : business_name;

    // Step 1: Text Search to find the place
    const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json`;
    const searchParams = new URLSearchParams({
      query: searchQuery,
      key: apiKey,
    });

    console.log(`Searching Google Places: ${searchQuery}`);

    const searchResponse = await fetch(`${searchUrl}?${searchParams}`);
    const searchData = await searchResponse.json();

    if (searchData.status !== "OK" || !searchData.results?.length) {
      console.log("No Google Places results found");
      return new Response(
        JSON.stringify({
          success: true,
          message: "No matching business found in Google Places",
          saved_count: 0,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const place = searchData.results[0];
    const placeId = place.place_id;

    // Step 2: Get Place Details for more information
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json`;
    const detailsParams = new URLSearchParams({
      place_id: placeId,
      fields: "name,formatted_address,formatted_phone_number,website,business_status,types,geometry",
      key: apiKey,
    });

    const detailsResponse = await fetch(`${detailsUrl}?${detailsParams}`);
    const detailsData = await detailsResponse.json();

    if (detailsData.status !== "OK") {
      throw new Error("Failed to get place details");
    }

    const details = detailsData.result;

    // Create address lead
    if (details.formatted_address) {
      leads.push({
        case_id,
        lead_type: "address",
        source: "Google Places",
        external_source_link: `https://www.google.com/maps/place/?q=place_id:${placeId}`,
        confidence_score: 95,
        data: {
          address: details.formatted_address,
          address_type: "business_location",
          business_name: details.name,
          business_status: details.business_status,
          verified_date: new Date().toISOString(),
        },
      });
    }

    // Create phone lead
    if (details.formatted_phone_number) {
      leads.push({
        case_id,
        lead_type: "phone",
        source: "Google Places",
        external_source_link: `https://www.google.com/maps/place/?q=place_id:${placeId}`,
        confidence_score: 90,
        data: {
          phone: details.formatted_phone_number,
          phone_type: "business",
          business_name: details.name,
        },
      });
    }

    // Create website lead
    if (details.website) {
      leads.push({
        case_id,
        lead_type: "website",
        source: "Google Places",
        external_source_link: `https://www.google.com/maps/place/?q=place_id:${placeId}`,
        confidence_score: 95,
        data: {
          url: details.website,
          business_name: details.name,
        },
      });
    }

    // Save leads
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
      description: `Google Places verification completed for "${business_name}"`,
      outcome: `Saved ${unique_leads.length} verified leads (address, phone, website)`,
      performed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        saved_count: unique_leads.length,
        leads: unique_leads,
        business_status: details.business_status,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Google Places verification error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
