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
    const { lead_id, address, city, state, zip } = await req.json();

    if (!lead_id) {
      throw new Error("lead_id is required");
    }

    console.log(`Validating address: ${address}, ${city}, ${state} ${zip}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get USPS Web Tools credentials
    const { data: uspsUserData } = await supabase
      .from("api_secrets")
      .select("secret_value")
      .eq("secret_key", "USPS_WEBTOOLS_USER_ID")
      .single();

    if (!uspsUserData) {
      console.warn("USPS WebTools not configured - manual validation required");
      
      // Update lead with validation note
      const { error: updateError } = await supabase
        .from("debtor_intelligence_leads")
        .update({
          status: "pending",
          data: {
            validation_status: "manual_required",
            validation_note: "USPS WebTools API key not configured. Manual address verification needed.",
            original_address: { address, city, state, zip }
          }
        })
        .eq("id", lead_id);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({
          success: false,
          message: "USPS WebTools not configured. Please add USPS_WEBTOOLS_USER_ID in API Settings.",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = uspsUserData.secret_value;

    // Build USPS Address Validation XML request
    const xmlRequest = `
      <AddressValidateRequest USERID="${userId}">
        <Revision>1</Revision>
        <Address ID="0">
          <Address1></Address1>
          <Address2>${address}</Address2>
          <City>${city}</City>
          <State>${state}</State>
          <Zip5>${zip || ""}</Zip5>
          <Zip4></Zip4>
        </Address>
      </AddressValidateRequest>
    `.trim();

    const uspsUrl = `https://secure.shippingapis.com/ShippingAPI.dll?API=Verify&XML=${encodeURIComponent(xmlRequest)}`;

    console.log("Calling USPS API...");
    const response = await fetch(uspsUrl);
    const xmlText = await response.text();
    
    console.log("USPS Response:", xmlText);

    // Parse XML response (simple parsing for key fields)
    const isValid = !xmlText.includes("<Error>");
    const isVacant = xmlText.includes("Vacant") || xmlText.includes("No such");
    
    // Extract validated address components if valid
    let validatedAddress = null;
    if (isValid) {
      const address2Match = xmlText.match(/<Address2>([^<]+)<\/Address2>/);
      const cityMatch = xmlText.match(/<City>([^<]+)<\/City>/);
      const stateMatch = xmlText.match(/<State>([^<]+)<\/State>/);
      const zip5Match = xmlText.match(/<Zip5>([^<]+)<\/Zip5>/);
      const zip4Match = xmlText.match(/<Zip4>([^<]+)<\/Zip4>/);

      validatedAddress = {
        address: address2Match ? address2Match[1] : address,
        city: cityMatch ? cityMatch[1] : city,
        state: stateMatch ? stateMatch[1] : state,
        zip: zip5Match && zip4Match 
          ? `${zip5Match[1]}-${zip4Match[1]}`
          : (zip5Match ? zip5Match[1] : zip),
      };
    }

    // Update lead with validation results
    const validationData: any = {
      validation_status: isValid ? (isVacant ? "vacant" : "valid") : "invalid",
      validation_date: new Date().toISOString(),
      original_address: { address, city, state, zip },
      is_vacant: isVacant,
    };

    if (validatedAddress) {
      validationData.validated_address = validatedAddress;
    }

    if (!isValid) {
      validationData.validation_error = xmlText.includes("<Description>") 
        ? xmlText.match(/<Description>([^<]+)<\/Description>/)?.[1] 
        : "Address could not be validated";
    }

    const { error: updateError } = await supabase
      .from("debtor_intelligence_leads")
      .update({
        status: isValid && !isVacant ? "verified" : "rejected",
        confidence_score: isValid && !isVacant ? 95 : 20,
        data: validationData,
      })
      .eq("id", lead_id);

    if (updateError) {
      console.error("Error updating lead:", updateError);
      throw updateError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        is_valid: isValid,
        is_vacant: isVacant,
        validated_address: validatedAddress,
        validation_status: validationData.validation_status,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Address validation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
