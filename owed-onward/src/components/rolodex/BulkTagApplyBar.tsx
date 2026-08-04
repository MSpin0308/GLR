import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TagMultiSelect } from "@/components/rolodex/TagMultiSelect";

export function BulkTagApplyBar({
  organizationIds,
  onDone,
}: {
  organizationIds: string[];
  onDone?: () => void;
}) {
  const [applyTags, setApplyTags] = React.useState<string[]>([]);
  const [running, setRunning] = React.useState(false);

  async function ensureTag(label: string): Promise<string> {
    const { data, error } = await supabase
      .from("rolodex_tags")
      .upsert({ label }, { onConflict: "label" })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  }

  async function apply() {
    if (!organizationIds.length) {
      toast.message("No rows to tag based on current filters.");
      return;
    }
    if (!applyTags.length) {
      toast.message("Select at least one tag to apply.");
      return;
    }

    setRunning(true);
    try {
      // Create/resolve tag IDs
      const tagIds: string[] = [];
      for (const lbl of applyTags) {
        const id = await ensureTag(lbl);
        tagIds.push(id);
      }

      // Build insert rows
      const rows: { tag_id: string; owner_type: "organization"; owner_id: string }[] = [];
      for (const orgId of organizationIds) {
        for (const tagId of tagIds) {
          rows.push({ tag_id: tagId, owner_type: "organization", owner_id: orgId });
        }
      }

      // Insert in chunks to avoid payload limits
      const chunkSize = 200;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = await supabase.from("rolodex_tag_links").upsert(chunk, {
          onConflict: "tag_id,owner_type,owner_id",
        });
        if (error) throw error;
      }

      toast.success(`Applied ${applyTags.length} tag(s) to ${organizationIds.length} org(s).`);
      setApplyTags([]);
      onDone?.();
    } catch (e: any) {
      toast.error(e.message || "Failed to apply tags.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-medium">Bulk Apply Tags</div>
        <div className="text-sm text-muted-foreground">
          {organizationIds.length} org(s) in current filter
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TagMultiSelect value={applyTags} onChange={setApplyTags} />
        <div className="flex items-end justify-end">
          <Button onClick={apply} disabled={running || !applyTags.length}>
            {running && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Apply to Filtered
          </Button>
        </div>
      </div>

      {!!applyTags.length && (
        <div className="flex flex-wrap gap-2">
          {applyTags.map((t) => (
            <Badge key={t} variant="outline" className="text-[11px]">
              {t}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
