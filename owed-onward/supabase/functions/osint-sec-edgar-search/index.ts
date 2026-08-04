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
    const { case_id, company_name } = await req.json();

    if (!case_id || !company_name) {
      throw new Error("case_id and company_name are required");
    }

    console.log(`SEC EDGAR search for: ${company_name}`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const leads: any[] = [];
    let extracted_count = 0;

    // Step 1: Search SEC EDGAR for company
    const searchUrl = `https://efts.sec.gov/LATEST/search-index`;
    const searchParams = new URLSearchParams({
      q: company_name,
      dateRange: "custom",
      startdt: "2020-01-01",
      enddt: new Date().toISOString().split("T")[0],
    });

    console.log(`Searching SEC EDGAR: ${searchUrl}?${searchParams}`);

    const searchResponse = await fetch(`${searchUrl}?${searchParams}`, {
      headers: {
        "User-Agent": "JudgmentRecoverySpecialist contact@judgmentrecoveryspecialist.com",
        "Accept": "application/json",
      },
    });

    if (!searchResponse.ok) {
      throw new Error(`SEC EDGAR search failed: ${searchResponse.statusText}`);
    }

    const searchData = await searchResponse.json();
    console.log(`SEC EDGAR results:`, searchData);

    if (searchData.hits?.hits?.length > 0) {
      const topHit = searchData.hits.hits[0]._source;
      const cik = topHit.ciks?.[0];

      extracted_count++;

      if (cik) {
        // Step 2: Get detailed company data
        const cikPadded = String(cik).padStart(10, "0");
        const companyUrl = `https://data.sec.gov/submissions/CIK${cikPadded}.json`;

        console.log(`Fetching company details: ${companyUrl}`);

        const companyResponse = await fetch(companyUrl, {
          headers: {
            "User-Agent": "JudgmentRecoverySpecialist contact@judgmentrecoveryspecialist.com",
            "Accept": "application/json",
          },
        });

        if (companyResponse.ok) {
          const companyData = await companyResponse.json();
          console.log(`Company data retrieved for CIK ${cik}`);

          // Extract business address
          if (companyData.addresses?.business) {
            const addr = companyData.addresses.business;
            const address = `${addr.street1 || ""}${addr.street2 ? " " + addr.street2 : ""}, ${addr.city || ""}, ${addr.stateOrCountry || ""} ${addr.zipCode || ""}`.trim();

            leads.push({
              case_id,
              lead_type: "address",
              source: "SEC EDGAR",
              external_source_link: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}`,
              confidence_score: 90,
              data: {
                address,
                address_type: "business_headquarters",
                verified_date: new Date().toISOString(),
                cik,
              },
            });
          }

          // Extract officers/directors
          if (companyData.filings?.recent?.form) {
            // Look for DEF 14A (proxy statements) which contain officer info
            const proxyFilings = companyData.filings.recent.form
              .map((form: string, idx: number) => ({ form, idx }))
              .filter(({ form }: any) => form === "DEF 14A")
              .slice(0, 1); // Just get the most recent

            if (proxyFilings.length > 0) {
              leads.push({
                case_id,
                lead_type: "corporate_officer",
                source: "SEC EDGAR",
                external_source_link: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=DEF%2014A`,
                confidence_score: 85,
                data: {
                  company_name: companyData.name,
                  cik,
                  note: "Officers and directors listed in DEF 14A proxy statements",
                },
              });
            }
          }

          // Extract subsidiaries if available
          if (companyData.formerNames?.length > 0) {
            leads.push({
              case_id,
              lead_type: "business_alias",
              source: "SEC EDGAR",
              external_source_link: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}`,
              confidence_score: 95,
              data: {
                aliases: companyData.formerNames.map((fn: any) => fn.name),
                note: "Former legal names from SEC filings",
              },
            });
          }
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
      description: `SEC EDGAR search completed for "${company_name}"`,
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
    console.error("SEC EDGAR search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
