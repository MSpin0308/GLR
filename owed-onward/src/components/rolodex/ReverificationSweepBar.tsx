import * as React from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const TAG_LABEL = "needs re-verification";

export function ReverificationSweepBar({
  organizationIds,
  onDone,
}: {
  organizationIds: string[];
  onDone?: () => void;
}) {
  const [running, setRunning] = React.useState(false);
  const [affected, setAffected] = React.useState<{ add: number; remove: number } | null>(null);

  async function ensureTag(label: string): Promise<string> {
    const { data, error } = await supabase
      .from("rolodex_tags")
      .upsert({ label }, { onConflict: "label" })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  function latestVerification(methods: { last_verified_at: string | null }[]): number | null {
    const ts = methods
      .map((m) => m.last_verified_at)
      .filter(Boolean) as string[];
    if (!ts.length) return null;
    const max = ts.reduce((a, b) => (new Date(a) > new Date(b) ? a : b));
    const days = Math.floor((Date.now() - new Date(max).getTime()) / 86400000);
    return days;
  }

  async function run() {
    if (!organizationIds.length) {
      toast.message("No organizations match current filters.");
      return;
    }

    setRunning(true);
    try {
      // Fetch contact methods for the orgs
      const { data: methods, error: mErr } = await supabase
        .from("rolodex_contact_methods")
        .select("owner_id,last_verified_at")
        .eq("owner_type", "organization")
        .in("owner_id", organizationIds);
      if (mErr) throw mErr;

      // Group by org
      const byOrg = new Map<string, { last_verified_at: string | null }[]>();
      (methods ?? []).forEach((m) => {
        const arr = byOrg.get(m.owner_id as string) || [];
        arr.push({ last_verified_at: m.last_verified_at });
        byOrg.set(m.owner_id as string, arr);
      });

      // Decide who needs tag
      const needTag = new Set<string>();
      const clearTag = new Set<string>();

      organizationIds.forEach((orgId) => {
        const arr = byOrg.get(orgId) || [];
        const days = latestVerification(arr);
        if (days === null || days >= 365) needTag.add(orgId);
        else clearTag.add(orgId);
      });

      // Ensure tag exists
      const tagId = await ensureTag(TAG_LABEL);

      // Fetch existing links
      const { data: existing, error: exErr } = await supabase
        .from("rolodex_tag_links")
        .select("owner_id, tag_id")
        .eq("owner_type", "organization")
        .eq("tag_id", tagId)
        .in("owner_id", organizationIds);
      if (exErr) throw exErr;

      const existingSet = new Set((existing ?? []).map((r) => r.owner_id as string));

      // Build upserts for adds
      const adds = Array.from(needTag)
        .filter((id) => !existingSet.has(id))
        .map((owner_id) => ({ tag_id: tagId, owner_type: "organization" as const, owner_id }));

      // Build deletes for clears
      const dels = Array.from(clearTag).filter((id) => existingSet.has(id));

      // Apply in chunks
      const chunkSize = 300;

      for (let i = 0; i < adds.length; i += chunkSize) {
        const chunk = adds.slice(i, i + chunkSize);
        const { error } = await supabase
          .from("rolodex_tag_links")
          .upsert(chunk, { onConflict: "tag_id,owner_type,owner_id" });
        if (error) throw error;
      }

      for (let i = 0; i < dels.length; i += chunkSize) {
        const chunk = dels.slice(i, i + chunkSize);
        const { error } = await supabase
          .from("rolodex_tag_links")
          .delete()
          .eq("owner_type", "organization")
          .eq("tag_id", tagId)
          .in("owner_id", chunk);
        if (error) throw error;
      }

      setAffected({ add: adds.length, remove: dels.length });
      toast.success(`Sweep complete: +${adds.length} / -${dels.length}`);
      onDone?.();
    } catch (e: any) {
      toast.error(e.message || "Re-verification sweep failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="border rounded-lg p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-medium">Auto-Tag: Needs re-verification (≥ 365d)</div>
        {affected && (
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="secondary">Added: {affected.add}</Badge>
            <Badge variant="outline">Removed: {affected.remove}</Badge>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={run} disabled={running}>
          {running && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          Run Sweep
        </Button>
      </div>
    </div>
  );
}
