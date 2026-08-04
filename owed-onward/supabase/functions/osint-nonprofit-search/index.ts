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
    const { case_id, organization_name } = await req.json();

    if (!case_id || !organization_name) {
      throw new Error("case_id and organization_name are required");
    }

    console.log(`ProPublica Nonprofit search for: ${organization_name}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const leads: any[] = [];
    let extracted_count = 0;

    // Search ProPublica Nonprofit Explorer API
    const searchUrl = `https://projects.propublica.org/nonprofits/api/v2/search.json`;
    const searchParams = new URLSearchParams({
      q: organization_name,
    });

    console.log(`Searching ProPublica: ${searchUrl}?${searchParams}`);

    const searchResponse = await fetch(`${searchUrl}?${searchParams}`, {
      headers: {
        "Accept": "application/json",
      },
    });

    if (!searchResponse.ok) {
      throw new Error(`ProPublica search failed: ${searchResponse.statusText}`);
    }

    const searchData = await searchResponse.json();
    console.log(`ProPublica results:`, searchData);

    if (searchData.organizations?.length > 0) {
      const topMatch = searchData.organizations[0];
      extracted_count++;

      // Get detailed organization data
      const ein = topMatch.ein;
      const detailUrl = `https://projects.propublica.org/nonprofits/api/v2/organizations/${ein}.json`;

      console.log(`Fetching nonprofit details: ${detailUrl}`);

      const detailResponse = await fetch(detailUrl, {
        headers: {
          "Accept": "application/json",
        },
      });

      if (detailResponse.ok) {
        const detailData = await detailResponse.json();
        console.log(`Nonprofit data retrieved for EIN ${ein}`);

        const org = detailData.organization;
        const filings = detailData.filings_with_data || [];

        // Extract address from most recent filing
        if (org.address) {
          const address = `${org.address}, ${org.city}, ${org.state} ${org.zipcode}`.trim();

          leads.push({
            case_id,
            lead_type: "address",
            source: "ProPublica Nonprofit Explorer",
            external_source_link: `https://projects.propublica.org/nonprofits/organizations/${ein}`,
            confidence_score: 90,
            data: {
              address,
              address_type: "business_headquarters",
              ein,
              organization_name: org.name,
            },
          });
        }

        // Extract officers from most recent filing
        if (filings.length > 0 && filings[0].officers) {
          const officers = filings[0].officers.slice(0, 5); // Top 5 officers

          officers.forEach((officer: any) => {
            leads.push({
              case_id,
              lead_type: "corporate_officer",
              source: "ProPublica Nonprofit Explorer",
              external_source_link: `https://projects.propublica.org/nonprofits/organizations/${ein}`,
              confidence_score: 85,
              data: {
                name: officer.name,
                title: officer.title,
                compensation: officer.compensation,
                organization_name: org.name,
                ein,
              },
            });
          });
        }

        // Extract financial data as asset lead
        if (filings.length > 0) {
          const latestFiling = filings[0];
          leads.push({
            case_id,
            lead_type: "financial_data",
            source: "ProPublica Nonprofit Explorer",
            external_source_link: `https://projects.propublica.org/nonprofits/organizations/${ein}`,
            confidence_score: 95,
            data: {
              revenue: latestFiling.revenue,
              assets: latestFiling.totassetsend,
              tax_year: latestFiling.tax_year,
              organization_name: org.name,
              ein,
            },
          });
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
      description: `ProPublica Nonprofit search completed for "${organization_name}"`,
      outcome: `Extracted ${extracted_count} mentions, saved ${unique_leads.length} unique leads after deduplication`,
      performed_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({
        success: true,
        extracted_count,
        saved_count: unique_leads.length,
        leads: unique_leads,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("ProPublica search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
