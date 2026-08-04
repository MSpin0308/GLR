import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const TAG_LABEL = "needs re-verification";
const DAYS_THRESHOLD = 365;
const CHUNK_SIZE = 1000;

type MethodRow = { owner_id: string; last_verified_at: string | null };

Deno.serve(async (req) => {
  const started = Date.now();
  let trigger: "manual" | "cron" = "manual";
  let createdBy: string | null = null;

  try {
    // Parse request body for trigger type and user
    if (req.headers.get("content-type")?.includes("application/json")) {
      const body = await req.json().catch(() => ({}));
      if (body?.trigger === "cron") trigger = "cron";
      if (typeof body?.createdBy === "string") createdBy = body.createdBy;
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    console.log("Starting weekly re-verification sweep...");

    // 1) Ensure tag exists
    const { data: tag, error: tagErr } = await supabaseClient
      .from("rolodex_tags")
      .upsert({ label: TAG_LABEL }, { onConflict: "label" })
      .select("id")
      .single();

    if (tagErr) throw tagErr;
    const tagId = tag.id;

    // 2) Get all organization IDs
    const { data: orgs, error: orgErr } = await supabaseClient
      .from("rolodex_organizations")
      .select("id");

    if (orgErr) throw orgErr;

    const organizationIds = (orgs ?? []).map((o) => o.id);
    console.log(`Processing ${organizationIds.length} organizations`);

    // 3) Fetch all contact methods in chunks
    const byOrg = new Map<string, MethodRow[]>();

    for (let i = 0; i < organizationIds.length; i += CHUNK_SIZE) {
      const chunk = organizationIds.slice(i, i + CHUNK_SIZE);
      const { data: methods, error: methodErr } = await supabaseClient
        .from("rolodex_contact_methods")
        .select("owner_id, last_verified_at")
        .eq("owner_type", "organization")
        .in("owner_id", chunk);

      if (methodErr) throw methodErr;

      (methods ?? []).forEach((m) => {
        const arr = byOrg.get(m.owner_id as string) || [];
        arr.push({ owner_id: m.owner_id as string, last_verified_at: m.last_verified_at });
        byOrg.set(m.owner_id as string, arr);
      });
    }

    // 4) Calculate latest verification and determine adds/removes
    function latestDays(rows: MethodRow[]): number | null {
      const times = rows.map((r) => r.last_verified_at).filter(Boolean) as string[];
      if (!times.length) return null;
      let latest = times[0];
      for (const t of times) if (new Date(t) > new Date(latest)) latest = t;
      return Math.floor((Date.now() - new Date(latest).getTime()) / 86400000);
    }

    const needTag: string[] = [];
    const clearTag: string[] = [];

    organizationIds.forEach((orgId) => {
      const arr = byOrg.get(orgId) ?? [];
      const days = latestDays(arr);
      if (days === null || days >= DAYS_THRESHOLD) {
        needTag.push(orgId);
      } else {
        clearTag.push(orgId);
      }
    });

    console.log(`Need tag: ${needTag.length}, Clear tag: ${clearTag.length}`);

    // 5) Fetch existing links in chunks to avoid redundant writes
    const existingSet = new Set<string>();
    for (let i = 0; i < organizationIds.length; i += CHUNK_SIZE) {
      const chunk = organizationIds.slice(i, i + CHUNK_SIZE);
      const { data: existing, error: existingErr } = await supabaseClient
        .from("rolodex_tag_links")
        .select("owner_id")
        .eq("owner_type", "organization")
        .eq("tag_id", tagId)
        .in("owner_id", chunk);

      if (existingErr) throw existingErr;

      (existing ?? []).forEach((r) => existingSet.add(r.owner_id as string));
    }

    // 6) Build adds and deletes based on existing state
    const adds = needTag.filter((id) => !existingSet.has(id));
    const dels = clearTag.filter((id) => existingSet.has(id));

    console.log(`Adding ${adds.length} tags, Removing ${dels.length} tags`);

    // 7) Apply adds in chunks
    for (let i = 0; i < adds.length; i += CHUNK_SIZE) {
      const chunk = adds.slice(i, i + CHUNK_SIZE).map((owner_id) => ({
        tag_id: tagId,
        owner_type: "organization" as const,
        owner_id,
      }));
      if (chunk.length) {
        const { error } = await supabaseClient
          .from("rolodex_tag_links")
          .upsert(chunk, { onConflict: "tag_id,owner_type,owner_id" });
        if (error) throw error;
      }
    }

    // 8) Apply deletes in chunks
    for (let i = 0; i < dels.length; i += CHUNK_SIZE) {
      const chunk = dels.slice(i, i + CHUNK_SIZE);
      if (chunk.length) {
        const { error } = await supabaseClient
          .from("rolodex_tag_links")
          .delete()
          .eq("owner_type", "organization")
          .eq("tag_id", tagId)
          .in("owner_id", chunk);
        if (error) throw error;
      }
    }

    // Log success
    const finished = Date.now();
    const logPayload = {
      run_started_at: new Date(started).toISOString(),
      run_finished_at: new Date(finished).toISOString(),
      duration_ms: finished - started,
      added_count: adds.length,
      removed_count: dels.length,
      total_orgs: organizationIds.length,
      trigger_type: trigger,
      error_message: null,
      created_by: createdBy,
    };

    await supabaseClient.from("rolodex_sweep_logs").insert(logPayload);

    const result = {
      success: true,
      timestamp: new Date().toISOString(),
      stats: {
        total_orgs: organizationIds.length,
        tags_added: adds.length,
        tags_removed: dels.length,
      },
    };

    console.log("Sweep complete:", result);

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error in weekly reverification sweep:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    // Log failure
    const finished = Date.now();
    const errorPayload = {
      run_started_at: new Date(started).toISOString(),
      run_finished_at: new Date(finished).toISOString(),
      duration_ms: finished - started,
      added_count: 0,
      removed_count: 0,
      total_orgs: 0,
      trigger_type: trigger,
      error_message: errorMessage,
      created_by: createdBy,
    };

    // Best-effort log
    try {
      await createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
        { auth: { persistSession: false, autoRefreshToken: false } }
      ).from("rolodex_sweep_logs").insert(errorPayload);
    } catch {}

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        headers: { "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
