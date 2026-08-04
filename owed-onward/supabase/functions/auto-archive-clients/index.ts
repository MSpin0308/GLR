import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Running auto-archive check...");

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const thirtySevenDaysAgo = new Date(now.getTime() - 37 * 24 * 60 * 60 * 1000);
    const twentyOneDaysAgo = new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000);

    const results = {
      warnings_sent: 0,
      archived_orgs: 0,
      archived_leads: 0,
      archived_bulk: 0,
      errors: [] as string[],
    };

    // ===============================================
    // PART 1: Archive Organizations
    // ===============================================

    // 1. Find new signups 30+ days old with no cases - send warning
    const { data: warningCandidates, error: warningError } = await supabase
      .from("organizations")
      .select("id, name, contact_email, created_at")
      .in("account_status", ["new_signup", "pending_submission"])
      .lt("created_at", thirtyDaysAgo.toISOString())
      .gte("created_at", thirtySevenDaysAgo.toISOString());

    if (warningError) {
      console.error("Error fetching warning candidates:", warningError);
      results.errors.push(`Warning query error: ${warningError.message}`);
    } else if (warningCandidates) {
      for (const org of warningCandidates) {
        // Check if they have any cases
        const { count } = await supabase
          .from("cases")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", org.id);

        if (count === 0) {
          // Send warning email
          try {
            await supabase.functions.invoke("send-archive-notification", {
              body: {
                type: "warning",
                organization_id: org.id,
                client_name: org.name,
                client_email: org.contact_email,
                days_until_archive: 7,
              },
            });
            results.warnings_sent++;
            console.log(`Warning sent to ${org.name}`);
          } catch (e: any) {
            results.errors.push(`Warning email failed for ${org.id}: ${e.message}`);
          }
        }
      }
    }

    // 2. Find new signups 37+ days old with no cases - archive them
    const { data: archiveCandidates, error: archiveError } = await supabase
      .from("organizations")
      .select("id, name, contact_email, created_at")
      .in("account_status", ["new_signup", "pending_submission"])
      .lt("created_at", thirtySevenDaysAgo.toISOString());

    if (archiveError) {
      console.error("Error fetching archive candidates:", archiveError);
      results.errors.push(`Archive query error: ${archiveError.message}`);
    } else if (archiveCandidates) {
      for (const org of archiveCandidates) {
        // Check if they have any cases
        const { count } = await supabase
          .from("cases")
          .select("*", { count: "exact", head: true })
          .eq("organization_id", org.id);

        if (count === 0) {
          // Archive the organization
          const { error: updateError } = await supabase
            .from("organizations")
            .update({
              account_status: "archived",
              archived_at: now.toISOString(),
              archived_reason: "no_submission",
            })
            .eq("id", org.id);

          if (updateError) {
            results.errors.push(`Archive failed for ${org.id}: ${updateError.message}`);
          } else {
            // Send archived email
            try {
              await supabase.functions.invoke("send-archive-notification", {
                body: {
                  type: "archived",
                  organization_id: org.id,
                  client_name: org.name,
                  client_email: org.contact_email,
                  archived_reason: "no_submission",
                },
              });
            } catch (e: any) {
              console.error("Failed to send archived email:", e);
            }
            results.archived_orgs++;
            console.log(`Archived ${org.name} - no cases submitted`);
          }
        }
      }
    }

    // 3. Find stale onboarding cases (21+ days without progress)
    const { data: staleOnboarding, error: staleError } = await supabase
      .from("cases")
      .select("id, organization_id, updated_at")
      .in("status", [
        "contract_pending",
        "contract_signed",
        "acknowledgment_pending",
        "awaiting_notarization",
      ])
      .lt("updated_at", twentyOneDaysAgo.toISOString());

    if (staleError) {
      console.error("Error fetching stale onboarding:", staleError);
      results.errors.push(`Stale onboarding query error: ${staleError.message}`);
    } else if (staleOnboarding) {
      // Group by organization
      const orgIds = [...new Set(staleOnboarding.map((c) => c.organization_id))];

      for (const orgId of orgIds) {
        // Get org details
        const { data: org } = await supabase
          .from("organizations")
          .select("id, name, contact_email, account_status")
          .eq("id", orgId)
          .single();

        if (org && org.account_status !== "archived" && org.account_status !== "active") {
          // Archive the organization
          const { error: updateError } = await supabase
            .from("organizations")
            .update({
              account_status: "archived",
              archived_at: now.toISOString(),
              archived_reason: "incomplete_onboarding",
            })
            .eq("id", orgId);

          if (updateError) {
            results.errors.push(`Archive failed for ${orgId}: ${updateError.message}`);
          } else {
            // Send archived email
            try {
              await supabase.functions.invoke("send-archive-notification", {
                body: {
                  type: "archived",
                  organization_id: org.id,
                  client_name: org.name,
                  client_email: org.contact_email,
                  archived_reason: "incomplete_onboarding",
                },
              });
            } catch (e: any) {
              console.error("Failed to send archived email:", e);
            }
            results.archived_orgs++;
            console.log(`Archived ${org.name} - incomplete onboarding`);
          }
        }
      }
    }

    // ===============================================
    // PART 2: Auto-Archive Rejected Leads (24 hours)
    // ===============================================

    // Archive single leads where auto_archive_at has passed
    const { data: leadsToArchive, error: leadsError } = await supabase
      .from("leads")
      .select("id, full_name, email")
      .eq("status", "rejected")
      .not("auto_archive_at", "is", null)
      .lt("auto_archive_at", now.toISOString());

    if (leadsError) {
      console.error("Error fetching leads to archive:", leadsError);
      results.errors.push(`Leads archive query error: ${leadsError.message}`);
    } else if (leadsToArchive && leadsToArchive.length > 0) {
      console.log(`Found ${leadsToArchive.length} rejected leads to archive`);
      
      for (const lead of leadsToArchive) {
        const { error: updateError } = await supabase
          .from("leads")
          .update({
            status: "archived",
            updated_at: now.toISOString(),
          })
          .eq("id", lead.id);

        if (updateError) {
          results.errors.push(`Lead archive failed for ${lead.id}: ${updateError.message}`);
        } else {
          results.archived_leads++;
          console.log(`Archived lead: ${lead.full_name}`);
        }
      }
    }

    // Archive bulk submissions where auto_archive_at has passed
    const { data: bulkToArchive, error: bulkError } = await supabase
      .from("bulk_case_submissions")
      .select("id, full_name, email")
      .eq("status", "rejected")
      .not("auto_archive_at", "is", null)
      .lt("auto_archive_at", now.toISOString());

    if (bulkError) {
      console.error("Error fetching bulk submissions to archive:", bulkError);
      results.errors.push(`Bulk archive query error: ${bulkError.message}`);
    } else if (bulkToArchive && bulkToArchive.length > 0) {
      console.log(`Found ${bulkToArchive.length} rejected bulk submissions to archive`);
      
      for (const bulk of bulkToArchive) {
        const { error: updateError } = await supabase
          .from("bulk_case_submissions")
          .update({
            status: "archived",
            updated_at: now.toISOString(),
          })
          .eq("id", bulk.id);

        if (updateError) {
          results.errors.push(`Bulk archive failed for ${bulk.id}: ${updateError.message}`);
        } else {
          results.archived_bulk++;
          console.log(`Archived bulk submission: ${bulk.full_name}`);
        }
      }
    }

    console.log("Auto-archive complete:", results);

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Auto-archive error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
